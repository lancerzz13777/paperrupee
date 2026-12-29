/* Paper Rupee's screens. The money sums are in engine.js. Everything is saved in this browser only. */
(function () {
  "use strict";
  const E = window.Engine, $ = (id) => document.getElementById(id);
  const API = "https://data-api.binance.vision/api/v3/", KEY = "dry-run-v1", RATE_KEY = "dry-run-rate";
  const MIN = 6e4, HOUR = 36e5, DAY = 864e5;
  const COINS = { // since: first day with enough price history for the time machine
    BTC: { name: "Bitcoin", since: "2017-10-01" }, ETH: { name: "Ethereum", since: "2017-10-01" }, SOL: { name: "Solana", since: "2020-09-01" },
    XRP: { name: "XRP", since: "2018-06-01" }, BNB: { name: "BNB", since: "2017-12-01" }, DOGE: { name: "Dogecoin", since: "2019-08-01" },
  };
  const RANGES = { "1 day": ["5m", 288], "1 week": ["1h", 168], "1 month": ["4h", 180], "1 year": ["1d", 365] };
  const REASONS = { trying: "Just trying", rising: "It's going up", cheap: "It looks cheap", hype: "Everyone's talking about it", plan: "I have a plan" };
  const LINK = "https://lancerzz13777.github.io/paperrupee/"; // goes into shared results; change to the store link once the app is there
  const native = (window.Capacitor && window.Capacitor.Plugins) || {}; // empty in a normal browser
  const VIEWS = { trade: "Trade", charts: "Charts", money: "My money", machine: "Time machine", coach: "Coach" };
  // Charts to look at only. India's regulator has warned about apps with fake trading in listed shares, so don't add buying here (DECISIONS.md)
  const MARKETS = {
    forex: { name: "Forex", about: "Forex is swapping one country's money for another's. These prices move all day, Monday to Friday.", list: [
      ["FX_IDC:USDINR", "Dollar in rupees", "How many rupees one US dollar costs. When the line goes up, the rupee is getting weaker."],
      ["FX_IDC:EURINR", "Euro in rupees", "How many rupees one euro costs. When the line goes up, the rupee is getting weaker."],
      ["FX:EURUSD", "Euro in dollars", "How many US dollars one euro costs. It's the most traded pair in the world."],
      ["FX:GBPUSD", "Pound in dollars", "How many US dollars one British pound costs."],
      ["FX:USDJPY", "Dollar in yen", "How many Japanese yen one US dollar costs. When the line goes up, the yen is getting weaker."]] },
    india: { name: "Indian shares", about: "A share is a small piece of a company. These prices are from the last market close, not live.", list: [
      ["BSE:SENSEX", "Sensex", "One number that follows 30 large Indian companies. People use it to say how the whole market is doing."],
      ["BSE:RELIANCE", "Reliance", "Reliance Industries: oil, Jio and shops."],
      ["BSE:TCS", "TCS", "Tata Consultancy Services: software and IT services."],
      ["BSE:HDFCBANK", "HDFC Bank", "One of India's largest private banks."],
      ["BSE:INFY", "Infosys", "Software and IT services."],
      ["BSE:SBIN", "State Bank", "State Bank of India, the country's largest bank."],
      ["BSE:ITC", "ITC", "Cigarettes, packaged food and paper."]] },
  };
  const FAMOUS = [ // the 60 days shown start here; the next 40 are played
    ["BTC", "2019-12-27", "This was the COVID crash. On 12 March 2020 Bitcoin lost more than a third of its price in one day."],
    ["DOGE", "2021-02-09", "This was the 2021 Dogecoin craze, when it was all over the news."],
    ["ETH", "2022-02-19", "This was the spring of 2022, when the Luna coin collapsed and pulled everything down."],
    ["SOL", "2022-08-26", "This was the fall of the FTX exchange in November 2022."],
    ["BTC", "2020-08-16", "This was the start of the big 2020 rise."],
    ["SOL", "2021-06-11", "This was Solana's big run in 2021."],
  ];
  const WORDS = {
    "fee": ["Fee", "What the exchange charges for each buy and each sell. Here it's 0.25% plus 18% GST. Small, but it comes out every single time, even when you lose."],
    "tax": ["Tax on crypto profit", "In India you pay 30% of every profit plus 4% cess, so 31.2%. A loss doesn't reduce it: win ₹1,000 on one coin and lose ₹1,000 on another, and you still owe ₹312."],
    "tds": ["TDS", "1% of the sale value, usually held back when you sell and sent to the tax office. It counts towards your tax bill. Small yearly amounts can be exempt."],
    "safety sell": ["Safety sell", "Sells for you if the price falls to the level you chose. Others call it a stop-loss. If the price jumps past that level, you get the lower price."],
    "goal sell": ["Goal sell", "Sells for you when the price rises to the level you chose, so you don't have to watch it. Others call it a target."],
    "leverage": ["Trading with borrowed money", "Others call it leverage. With 10x, ₹1,000 acts like ₹10,000, so a 10% fall takes your whole ₹1,000. Paper Rupee doesn't let you trade with it, but the Coach page shows what it does."],
    "spread": ["Spread", "The gap between the buying and the selling price. You buy slightly above the price you see and sell slightly below it. Here it's 0.1% each way."],
    "crypto": ["Crypto coin", "Digital money that isn't run by any bank or government. Its price is only what the next person will pay, so it can move a lot, day and night."],
    "break-even": ["Break-even", "The price at which you get back exactly what you paid, after fees and tax. Anything below it is a loss."],
    "fd": ["Fixed deposit (FD)", "Money you leave with a bank for a fixed time at a fixed rate. Here it earns 6.5% a year."],
  };
  const STEPS = [
    ["buy", "Buy a little of any coin", "Start small. ₹500 is plenty.", "trade"],
    ["safety", "Buy once with a safety sell", "It sells for you if the price falls too far.", "trade"],
    ["sell", "Sell something and read the bill", "See where the money goes.", "trade"],
    ["machine", "Finish one round in the time machine", "40 days of real prices in two minutes.", "machine"],
    ["borrowed", "See what borrowed money does", "It takes ten seconds, on the Coach page.", "coach"],
    ["wait", "Leave a coin alone for 24 hours", "Doing nothing is a skill too.", "trade"],
  ];

  // ------------------------------------------------------------------ saved state
  const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && s.v === 1 ? s : null; } catch { return null; } };
  let S = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { toast("This browser isn't saving your progress. Private mode?"); } };
  addEventListener("storage", (e) => { // changed in another tab
    if (e.key !== KEY) return;
    const had = S; S = load();
    if (!S) welcome(); else if (had) refresh(); /* a full redraw would interrupt typing */ else { close(); render(); }
  });
  const ui = { view: "trade", coin: "BTC", range: "1 day", amount: 500, stop: 10, target: 0, reason: "trying", times: 10, lcoin: "BTC", market: "forex", symbol: "FX_IDC:USDINR" };

  // ------------------------------------------------------------------ words and numbers
  const rs = (x, d = Math.abs(x) < 100 ? 2 : 0) => (x < 0 && +Math.abs(x).toFixed(d) ? "−" : "") + "₹" + Math.abs(x).toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d });
  const rsPrice = (x) => rs(x, x >= 1000 ? 0 : x >= 1 ? 2 : 4);
  const signed = (x) => `<span class="num ${x >= 0 ? "up" : "down"}">${x >= 0 ? "+" : ""}${rs(x)}</span>`;
  const pct = (x, d = 1) => Math.abs(x * 100).toFixed(d) + "%";
  const word = (w, text) => `<button class="word" data-word="${w}">${text || w}</button>`;
  const ago = (ms) => ms < HOUR ? `${Math.max(1, Math.round(ms / MIN))} min` : ms < 2 * DAY ? `${Math.round(ms / HOUR)} hours` : `${Math.round(ms / DAY)} days`;
  const date = (t) => new Date(t).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  const qty = (x) => x.toLocaleString("en-IN", { maximumSignificantDigits: 4 });
  const pressed = (on) => `aria-pressed="${!!on}"`;
  let toastTimer;
  const toast = (t) => { $("toast").textContent = t; clearTimeout(toastTimer); toastTimer = setTimeout(() => ($("toast").textContent = ""), 5000); };

  // ------------------------------------------------------------------ prices (free, no key)
  const live = { usd: {}, change: {}, at: 0, rate: 0, rateOld: false };
  const fresh = () => live.rate > 0 && Date.now() - live.at < 30e3;
  const inr = (coin) => live.usd[coin] * live.rate;
  async function getJson(url) {
    const r = await fetch(url, { signal: AbortSignal.timeout?.(12e3) /* missing before iOS 16 */ });
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r.json();
  }
  const cache = new Map();
  /** Real past prices in dollars: [{t, T, o, h, l, c}], oldest first. Kept for a minute. */
  async function candles(coin, interval, limit, startTime) {
    const url = `${API}klines?symbol=${coin}USDT&interval=${interval}&limit=${limit}${startTime ? "&startTime=" + startTime : ""}`, hit = cache.get(url);
    if (hit && Date.now() - hit.at < MIN) return hit.data;
    const data = (await getJson(url)).map((k) => ({ t: k[0], T: k[6], o: +k[1], h: +k[2], l: +k[3], c: +k[4] }));
    if (cache.size > 40) cache.clear();
    cache.set(url, { at: Date.now(), data });
    return data;
  }
  async function getRate() {
    let old = null;
    try { old = JSON.parse(localStorage.getItem(RATE_KEY)); } catch { /* first visit */ }
    if (old && old.inr > 0) live.rate = old.inr;
    if (live.rate && old && Date.now() - old.at < 12 * HOUR) { live.rateOld = false; return; }
    try {
      const inrPerUsd = (await getJson("https://api.frankfurter.dev/v1/latest?base=USD&symbols=INR")).rates.INR;
      if (!(inrPerUsd > 0)) throw new Error("no rate");
      live.rate = inrPerUsd; live.rateOld = false;
      try { localStorage.setItem(RATE_KEY, JSON.stringify({ inr: inrPerUsd, at: Date.now() })); } catch { /* still works for this visit */ }
    } catch { live.rateOld = true; if (!live.rate) live.rate = 93.6; /* 29 Dec 2026; said on screen */ }
  }
  let busy = false, checkedAt = 0, rateAt = 0;
  async function tick() {
    if (busy) return;
    busy = true;
    try {
      if (Date.now() - rateAt > (live.rateOld ? 5 * MIN : HOUR)) { rateAt = Date.now(); await getRate(); }
      const list = Object.keys(COINS).map((c) => `"${c}USDT"`).join(",");
      for (const x of await getJson(`${API}ticker/24hr?symbols=${encodeURIComponent(`[${list}]`)}`)) {
        const coin = x.symbol.slice(0, -4);
        live.usd[coin] = +x.lastPrice; live.change[coin] = +x.priceChangePercent / 100;
      }
      live.at = Date.now();
      if (S) {
        if (!S.startUsd) { S.startUsd = live.usd.BTC; S.startRate = live.rate; save(); }
        await autoSells();
        if (S.lots.some((l) => Date.now() - l.buyAt >= DAY)) done("wait");
      }
    } catch { /* the banner says so; the next tick tries again */ }
    busy = false;
    refresh();
  }
  /** Safety and goal sells. After a gap (app closed, phone asleep) it goes through the real prices of that time first. */
  async function autoSells() {
    const now = Date.now(), sold = [], gap = now - checkedAt > 90e3;
    for (const coin of new Set(S.lots.filter((l) => l.stopUsd || l.targetUsd).map((l) => l.coin))) {
      if (gap) {
        const from = Math.min(...S.lots.filter((l) => l.coin === coin).map((l) => l.checkedTo)), away = now - from;
        // shortcut: a dip inside the first unfinished candle is missed (under a minute if away 15 hours, up to a day if away 5 weeks)
        const step = away < 900 * MIN ? "1m" : away < 900 * 15 * MIN ? "15m" : away < 900 * HOUR ? "1h" : "1d";
        const s = S, past = await candles(coin, step, 1000, from);
        if (S !== s) return; // started again, or changed in another tab, while we waited: the next tick looks again
        sold.push(...E.autoSell(S, coin, past, live.rate));
      }
      const p = live.usd[coin];
      sold.push(...E.autoSell(S, coin, [{ t: now, T: now, o: p, h: p, l: p }], live.rate));
    }
    checkedAt = now;
    if (S.lots.length) save();
    if (!sold.length) return;
    done("sell"); save(); render();
    if (!$("dlg").open) soldDialog(sold[sold.length - 1], sold.length);
  }
  const done = (k) => { if (!S.done[k]) { S.done[k] = Date.now(); save(); if (k !== "buy") toast("Step done: " + STEPS.find((x) => x[0] === k)[1].toLowerCase()); } };

  // ------------------------------------------------------------------ chart: one line, touch or arrow keys to read it
  function chart(el, pts, { label, fx, fy = rsPrice, marks = [], domain }) {
    const W = Math.max(280, el.clientWidth), H = innerWidth >= 860 ? 300 : 230, top = 12, bottom = 24;
    const ys = [...pts.map((p) => p.y), ...marks.map((m) => m.y)];
    let lo = Math.min(...ys), hi = Math.max(...ys);
    const pad = (hi - lo) * 0.08 || hi * 0.01; lo -= pad; hi += pad;
    const n = domain || pts.length, ticks = [hi - pad, (hi + lo) / 2, lo + pad], left = Math.max(...ticks.map((t) => fy(t).length)) * 7.6 + 8;
    const X = (i) => left + (i / Math.max(1, n - 1)) * (W - left - 6), Y = (y) => top + ((hi - y) / (hi - lo)) * (H - top - bottom);
    const last = pts.length - 1;
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" tabindex="0" aria-label="${label}">
      ${ticks.map((t) => `<line class="grid" x1="${left}" x2="${W}" y1="${Y(t)}" y2="${Y(t)}"/><text x="${left - 8}" y="${Y(t) + 4}" text-anchor="end">${fy(t)}</text>`).join("")}
      <text x="${left}" y="${H - 4}">${fx(pts[0], 0)}</text><text x="${X(last) + 6}" y="${H - 4}" text-anchor="end">${fx(pts[last], last, n)}</text>
      ${marks.map((m) => `<line class="mark" x1="${left}" x2="${W}" y1="${Y(m.y)}" y2="${Y(m.y)}"/><text class="marklab" ${n > pts.length + 8 ? `x="${W}" text-anchor="end"` : `x="${left + 6}"`} y="${Y(m.y) - 6}">${m.text}</text>`).join("")}
      <path class="line" d="M${pts.map((p, i) => X(i).toFixed(1) + " " + Y(p.y).toFixed(1)).join("L")}"/>
      <circle r="4.5" cx="${X(last)}" cy="${Y(pts[last].y)}" fill="var(--ink)" stroke="var(--note)" stroke-width="2"/>
      <g class="cross" display="none"><line class="grid" style="stroke:var(--ink)" y1="${top}" y2="${H - bottom}"/><circle r="5" fill="var(--marigold)" stroke="var(--ink)" stroke-width="2"/></g></svg>`;
    const svg = el.firstElementChild, cross = svg.querySelector(".cross");
    let tip, at = last;
    const hide = () => { cross.setAttribute("display", "none"); if (tip) { tip.remove(); tip = null; } };
    const show = (i) => {
      at = Math.min(last, Math.max(0, i));
      if (!tip) { tip = document.createElement("div"); tip.className = "tip"; el.append(tip); }
      cross.removeAttribute("display");
      cross.children[0].setAttribute("x1", X(at)); cross.children[0].setAttribute("x2", X(at));
      cross.children[1].setAttribute("cx", X(at)); cross.children[1].setAttribute("cy", Y(pts[at].y));
      tip.innerHTML = `<b>${fy(pts[at].y)}</b> ${fx(pts[at], at, 0, true)}`;
      tip.style.left = Math.min(W - tip.offsetWidth, Math.max(0, X(at) - tip.offsetWidth / 2)) + "px";
    };
    const move = (e) => show(Math.round(((e.clientX - svg.getBoundingClientRect().left) - left) / (W - left - 6) * (n - 1)));
    svg.onpointermove = svg.onpointerdown = move;
    svg.onpointerleave = svg.onblur = hide;
    svg.onkeydown = (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); show(at + d * Math.ceil(last / 40)); } };
  }

  // ------------------------------------------------------------------ page: trade
  const stats = {}; // per coin: how it usually moves, from a year of real days
  async function getStats(coin) {
    if (stats[coin]) return stats[coin];
    const d = await candles(coin, "1d", 365), moves = d.slice(0, -1).map((k) => ({ m: k.c / k.o - 1, t: k.t }));
    return (stats[coin] = { usual: E.median(moves.map((x) => Math.abs(x.m))), worst: moves.reduce((a, b) => (b.m < a.m ? b : a)) });
  }
  function stepCard() {
    const i = STEPS.findIndex((x) => !S.done[x[0]]);
    if (i < 0) return "";
    const [, title, text, view] = STEPS[i];
    return `<div class="step"><div><b>Step ${i + 1} of ${STEPS.length}: ${title}</b><span>${text}</span></div>${view !== "trade" ? `<button class="btn" data-go="${view}">Open</button>` : ""}</div>`;
  }
  function tradePage() {
    const picks = (name, list) => `<div class="picks">${list.map(([v, t]) => `<button data-set="${name}" data-v="${v}" ${pressed(ui[name] == v)}>${t}</button>`).join("")}</div>`;
    return `${stepCard()}<div class="two"><div>
      <h1 class="quiet" style="font-size:18px">Pick a ${word("crypto", "coin")}</h1>
      <div class="coins">${Object.entries(COINS).map(([k, c]) => `<button data-coin="${k}" ${pressed(ui.coin === k)}>${c.name}</button>`).join("")}</div>
      <div class="price" id="price">…</div><p class="mood" id="mood">Getting the live price…</p>
      <figure class="chart" id="chart"><div class="wait">Loading the chart…</div></figure>
      <div class="seg" role="group" aria-label="How far back">${Object.keys(RANGES).map((r) => `<button data-range="${r}" ${pressed(ui.range === r)}>${r}</button>`).join("")}</div>
      </div><section class="own${S.lots.length ? "" : " none"}"><h2>What you own</h2><div id="owned"></div></section>
      <section class="bill" aria-label="Buy"><h2>Buy ${COINS[ui.coin].name}</h2>
        <label class="field" for="amount" style="margin-top:0">How much money?</label>
        <div class="amount"><span>₹</span><input id="amount" inputmode="numeric" autocomplete="off" value="${ui.amount || ""}"></div>
        <div class="picks" id="quick"></div>
        <span class="field">Sell by itself if it falls (${word("safety sell")})</span>${picks("stop", [[5, "5%"], [10, "10%"], [20, "20%"], [0, "Never"]])}
        <label class="field" for="reason">Why are you buying?</label><select id="reason">${Object.entries(REASONS).map(([k, t]) => `<option value="${k}" ${ui.reason === k ? "selected" : ""}>${t}</option>`).join("")}</select>
        <details ${+ui.target ? "open" : ""}><summary>Also sell by itself if it rises</summary>${picks("target", [[10, "10%"], [25, "25%"], [0, "Never"]])}<p style="margin-top:6px">This is a ${word("goal sell")}. You can skip it.</p></details>
        <dl class="rows" id="bill"></dl><div class="truth" id="truth"></div>
        <p class="error" id="error" role="alert"></p><button class="go" id="buy" data-act="buy">Buy</button>
      </section></div>`;
  }
  const drawn = {};
  async function drawChart() {
    const el = $("chart"), coin = ui.coin, range = ui.range;
    if (!el) return;
    try {
      const k = await candles(coin, ...RANGES[range]);
      if ($("chart") !== el || ui.coin !== coin || ui.range !== range || !live.rate) return;
      const pts = k.map((c) => ({ t: c.T, y: c.c * live.rate }));
      const fx = (p, i, n, full) => { const d = new Date(Math.min(p.t, Date.now())), hm = d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }), dm = d.toLocaleDateString("en-IN", { day: "numeric", month: "short", ...(range === "1 year" ? { year: "numeric" } : {}) }); return range === "1 day" ? (full ? `${dm}, ${hm}` : hm) : full && range === "1 week" ? `${dm}, ${hm}` : dm; };
      const lots = S.lots.filter((l) => l.coin === coin), marks = lots.length ? [{ y: lots[lots.length - 1].buyPrice, text: "You bought here" }] : [];
      const ch = pts[pts.length - 1].y / pts[0].y - 1;
      chart(el, pts, { fx, marks, label: `${COINS[coin].name} over ${range}: ${ch >= 0 ? "up" : "down"} ${pct(ch)}, now ${rsPrice(pts[pts.length - 1].y)}` });
      drawn.at = Date.now();
    } catch { if ($("chart") === el) el.innerHTML = `<div class="wait"><p>The chart didn't load. Check your internet.<br><button class="btn" data-act="redraw" style="margin-top:10px">Try again</button></p></div>`; }
  }
  function refreshTrade() {
    const coin = ui.coin, name = COINS[coin].name, p = inr(coin), ch = live.change[coin], st = stats[coin];
    if (!st) getStats(coin).then(() => ui.view === "trade" && ui.coin === coin && refreshTrade(), () => {});
    if (p) {
      $("price").textContent = rsPrice(p);
      const k = st ? Math.abs(ch) / st.usual : 0;
      $("mood").innerHTML = `<b class="${ch >= 0 ? "up" : "down"}">${ch >= 0 ? "▲ Up" : "▼ Down"} ${pct(ch)}</b> since this time yesterday. ${!st ? "" : k < 0.6 ? `That's a quiet day for ${name}.` : k < 1.8 ? `That's a normal day for ${name}.` : k < 3.5 ? `That's a busy day for ${name}.` : `That's far more than usual. Be careful: people rush in and out on days like this.`}`;
    }
    const cash = Math.floor(S.cash);
    $("quick").innerHTML = [500, 1000, 2500].filter((x) => x <= cash).map((x) => `<button data-amount="${x}" ${pressed(ui.amount === x)}>${rs(x, 0)}</button>`).join("") + (cash >= 100 ? `<button data-amount="${cash}" ${pressed(ui.amount === cash)}>All ${rs(cash, 0)}</button>` : "");
    const ok = p && ui.amount >= 100 && ui.amount <= S.cash, b = $("buy");
    b.disabled = !ok || !fresh();
    b.textContent = !p || !fresh() ? "Waiting for a live price…" : S.cash < 100 ? "No cash left: sell something first" : ui.amount > S.cash ? `You have ${rs(S.cash)} in cash` : !(ui.amount >= 100) ? "Type ₹100 or more" : `Buy ${rs(ui.amount, 0)} of ${name}`;
    $("bill").hidden = $("truth").hidden = !ok;
    if (ok) {
      const q = E.quoteBuy(ui.amount, p), lot = { ...q, paid: q.amount }, up10 = E.quoteSell(lot, p * 1.1).keep, looks = ui.amount * 0.1;
      const row = (a, v) => `<div><dt>${a}</dt><dd>${v}</dd></div>`;
      $("bill").innerHTML = row(`${word("fee", "Fee")} and GST`, rs(q.fee)) + row(`${name} you get`, qty(q.qty)) + row(`It must rise this much before you're ahead`, pct(E.breakEven(lot) / p - 1, 2)) +
        (st ? row("On a usual day you'd go up or down about", rs(ui.amount * st.usual)) + row(`On its worst day in a year (${date(st.worst.t)}) you'd have lost`, rs(-ui.amount * st.worst.m)) : "");
      $("truth").innerHTML = `<b>If it rises 10%, you keep ${rs(up10)}, not ${rs(looks)}.</b>${word("fee", "Fees")} and ${word("tax")} take the rest.`;
    }
    $("owned").innerHTML = S.lots.length ? `<ul class="list">${S.lots.map((l) => {
      const now = inr(l.coin), k = now ? E.quoteSell(l, now).keep : null, auto = [l.stopUsd && `sells if it falls to ${rsPrice(l.stopUsd * live.rate)}`, l.targetUsd && `sells if it rises to ${rsPrice(l.targetUsd * live.rate)}`].filter(Boolean).join(", ");
      return `<li><div><b>${COINS[l.coin].name}</b>, ${rs(l.paid)} put in ${ago(Date.now() - l.buyAt)} ago<br><span class="quiet">${auto ? auto[0].toUpperCase() + auto.slice(1) : "No safety sell"}</span></div><div>${k === null ? "" : `<b>${signed(k)}</b><br>`}<button class="btn" data-sell="${l.id}">Sell</button></div></li>`;
    }).join("")}</ul><p class="quiet" style="margin-top:8px">These are what you'd gain or lose if you sold now, after fees and tax.</p>` : `<p class="empty">Nothing yet. Your first buy will show up here, with what you'd really keep if you sold it.</p>`;
  }

  // ------------------------------------------------------------------ page: charts (TradingView's free chart, in its own frame)
  function chartsPage() {
    const m = MARKETS[ui.market], [symbol, name, text] = m.list.find((x) => x[0] === ui.symbol) || m.list[0];
    const look = { symbols: [[symbol + "|12M"]], width: "100%", height: "100%", autosize: true, colorTheme: "light", backgroundColor: "#cfe8ec", lineColor: "#0e3440", chartType: "area", dateRanges: ["1m|1D", "12m|1D", "60m|1W"] };
    return `<h1>Forex and Indian shares</h1><p class="lead">${m.about}</p>
      <div class="seg" role="group" aria-label="Which market">${Object.entries(MARKETS).map(([k, x]) => `<button data-market="${k}" ${pressed(ui.market === k)}>${x.name}</button>`).join("")}</div>
      <div class="coins" style="margin-top:12px">${m.list.map(([k, n]) => `<button data-symbol="${k}" ${pressed(k === symbol)}>${n}</button>`).join("")}</div>
      <p class="lead"><b>${name}.</b> ${text}</p>
      <div class="market">${navigator.onLine ? `<div class="wait">Loading the chart…</div><iframe title="${name} chart" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox" src="https://www.tradingview-widget.com/embed-widget/symbol-overview/?locale=in#${encodeURIComponent(JSON.stringify(look))}"></iframe>` : `<div class="wait"><p>The chart needs internet.<br><button class="btn" data-go="charts" style="margin-top:10px">Try again</button></p></div>`}</div>
      <p class="quiet"><a href="https://www.tradingview.com/symbols/${symbol.replace(":", "-")}/" target="_blank" rel="noopener nofollow" style="color:inherit">${name} chart by TradingView</a></p>
      <p class="quiet" style="margin-top:12px">These charts are only to look at. To practise buying and selling with fake money, use the Trade page, which has crypto coins.</p>`;
  }

  // ------------------------------------------------------------------ page: my money
  const total = () => E.worth(S, inr);
  function moneyPage() {
    return `<div class="stack"><section id="sum"></section><section><h2>You against two people who did nothing</h2><p class="lead">They began on ${date(S.startedAt)} with the same ${rs(S.start, 0)}. If you can't beat them, trading isn't paying you for your time.</p><div class="race" id="race"></div></section>
      <section><h2>Finished trades</h2><div id="closed"></div></section>
      <section><h2>Start again</h2><p class="lead">Clears your trades and gives you new fake money.</p><button class="btn alt" data-act="reset" style="margin-top:12px">Start again</button></section></div>`;
  }
  function refreshMoney() {
    const ready = live.at > 0, w = ready ? total() : null, diff = w - S.start;
    $("sum").innerHTML = ready ? `<h1>You have ${rs(w)}.</h1><p class="lead">${Math.abs(diff) < 0.5 ? `That's what you started with.` : `That's <b>${signed(diff)}</b> compared with the ${rs(S.start, 0)} you started with, after every fee and tax.`} ${rs(S.cash)} of it is cash.</p>${S.taxAside > 0 ? `<p class="lead">${rs(S.taxAside)} is already put aside for ${word("tax")}.</p>` : ""}` : `<h1>Getting live prices…</h1>`;
    if (ready) {
      const t = E.twins(S, inr("BTC"), Date.now());
      const rows = [["You", w, "you"], ["Bought Bitcoin on day one and never looked", t.btc, ""], [`Put it in a ${word("fd", "fixed deposit")}`, t.fd, ""]].sort((a, b) => b[1] - a[1]), max = rows[0][1];
      $("race").innerHTML = rows.map(([n, v, c]) => `<div class="${c}"><div class="row"><span>${n}</span><b class="num">${rs(v)}</b></div><div class="bar" style="width:${(v / max) * 100}%"></div></div>`).join("");
    }
    $("closed").innerHTML = S.closed.length ? `<ul class="list">${[...S.closed].reverse().slice(0, 50).map((t) => `<li><div><b>${COINS[t.coin].name}</b>, held ${ago(t.sellAt - t.buyAt)}<br><span class="quiet">${date(t.sellAt)}. ${{ you: "You sold it", safety: "Safety sell", goal: "Goal sell" }[t.how]}. Fees ${rs(t.buyFee + t.sellFee)}${t.tax ? `, tax ${rs(t.tax)}` : ""}</span></div><div><b>${signed(t.keep)}</b></div></li>`).join("")}</ul>${S.closed.length > 50 ? `<p class="quiet">Showing the latest 50 of ${S.closed.length}.</p>` : ""}` : `<p class="empty">No finished trades yet. Sell something you own and its full bill lands here.</p>`;
  }

  // ------------------------------------------------------------------ page: time machine
  const { SHOWN, PLAY } = E;
  const today = () => { const d = new Date(); return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 11, 29)) / DAY) || 1; }; // day 1 is 30 Dec 2026 (it began while it was still the 29th in the west)
  let G = null;
  function machinePage() {
    if (G) return `<div id="game"></div>`;
    const n = today(), mine = S.rounds.find((x) => x.daily === n);
    const r = S.rounds, won = r.filter((x) => x.keep > x.hold).length;
    return `<div class="stack"><section><h1>Trade the past without knowing when it is</h1><p class="lead">You get a real chart from some time since 2017, with the coin and the dates hidden. Play 40 days, one tap at a time, with ${rs(10000, 0)} of separate fake money. At the end you find out what it was.</p>
      ${mine ? `<p class="lead"><b>You played today's chart: ${signed(mine.keep)}.</b> A new one comes tomorrow.</p><button class="btn alt" data-act="share" style="margin-top:12px">Share my result</button>` : `<button class="go" data-act="daily" style="max-width:340px">Play today's chart</button><p class="quiet" style="margin-top:6px">Everyone gets the same one today, so you can compare with friends.</p>`}
      <button class="go${mine ? "" : " alt"}" data-act="round" style="max-width:340px">Play a random chart</button></section>
      ${r.length ? `<section><h2>Your rounds</h2><p class="lead">You did better than simply holding the coin in ${won} of ${r.length}.</p><ul class="list">${[...r].reverse().slice(0, 10).map((x) => `<li><div><b>${COINS[x.coin].name}</b>, ${date(x.from)}<br><span class="quiet">Holding: ${rs(x.hold)}</span></div><div><b>${signed(x.keep)}</b></div></li>`).join("")}</ul></section>` : ""}</div>`;
  }
  async function newRound(btn, dailyNo) {
    const label = btn.textContent;
    btn.disabled = true; btn.textContent = "Picking a moment in the past…";
    let coin, start, story = "";
    if (dailyNo) { [coin, start, story] = E.daily(dailyNo, Object.fromEntries(Object.entries(COINS).map(([k, c]) => [k, c.since])), FAMOUS); start = Date.parse(start); }
    else if (Math.random() < 1 / 3) { [coin, start, story] = FAMOUS[Math.floor(Math.random() * FAMOUS.length)]; start = Date.parse(start); }
    else {
      coin = Object.keys(COINS)[Math.floor(Math.random() * 6)];
      const from = Date.parse(COINS[coin].since), to = Date.now() - (SHOWN + PLAY + 30) * DAY;
      start = Math.floor((from + Math.random() * (to - from)) / DAY) * DAY;
    }
    try {
      const k = await candles(coin, "1d", SHOWN + PLAY, start);
      if (k.length < SHOWN + PLAY) throw new Error("short");
      if (G && !G.result) return; // another round started while this one loaded
      const base = k[SHOWN - 1].c;
      G = { coin, story, daily: dailyNo, k, day: 0, p: k.map((c) => (c.c / base) * 100), s: E.newState(10000, 0) };
      if (ui.view === "machine") render();
    } catch { btn.disabled = false; btn.textContent = label; toast("The old prices didn't load. Check your internet and try again."); }
  }
  const gPrice = () => G.p[SHOWN - 1 + G.day];
  function drawGame() {
    const el = $("game"); if (!el) return;
    const over = G.day >= PLAY, s = G.s, own = s.lots[0], w = E.worth(s, gPrice), pts = G.p.slice(0, SHOWN + G.day).map((y) => ({ y }));
    if (!$("gchart")) el.innerHTML = `<div class="two"><div><h1 id="gtitle"></h1><div class="progress"><i id="gbar"></i></div><figure class="chart" id="gchart"></figure></div><div id="gside"></div></div>`;
    $("gbar").style.width = (G.day / PLAY) * 100 + "%";
    $("gtitle").textContent = over ? `It was ${COINS[G.coin].name}` : G.day ? `Day ${G.day} of ${PLAY}` : "What happens next?";
    chart($("gchart"), pts, { domain: over ? pts.length : SHOWN + PLAY, fy: (y) => "₹" + y.toFixed(0), marks: own ? [{ y: own.buyPrice, text: "You bought here" }] : [], label: `Mystery coin, now at ${gPrice().toFixed(0)} rupees. It was 100 when you started.`,
      fx: (p, i) => over ? date(G.k[i].t) : i < SHOWN - 1 ? `${SHOWN - 1 - i} days before` : i === SHOWN - 1 ? "Start" : `Day ${i - SHOWN + 1}` });
    if (!over) {
      $("gside").innerHTML = `<h2>${own ? `You own the coin` : `You're holding cash`}</h2><p class="lead">You'd have <b class="num">${rs(w)}</b> if you stopped today, after fees and tax.</p>
        <div class="controls">${own ? `<button class="go alt" data-act="gsell">Sell all</button>` : `<button class="go alt" data-act="gbuy">Buy with it all</button>`}<button class="go" data-act="gnext">Next day</button><button class="go alt" data-act="gskip" style="grid-column:1/-1">Skip 5 days</button></div>
        <p class="quiet" style="margin-top:12px">The price is set to ₹100 on your first day, so the number can't give the coin away.</p>`;
      return;
    }
    const r = G.result, better = r.keep > r.hold;
    $("gside").innerHTML = `<p class="lead" style="margin:0">${date(G.k[SHOWN - 1].t)} to ${date(G.k[SHOWN + PLAY - 1].t)}. ${G.story}</p>
      <dl class="rows"><div><dt>You, with ${r.trades} ${r.trades === 1 ? "buy" : "buys"}</dt><dd>${signed(r.keep)}</dd></div><div><dt>Buying on day one and holding</dt><dd>${signed(r.hold)}</dd></div><div><dt>Doing nothing</dt><dd>₹0</dd></div></dl>
      <div class="truth" style="margin-inline:0"><b>${!r.trades ? (r.hold < 0 ? "Staying out was the best move." : "You stayed out and missed a rise. That happens.") : Math.abs(r.keep - r.hold) < 1 ? "You bought on day one and held, so it's a tie." : better ? (r.keep > 0 ? "You beat holding, and made money." : "You lost less than holding. That counts.") : "Holding did better than your trades this time."}</b>One round is mostly luck. Look at your record over ten.</div>
      <div class="controls">${G.daily ? `<button class="go" data-act="share">Share my result</button>` : `<button class="go" data-act="again">Play another</button>`}<button class="go alt" data-act="gend">Finish</button></div>`;
  }
  function advance(n) {
    G.day = Math.min(PLAY, G.day + n);
    if (G.day >= PLAY && !G.result) {
      const trades = G.s.nextId - 1, end = gPrice(), q = E.quoteBuy(10000, 100);
      if (G.s.lots.length) E.sell(G.s, G.s.lots[0].id, { usd: end, rate: 1, now: 0 });
      G.result = { trades, keep: G.s.cash - 10000, hold: E.quoteSell({ ...q, paid: 10000 }, end).keep };
      S.rounds.push({ coin: G.coin, from: G.k[SHOWN - 1].t, keep: G.result.keep, hold: G.result.hold, daily: G.daily });
      S.rounds = S.rounds.slice(-200);
      done("machine"); save();
    }
    drawGame();
  }

  /** Shares today's result without giving away the coin. */
  async function share() {
    const r = [...S.rounds].reverse().find((x) => x.daily), /* the latest daily one, also after midnight */ p = (x) => (x < 0 ? "−" : "+") + Math.abs(x / 100).toFixed(1) + "%";
    const text = `Paper Rupee, daily chart ${r.daily}\nMe: ${p(r.keep)}\nJust holding: ${p(r.hold)}\nCan you do better?${LINK ? "\n" + LINK : ""}`;
    try {
      if (native.Share) await native.Share.share({ text });
      else if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); toast("Copied. Paste it to a friend."); }
    } catch { /* they closed the share sheet */ }
  }

  // ------------------------------------------------------------------ page: coach
  function coachPage() {
    const { notes, reasons } = E.coach(S);
    return `<div class="stack"><section><h1>What your trades say about you</h1>${notes.length ? `<div style="margin-top:14px">${notes.map((n) => `<div class="note"><h3 data-mark="${n.good ? "✓" : "!"}">${n.title}</h3><p>${n.text}</p></div>`).join("")}</div>` : `<p class="lead">Nothing to say yet. After about three trades I'll point out habits that cost beginners money, using only what you did.</p>`}</section>
      ${reasons.length ? `<section><h2>Which reason for buying works for you?</h2><ul class="list">${reasons.map((r) => `<li><div><b>${REASONS[r.reason]}</b><br><span class="quiet">${r.n} finished ${r.n === 1 ? "trade" : "trades"}</span></div><div><b>${signed(r.keep)}</b></div></li>`).join("")}</ul></section>` : ""}
      <section><h2>Were you good, or lucky?</h2><p class="lead">1,000 pretend traders buy the same coins as you, with the same money, for the same time, but at random moments.</p><div id="luck">${S.closed.length ? `<button class="btn" data-act="luck" style="margin-top:12px">Compare me with them</button>` : `<p class="empty"><b>Finish a trade first.</b></p>`}</div></section>
      <section><h2>What borrowed money does</h2><p class="lead">Many apps let you trade with 10x or 50x ${word("leverage", "borrowed money")}. Pick one and see how often betting on a rise would have lost everything, using the past year's real prices.</p>
        <div class="picks">${Object.entries(COINS).map(([k, c]) => `<button data-set="lcoin" data-v="${k}" ${pressed(ui.lcoin === k)}>${c.name}</button>`).join("")}</div>
        <div class="picks">${[2, 5, 10, 20, 50].map((x) => `<button data-set="times" data-v="${x}" ${pressed(ui.times == x)}>${x}x</button>`).join("")}</div><p class="bigfact" id="wipe" role="status">${wipeText}</p></section>
      <section><h2>Your first six steps</h2><ol class="steps" style="margin-top:8px">${STEPS.map(([k, t]) => `<li class="${S.done[k] ? "done" : ""}">${t}${S.done[k] ? ' <span class="quiet">(done)</span>' : ""}</li>`).join("")}</ol></section>
      <section><h2>Words, in plain language</h2><div class="words">${Object.entries(WORDS).map(([k, [t]]) => `<button data-word="${k}">${t}</button>`).join("")}</div></section>
      <section class="quiet"><p class="lead">Prices are live from Binance's public feed, turned into rupees with the daily ECB rate${live.rateOld ? " (today's rate didn't load, so rupee amounts are approximate)" : ""}. Forex and share charts are by TradingView. Fees are a typical guess and real ones differ. The tax is the 2026-27 rule in simple form. This is practice, not advice. <a href="privacy.html" style="color:inherit">Privacy</a></p></section></div>`;
  }
  let wipeText = "Tap a number above.";
  async function showWipe() {
    const { lcoin, times } = ui;
    wipeText = "Checking a year of prices…"; if ($("wipe")) $("wipe").textContent = wipeText;
    try {
      const share = E.wipeout(await candles(lcoin, "1d", 365), +times);
      if (ui.lcoin !== lcoin || ui.times !== times) return;
      const n = Math.round(share * 10);
      wipeText = share === 0 ? `At ${times}x on ${COINS[lcoin].name}, nobody lost everything within a month. Not this past year, at least.` : share < 0.05 ? `At ${times}x on ${COINS[lcoin].name}, fewer than 1 in 20 people lost everything within a month.` : `At ${times}x on ${COINS[lcoin].name}, ${n >= 10 ? "nearly everyone" : `about ${Math.max(1, n)} in 10 people`} lost everything within a month.`;
      done("borrowed");
    } catch { wipeText = "The prices didn't load. Check your internet and tap again."; }
    if ($("wipe")) $("wipe").textContent = wipeText;
  }
  async function showLuck() {
    const el = $("luck"), trades = S.closed.slice(-50);
    el.innerHTML = `<p class="lead">Asking 1,000 pretend traders…</p>`;
    try {
      const kind = (t) => { const h = t.sellAt - t.buyAt; return h < 3 * HOUR ? ["5m", 5 * MIN] : h < 10 * DAY ? ["1h", HOUR] : ["1d", DAY]; }, sets = {};
      for (const t of trades) { const key = t.coin + kind(t)[0]; sets[key] = sets[key] || (await candles(t.coin, kind(t)[0], 1000)).map((c) => c.c * live.rate); }
      const r = E.luck(trades, (t) => sets[t.coin + kind(t)[0]], (t) => Math.round((t.sellAt - t.buyAt) / kind(t)[1])), beat = Math.round(r.beat * 1000);
      if ($("luck") !== el) return;
      el.innerHTML = `<p class="bigfact">You beat ${beat.toLocaleString("en-IN")} of 1,000 random traders.</p><p class="lead">You made ${signed(r.mine)}. The typical one made ${signed(r.typical)}. ${trades.length < 20 ? `With only ${trades.length} finished ${trades.length === 1 ? "trade" : "trades"} this proves nothing. Look again after 20.` : beat >= 950 ? "That's hard to do by luck alone. Keep going and see if it lasts." : beat >= 500 ? "That's better than average, but luck can easily do that." : "Picking random moments would usually have done better."}</p>`;
    } catch { if ($("luck") === el) el.innerHTML = `<p class="lead">The old prices didn't load.</p><button class="btn" data-act="luck" style="margin-top:12px">Try again</button>`; }
  }

  // ------------------------------------------------------------------ dialogs
  function dialog(html, onClose) { const d = $("dlg"); d.innerHTML = html; d.onclose = onClose || null; if (!d.open) d.showModal(); $("dlg-title").tabIndex = -1; $("dlg-title").focus(); d.scrollTop = 0; } // so no button looks already chosen
  const close = () => $("dlg").open && $("dlg").close();
  function welcome() {
    dialog(`<h1 id="dlg-title">Practise first. Lose nothing.</h1><p>Paper Rupee gives you fake rupees and real, live crypto prices. You can't lose real money here, and you can't win any either.</p><p>It also shows the parts beginners miss: the fees, the tax, and whether you were good or just lucky.</p><p><b>How much fake money do you want?</b> Pick what you'd really have.</p>
      <div class="picks">${[5000, 10000, 100000].map((x) => `<button data-start="${x}">${rs(x, 0)}</button>`).join("")}</div>`, () => { if (!S) begin(10000); });
  }
  function begin(money) {
    S = E.newState(money, Date.now());
    if (fresh()) { S.startUsd = live.usd.BTC; S.startRate = live.rate; }
    G = null; checkedAt = 0; save(); go("trade"); close();
  }
  const billRows = (q, name) => `<dl class="rows"><div><dt>Your ${name} sells for</dt><dd>${rs(q.gross)}</dd></div><div><dt>${word("fee", "Fee")} and GST</dt><dd>−${rs(q.fee)}</dd></div><div><dt>${word("tax", "Tax")} on the profit</dt><dd>${q.tax ? "−" + rs(q.tax) : "₹0"}</dd></div><div><dt>You get</dt><dd>${rs(q.get)}</dd></div></dl>`;
  function sellDialog(id, part = 1) {
    const l = S.lots.find((x) => x.id === id);
    if (!l) return close();
    if (!fresh()) return toast("Waiting for a live price. Try again in a moment.");
    const name = COINS[l.coin].name, q = E.quoteSell({ qty: l.qty * part, cost: l.cost * part, paid: l.paid * part }, inr(l.coin));
    dialog(`<h2 id="dlg-title">Sell ${name}</h2><div class="picks"><button data-part="1" data-id="${id}" ${pressed(part === 1)}>All of it</button><button data-part="0.5" data-id="${id}" ${pressed(part === 0.5)}>Half</button></div>${billRows(q, name)}
      <div class="truth"><b>You put in ${rs(l.paid * part)}, so you ${q.keep >= 0 ? "gain" : "lose"} ${rs(Math.abs(q.keep))}.</b>${q.tax ? `In real life ${rs(q.tds)} of the tax would be held back at once as ${word("tds", "TDS")}.` : "No tax, because there's no profit. The loss can't reduce tax on other wins."}</div>
      <button class="go" data-confirm="${id}" data-size="${part}">Sell for ${rs(q.get)}</button><button class="go alt" data-act="close">Keep it</button>`);
  }
  function soldDialog(t, n = 1) {
    const name = COINS[t.coin].name, why = { you: `You sold ${name}`, safety: `Safety sell: ${name}`, goal: `Goal sell: ${name}` }[t.how];
    dialog(`<h2 id="dlg-title">${why}</h2>${t.how !== "you" ? `<p>${t.how === "safety" ? "The price fell to the level you set" : "The price rose to the level you set"}, so it sold by itself on ${new Date(t.sellAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}.${n > 1 ? ` ${n - 1} more also sold; see My money.` : ""}</p>` : ""}${billRows({ gross: t.get + t.sellFee + t.tax, fee: t.sellFee, tax: t.tax, get: t.get }, name)}
      <div class="truth"><b>${t.keep >= 0 ? `You made ${rs(t.keep)}.` : `You lost ${rs(-t.keep)}.`}</b>${t.keep >= 0 ? "That's yours to keep, after everything." : "It was fake money. Take a moment before the next one."}</div><button class="go" data-act="close">Done</button>`);
  }

  // ------------------------------------------------------------------ doing things
  function doBuy(sure) {
    const now = Date.now(), lossy = [...S.closed].reverse().find((t) => t.keep < 0 && now - t.sellAt < 10 * MIN);
    if (lossy && !sure) return dialog(`<h2 id="dlg-title">You lost ${rs(-lossy.keep)} ${ago(now - lossy.sellAt)} ago</h2><p>Buying again straight away to win it back is called revenge trading. It's an easy way to turn a small loss into a big one.</p><p>A ten-minute break costs nothing. The coin will still be there.</p><button class="go" data-act="close">Take a break</button><button class="go alt" data-act="buysure">Buy anyway</button>`);
    close();
    if (!fresh()) return refresh();
    try {
      E.buy(S, { coin: ui.coin, amount: ui.amount, usd: live.usd[ui.coin], rate: live.rate, stopPct: +ui.stop, targetPct: +ui.target, reason: ui.reason, now });
    } catch (e) { $("error").textContent = e.message; return; }
    save(); done("buy"); if (+ui.stop) done("safety");
    toast(`Bought ${rs(ui.amount, 0)} of ${COINS[ui.coin].name}`);
    ui.amount = Math.min(500, Math.floor(S.cash));
    render();
  }
  const ACTS = {
    buy: () => doBuy(false), buysure: () => doBuy(true), close, redraw: drawChart, luck: showLuck, round: (b) => newRound(b), daily: (b) => newRound(b, today()), share,
    gbuy: () => { E.buy(G.s, { coin: G.coin, amount: G.s.cash, usd: gPrice(), rate: 1, now: 0 }); drawGame(); }, gsell: () => { E.sell(G.s, G.s.lots[0].id, { usd: gPrice(), rate: 1, now: 0 }); drawGame(); },
    gnext: () => advance(1), gskip: () => advance(5), gend: () => { G = null; render(); }, again: (b) => newRound(b),
    reset: () => dialog(`<h2 id="dlg-title">Start again?</h2><p>This removes your ${S.lots.length + S.closed.length} trades, your time machine rounds and your steps. It can't be undone.</p><p><b>New fake money:</b></p><div class="picks">${[5000, 10000, 100000].map((x) => `<button data-start="${x}">${rs(x, 0)}</button>`).join("")}</div><button class="go alt" data-act="close">Keep what I have</button>`),
  };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) { if (e.target === $("dlg") && S) close(); return; }
    const d = b.dataset;
    if (d.word) { const [t, x] = WORDS[d.word], back = $("dlg").open ? $("dlg").innerHTML : ""; dialog(`<h2 id="dlg-title">${t}</h2><p>${x}</p><button class="go" id="gotit">Got it</button>`); $("gotit").onclick = (ev) => { ev.stopPropagation(); if (back) $("dlg").innerHTML = back; else close(); }; }
    else if (d.go) go(d.go);
    else if (d.start) begin(+d.start);
    else if (d.act) ACTS[d.act](b);
    else if (d.coin) { ui.coin = d.coin; render(); }
    else if (d.market) { ui.market = d.market; render(); }
    else if (d.symbol) { ui.symbol = d.symbol; render(); }
    else if (d.range) { ui.range = d.range; b.parentNode.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b)); drawChart(); }
    else if (d.amount) { ui.amount = +d.amount; $("amount").value = d.amount; refresh(); }
    else if (d.set) { ui[d.set] = d.v; b.parentNode.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b)); if (d.set === "times" || d.set === "lcoin") showWipe(); }
    else if (d.sell) sellDialog(+d.sell);
    else if (d.part) sellDialog(+d.id, +d.part);
    else if (d.confirm) {
      if (!fresh()) return toast("Waiting for a live price. Try again in a moment.");
      const lot = S.lots.find((l) => l.id === +d.confirm);
      if (!lot) return close();
      const t = E.sell(S, lot.id, { usd: live.usd[lot.coin], rate: live.rate, now: Date.now(), part: +d.size });
      save(); done("sell"); render(); soldDialog(t);
    }
  });
  document.addEventListener("input", (e) => {
    if (e.target.id === "reason") ui.reason = e.target.value;
    if (e.target.id === "amount") { e.target.value = e.target.value.replace(/\D/g, "").slice(0, 8); ui.amount = +e.target.value; $("error").textContent = ""; refresh(); } });

  // ------------------------------------------------------------------ drawing
  function go(view) { ui.view = view; render(); scrollTo(0, 0); $("view").focus({ preventScroll: true }); }
  function render() {
    if (!S) return;
    $("nav").innerHTML = Object.entries(VIEWS).map(([k, t]) => `<button data-go="${k}" ${ui.view === k ? 'aria-current="page"' : ""}>${t}</button>`).join("");
    $("view").innerHTML = { trade: tradePage, charts: chartsPage, money: moneyPage, machine: machinePage, coach: coachPage }[ui.view]();
    document.querySelector(".coins [aria-pressed=true]")?.scrollIntoView({ inline: "center", block: "nearest" }); // the picked one can be off the side
    if (ui.view === "trade") drawChart();
    if (ui.view === "machine" && G) drawGame();
    refresh();
  }
  function refresh() {
    const bad = live.at ? !fresh() : tick.failed;
    $("offline").hidden = !bad;
    if (bad) $("offline").textContent = "No live prices right now. Check your internet. Your fake money is safe, and buying is paused.";
    if (!S) return;
    $("purse").textContent = live.at ? rs(total(), 0) : S.lots.length ? "…" : rs(S.cash, 0);
    if (ui.view === "trade") { refreshTrade(); if (Date.now() - (drawn.at || 0) > MIN && live.at) drawChart(); }
    if (ui.view === "money") refreshMoney();
  }
  let resizeTimer;
  addEventListener("resize", () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { if (ui.view === "trade") drawChart(); if (G && ui.view === "machine") drawGame(); }, 200); });
  addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });

  // the menu at the bottom is dark, so the phone's own bar there needs light buttons
  // (Android only: an iPhone would turn its clock white, which can't be read on this page)
  if (native.SystemBars && window.Capacitor.getPlatform() === "android") native.SystemBars.setStyle({ style: "DARK", bar: "NavigationBar" }).catch(() => {});
  // Android's back button: close the box, then go to Trade, then leave
  if (native.App) native.App.addListener("backButton", () => { if ($("dlg").open) { if (S) close(); } else if (ui.view !== "trade") go("trade"); else native.App.exitApp(); });

  S ? render() : welcome();
  setTimeout(() => { tick.failed = !live.at; refresh(); }, 15e3);
  setInterval(tick, 5e3);
  tick().then(() => { if (ui.view === "trade" && S) drawChart(); });
})();
