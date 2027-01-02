/* What can be traded and where its prices come from. Both sources are free, need no key and allow this use (DECISIONS.md, "Prices"):
   Coin Metrics Community Data, CC BY-NC 4.0: a rate every minute for the last 7 days, and one price a day for the years before.
   European Central Bank reference rates, through Frankfurter: one price each working day.
   Every price here is in the thing's own money: dollars for crypto, the second currency for forex.
   Crypto days are scaled so that (price here) x (today's rupees per dollar) is what it cost in rupees on that day. */
(function (root) {
  "use strict";
  const MIN = 6e4, HOUR = 60 * MIN, DAY = 864e5;
  const LIST = { // cm: its name at Coin Metrics, priced in dollars. flip: quoted the other way round
    BTC: { m: "crypto", cm: "btc", pair: "BTC/INR", name: "Bitcoin", about: "The first and largest crypto coin. No bank or government runs it." },
    EURUSD: { m: "forex", cm: "eur", pair: "EUR/USD", name: "Euro in dollars", about: "How many US dollars one euro costs. The most traded pair in the world." },
    GOLD: { m: "crypto", cm: "paxg", pair: "PAXG/INR", name: "Gold", about: "A crypto coin called PAX Gold. Each one stands for a troy ounce (31.1 g) of real gold in a vault, so it follows the gold price. It's bought and taxed like crypto, not like jewellery or a gold fund." },
    ETH: { m: "crypto", cm: "eth", pair: "ETH/INR", name: "Ethereum", about: "The second largest coin. Many other coins and apps run on it." },
    USDINR: { m: "forex", pair: "USD/INR", name: "Dollar in rupees", daily: true, about: "How many rupees one US dollar costs. When it goes up, the rupee is getting weaker." },
    GBPUSD: { m: "forex", cm: "gbp", pair: "GBP/USD", name: "Pound in dollars", about: "How many US dollars one British pound costs." },
    SOL: { m: "crypto", cm: "sol", pair: "SOL/INR", name: "Solana", about: "A newer coin that moves more than Bitcoin, both ways." },
    AUDUSD: { m: "forex", cm: "aud", pair: "AUD/USD", name: "Australian dollar in dollars", about: "How many US dollars one Australian dollar costs. It often follows metal prices." },
    XRP: { m: "crypto", cm: "xrp", pair: "XRP/INR", name: "XRP", about: "A coin made for sending money between countries." },
    USDCAD: { m: "forex", cm: "cad", flip: true, pair: "USD/CAD", name: "Dollar in Canadian dollars", about: "How many Canadian dollars one US dollar costs. It often follows the oil price." },
    BNB: { m: "crypto", cm: "bnb", pair: "BNB/INR", name: "BNB", about: "The coin of the Binance exchange." },
    USDCHF: { m: "forex", cm: "chf", flip: true, pair: "USD/CHF", name: "Dollar in Swiss francs", about: "How many Swiss francs one US dollar costs. People buy francs when they are worried." },
    DOGE: { m: "crypto", cm: "doge", pair: "DOGE/INR", name: "Dogecoin", about: "It began as a joke. News and tweets move it a lot." },
  };
  const KINDS = { crypto: "Crypto", forex: "Forex" };
  const of = (m) => Object.keys(LIST).filter((k) => LIST[k].m === m);
  const STEPS = { "5m": 5, "15m": 15, "1h": 60, "4h": 240, "1d": 1440, "1w": 10080 }; // candle sizes in minutes
  const steps = (sym) => (LIST[sym].daily ? ["1d"] : Object.keys(STEPS));

  /** Forex rests from Friday evening to Sunday evening in New York. shortcut: summer closing and winter opening hours, so it's an hour short half the year. */
  function closed(sym, t) {
    if (LIST[sym].m === "crypto") return false;
    const d = new Date(t), day = d.getUTCDay(), h = d.getUTCHours();
    return day === 6 || (day === 5 && h >= 21) || (day === 0 && h < 22);
  }

  // ---- candles out of single prices. A point is {t, p}: the price at that moment.
  /** Candles of `size` ms. One opens at the price of its first moment and closes at the price of the next one's first moment. A part-candle at the start is left out. */
  function bars(points, size) {
    const out = [];
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], t = Math.floor(a.t / size) * size;
      let k = out[out.length - 1];
      if (!k || k.t !== t) { if (!k && a.t !== t) continue; out.push((k = { t, T: t + size - 1, o: a.p, h: a.p, l: a.p, c: a.p })); }
      k.h = Math.max(k.h, b.p); k.l = Math.min(k.l, b.p); k.c = b.p;
    }
    return out;
  }
  /** Days into weeks that start on Monday. */
  function weeks(days) {
    const out = [];
    for (const d of days) {
      const t = Math.floor((d.t - 4 * DAY) / (7 * DAY)) * 7 * DAY + 4 * DAY, k = out[out.length - 1]; // 5 Jan 1970 was a Monday
      if (!k || k.t !== t) out.push({ ...d, t, T: t + 7 * DAY - 1 }); else { k.h = Math.max(k.h, d.h); k.l = Math.min(k.l, d.l); k.c = d.c; }
    }
    return out;
  }

  // ---- fetching
  async function getJson(url) {
    const r = await fetch(url, { signal: AbortSignal.timeout?.(15e3) /* missing before iOS 16 */ });
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r.json();
  }
  const kept = new Map();
  /** What make() gave, kept for `ms`. Everyone who asks at the same time shares one request. */
  function keep(key, ms, make) {
    const hit = kept.get(key);
    if (hit && Date.now() - hit.at < ms) return hit.data;
    const data = make(); kept.set(key, { at: Date.now(), data });
    data.catch(() => { if (kept.get(key)?.data === data) kept.delete(key); });
    return data;
  }
  let turns = [];
  /** Coin Metrics allows 10 requests in 6 seconds: wait for a free turn. */
  async function turn() {
    for (;;) {
      const now = Date.now(); turns = turns.filter((t) => now - t < 6500);
      if (turns.length < 9) return void turns.push(now);
      await new Promise((ok) => setTimeout(ok, turns[0] + 6500 - now));
    }
  }
  /** Prices from Coin Metrics as {coin: [{t, p}]}, oldest first. */
  async function rates(metric, coins, step, more) {
    await turn();
    const out = Object.fromEntries(coins.map((c) => [c, []]));
    for (const r of (await getJson(`https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets=${coins}&metrics=${metric}&frequency=${step}&ignore_unsupported_errors=true&${more}`)).data) if (+r[metric] > 0) out[r.asset].push({ t: Date.parse(r.time.slice(0, 19) + "Z"), p: +r[metric] });
    return out;
  }
  /** Prices the way this pair is quoted. While its market is closed the last price stays. */
  function own(sym, list) {
    const x = LIST[sym]; if (x.m === "crypto") return list;
    let last = 0;
    return list.map(({ t, p }) => { if (!last || !closed(sym, t) || !closed(sym, t - 1)) last = x.flip ? 1 / p : p; return { t, p: last }; });
  }
  const ALL = Object.values(LIST).flatMap((x) => x.cm || []), HOURS_KEY = "dry-run-hours";

  /** The last days, a price every hour, for everything at once. They give 7 days; what this phone saw before is kept up to 9, which a full league week needs. */
  const hourly = () => keep("hours", 5 * MIN, async () => {
    const now = await rates("ReferenceRateUSD", ALL, "1h", "page_size=10000&paging_from=end");
    let old = {};
    try { old = JSON.parse(localStorage.getItem(HOURS_KEY)) || {}; } catch { /* first visit */ }
    for (const c of ALL) {
      const first = now[c][0]?.t, was = (old[c] || []).filter((x) => x.t < first && x.t > Date.now() - 9 * DAY);
      if (was.length && first - was[was.length - 1].t === HOUR) now[c] = [...was, ...now[c]];
    }
    try { localStorage.setItem(HOURS_KEY, JSON.stringify(now)); } catch { /* still works for this visit */ }
    return now;
  });
  const tape = {};
  /** The last 7 days, a price every minute. After the first time only the new minutes are asked for. */
  function minutes(coin) {
    const old = tape[coin];
    if (old && Date.now() - old.at < 50e3) return old.data;
    const data = (async () => {
      const have = old ? await old.data.catch(() => []) : [], last = have[have.length - 1];
      const got = (await rates("ReferenceRateUSD", [coin], "1m", last ? `page_size=10000&paging_from=start&start_time=${new Date(last.t + 1).toISOString()}` : "page_size=10000&paging_from=end"))[coin];
      return [...have, ...got].slice(-10000);
    })();
    tape[coin] = { at: Date.now(), data };
    data.catch(() => { if (tape[coin].data === data) delete tape[coin]; });
    return data;
  }
  const ecb = () => keep("ecb", HOUR, async () => Object.entries((await getJson("https://api.frankfurter.dev/v1/2013-01-01..?base=USD&symbols=EUR,GBP,AUD,CAD,CHF,INR")).rates).map(([d, r]) => ({ t: Date.parse(d), r })));
  const past = (coin) => keep(coin, HOUR, async () => (await rates("PriceUSD", [coin], "1d", "page_size=5000&paging_from=end"))[coin]); // the price at the end of each day

  /** Dollar prices, each scaled by the rupee rate of its own day against today's. Points at the end of a day belong to that day. */
  async function inRupees(list, end) {
    const e = await ecb(), now = e[e.length - 1].r.INR; let i = 0;
    return list.map(({ t, p }) => { const day = end ? t : t - 1; while (i + 1 < e.length && e[i + 1].t <= day) i++; return { t, p: (p * e[i].r.INR) / now }; });
  }

  const newest = {}; // the last price seen of each coin
  const withNow = (list, coin) => { const n = newest[coin], last = list[list.length - 1]; return n && last && n.t > last.t && n.t - last.t < 2 * HOUR ? [...list, n] : list; };

  /** Days. Older than a week there is one price a day, so those candles have no thin lines: a dip within the day isn't in them. */
  async function days(sym, now, plain) {
    const x = LIST[sym];
    if (x.daily) return (await ecb()).map(({ t, r }) => ({ t, T: t + DAY - 1, o: r.INR, h: r.INR, l: r.INR, c: r.INR }));
    const coin = x.m === "crypto", [old, all] = await Promise.all([coin ? past(x.cm).then((l) => (plain ? l : inRupees(l, true))) : ecb().then((e) => e.map(({ t, r }) => ({ t, p: 1 / r[x.cm.toUpperCase()] }))), hourly()]);
    const open = (k) => coin || new Date(k.t).getUTCDay() % 6 !== 0, hours = own(sym, now ? withNow(all[x.cm], x.cm) : all[x.cm]);
    const late = bars(coin && !plain ? await inRupees(hours) : hours, DAY).filter(open), from = late.length ? late[0].t : Infinity, list = own(sym, old);
    return [...list.map((d, i) => { const o = (list[i - 1] || d).p; return { t: d.t, T: d.t + DAY - 1, o, h: Math.max(o, d.p), l: Math.min(o, d.p), c: d.p }; }).filter((k) => k.t < from), ...late];
  }

  async function all(sym, step, now, plain) {
    if (step === "1d") return days(sym, now, plain);
    if (step === "1w") return weeks(await days(sym, now, plain));
    const { cm } = LIST[sym], m = await minutes(cm);
    return bars(own(sym, now ? withNow(m, cm) : m), (STEPS[step] || 1) * MIN).filter((k) => !closed(sym, k.t) || !closed(sym, k.T));
  }
  /** Real past prices, oldest first: [{t, T, o, h, l, c}] (t = opened, T = closes). With `start`: the first `limit` from there; without: the newest.
      plain: true dollars, for limits that were set in dollars. Otherwise old crypto days carry their own rupee rate, for charts and tests. */
  async function candles(sym, step, limit, start, plain) {
    const k = await all(sym, step, true, plain);
    return start ? k.filter((x) => x.t >= start).slice(0, limit) : k.slice(-limit);
  }
  /** Only finished candles whose last price has arrived: about 7 days of the small ones, years of days and weeks. */
  async function history(sym, step, n = 5000, plain) {
    const k = await all(sym, step, false, plain), size = (STEPS[step] || 1) * MIN;
    if (!LIST[sym].daily) {
      const list = step === "1d" || step === "1w" ? (await hourly())[LIST[sym].cm] : await minutes(LIST[sym].cm), last = list.length ? list[list.length - 1].t : 0;
      while (k.length && k[k.length - 1].t + size > last) k.pop();
    }
    return k.slice(-n);
  }
  /** The closing price of every hour since `from`, as far back as there is. */
  const hours = async (sym, from) => bars(own(sym, withNow((await hourly())[LIST[sym].cm], LIST[sym].cm)), HOUR).filter((k) => k.t >= from).map((k) => k.c);

  const news = () => keep("now", 4e3, async () => {
    const now = await rates("ReferenceRateUSD", ALL, "1s", "limit_per_asset=1&paging_from=end");
    for (const c of ALL) if (now[c][0]) newest[c] = now[c][0];
    return now;
  });
  /** The newest prices of one kind of market: {SYM: [price, change in 24 hours]}. One that is missing or old is left out. */
  async function latest(m) {
    const [now, before] = await Promise.all([news(), hourly()]), out = {};
    for (const k of of(m)) {
      const { cm, daily } = LIST[k]; if (daily) continue;
      const list = own(k, [...before[cm].filter((x) => !(x.t >= now[cm][0]?.t)), ...now[cm]]), a = list[list.length - 1], b = list.find((x) => x.t >= Date.now() - DAY);
      if (!now[cm].length || !b || (m === "crypto" && Date.now() - a.t > 5 * MIN)) continue;
      out[k] = [a.p, a.p / b.p - 1];
    }
    if (!Object.keys(out).length) throw new Error("no fresh price");
    return out;
  }

  root.Markets = { LIST, KINDS, STEPS, of, steps, closed, bars, weeks, candles, history, hours, latest, getJson };
})(typeof window === "undefined" ? globalThis : window);
