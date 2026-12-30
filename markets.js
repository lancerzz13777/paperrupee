/* What can be traded and where its prices come from. All sources are free and need no key.
   Every price here is in the thing's own money: dollars for crypto, the second currency for forex, rupees for shares. */
(function () {
  "use strict";
  const MIN = 6e4, DAY = 864e5, LAG = 364 * DAY; // Indian shares run exactly 52 weeks late, so weekdays line up (why: DECISIONS.md)
  const LIST = {
    BTC: { m: "crypto", pair: "BTC/INR", name: "Bitcoin", about: "The first and largest crypto coin. No bank or government runs it." },
    EURUSD: { m: "forex", pair: "EUR/USD", name: "Euro in dollars", about: "How many US dollars one euro costs. The most traded pair in the world." },
    RELIANCE: { m: "india", pair: "RELIANCE", name: "Reliance", about: "Reliance Industries: oil, Jio and shops." },
    ETH: { m: "crypto", pair: "ETH/INR", name: "Ethereum", about: "The second largest coin. Many other coins and apps run on it." },
    USDINR: { m: "forex", pair: "USD/INR", name: "Dollar in rupees", daily: true, about: "How many rupees one US dollar costs. When it goes up, the rupee is getting weaker." },
    NIFTYBEES: { m: "india", pair: "NIFTYBEES", name: "Nifty 50 fund", about: "One share holds a bit of India's 50 largest companies, so one bad company hurts less." },
    GBPUSD: { m: "forex", pair: "GBP/USD", name: "Pound in dollars", about: "How many US dollars one British pound costs." },
    TCS: { m: "india", pair: "TCS", name: "TCS", about: "Tata Consultancy Services: software and IT services." },
    SOL: { m: "crypto", pair: "SOL/INR", name: "Solana", about: "A newer coin that moves more than Bitcoin, both ways." },
    HDFCBANK: { m: "india", pair: "HDFCBANK", name: "HDFC Bank", about: "One of India's largest private banks." },
    AUDUSD: { m: "forex", pair: "AUD/USD", name: "Australian dollar in dollars", about: "How many US dollars one Australian dollar costs. It often follows metal prices." },
    XRP: { m: "crypto", pair: "XRP/INR", name: "XRP", about: "A coin made for sending money between countries." },
    INFY: { m: "india", pair: "INFY", name: "Infosys", about: "Software and IT services." },
    USDCAD: { m: "forex", pair: "USD/CAD", name: "Dollar in Canadian dollars", about: "How many Canadian dollars one US dollar costs. It often follows the oil price." },
    SBIN: { m: "india", pair: "SBIN", name: "State Bank", about: "State Bank of India, the country's largest bank." },
    BNB: { m: "crypto", pair: "BNB/INR", name: "BNB", about: "The coin of the Binance exchange." },
    USDCHF: { m: "forex", pair: "USD/CHF", name: "Dollar in Swiss francs", about: "How many Swiss francs one US dollar costs. People buy francs when they are worried." },
    ITC: { m: "india", pair: "ITC", name: "ITC", about: "Cigarettes, packaged food and paper." },
    ICICIBANK: { m: "india", pair: "ICICIBANK", name: "ICICI Bank", about: "One of India's largest private banks." },
    DOGE: { m: "crypto", pair: "DOGE/INR", name: "Dogecoin", about: "It began as a joke. News and tweets move it a lot." },
    BHARTIARTL: { m: "india", pair: "BHARTIARTL", name: "Airtel", about: "Bharti Airtel: phone and internet." },
    ETERNAL: { m: "india", pair: "ETERNAL", name: "Eternal", about: "The company behind Zomato and Blinkit." },
  };
  const KINDS = { crypto: "Crypto", forex: "Forex", india: "India" };
  const of = (m) => Object.keys(LIST).filter((k) => LIST[k].m === m);
  const STEPS = { "5m": 5, "15m": 15, "1h": 60, "4h": 240, "1d": 1440, "1w": 10080 }; // candle sizes in minutes
  const steps = (sym) => (LIST[sym].m === "india" || LIST[sym].daily ? ["1d"] : Object.keys(STEPS));

  async function getJson(url) {
    const r = await fetch(url, { signal: AbortSignal.timeout?.(12e3) /* missing before iOS 16 */ });
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r.json();
  }
  const cache = new Map();
  async function cached(url) { // kept for a minute
    const hit = cache.get(url);
    if (hit && Date.now() - hit.at < MIN) return hit.data;
    const data = await getJson(url);
    if (cache.size > 40) cache.clear();
    cache.set(url, { at: Date.now(), data });
    return data;
  }

  // ---- Indian shares: a file that comes with the app. Without it, the shares are simply not offered.
  let shares = null;
  const ready = getJson("india.json").then((d) => { shares = d; }, () => {}).then(() => { if (!shares) for (const k of of("india")) delete LIST[k]; });
  /** The days that have "happened" by now, one year late. During the trading day (9:15 to 15:30) only the opening price is known. */
  function shareDays(sym, now = Date.now()) {
    const out = [];
    for (const [d, o, h, l, c, v] of shares[sym]) {
      const t = Date.parse(d + "T09:15:00+05:30") + LAG, T = t + 375 * MIN;
      if (t > now) break;
      out.push(T <= now ? { t, T, o, h, l, c, v } : { t, T, o, h: o, l: o, c: o, v: 0 });
    }
    return out;
  }

  /** Real past prices, oldest first: [{t, T, o, h, l, c, v}] (t = opened, T = closes). */
  async function candles(sym, step, limit, start) {
    const x = LIST[sym];
    if (x.m === "crypto") return (await cached(`https://data-api.binance.vision/api/v3/klines?symbol=${sym}USDT&interval=${step}&limit=${limit}${start ? "&startTime=" + start : ""}`)).map((k) => ({ t: k[0], T: k[6], o: +k[1], h: +k[2], l: +k[3], c: +k[4], v: +k[5] }));
    if (x.m === "india") return shareDays(sym).filter((k) => !start || k.t >= start).slice(-limit);
    if (x.daily) {
      const from = new Date(start || Date.now() - limit * 1.45 * DAY).toISOString().slice(0, 10);
      return Object.entries((await cached(`https://api.frankfurter.dev/v1/${from}..?base=USD&symbols=INR`)).rates).map(([d, r]) => { const t = Date.parse(d), c = +r.INR; return { t, T: t + DAY - 1, o: c, h: c, l: c, c }; }).slice(-limit);
    }
    const j = await cached(`https://api.kraken.com/0/public/OHLC?pair=${sym}&interval=${step === "1m" ? 1 : STEPS[step]}${start ? "&since=" + Math.floor(start / 1000 - 1) : ""}`), size = (step === "1m" ? 1 : STEPS[step]) * MIN;
    const rows = Object.values(j.result || {}).find(Array.isArray);
    if (!rows) throw new Error("no prices");
    return rows.map((k) => ({ t: k[0] * 1000, T: k[0] * 1000 + size - 1, o: +k[1], h: +k[2], l: +k[3], c: +k[4], v: +k[6] })).slice(-limit);
  }

  /** The newest prices of one market: {SYM: [price, change since yesterday]}. */
  const latest = {
    async crypto() {
      const list = of("crypto").map((c) => `"${c}USDT"`).join(",");
      return Object.fromEntries((await getJson(`https://data-api.binance.vision/api/v3/ticker/24hr?symbols=${encodeURIComponent(`[${list}]`)}`)).map((x) => [x.symbol.slice(0, -4), [+x.lastPrice, +x.priceChangePercent / 100]]));
    },
    async forex() {
      const out = {}, list = of("forex").filter((k) => !LIST[k].daily), j = await getJson(`https://api.kraken.com/0/public/Ticker?pair=${list.join(",")}`);
      for (const [k, v] of Object.entries(j.result || {})) out[k.length === 8 ? k.slice(1, 4) + k.slice(5) : k] = [+v.c[0], v.c[0] / v.o - 1]; // Kraken calls EURUSD "ZEURZUSD"
      if (!list.every((k) => out[k]?.[0] > 0)) throw new Error("no prices");
      return out;
    },
    async india() {
      const out = {};
      for (const k of of("india")) { const d = shareDays(k), a = d[d.length - 1], b = d[d.length - 2]; out[k] = [a.c, a.c / b.c - 1]; }
      return out;
    },
  };

  window.Markets = { LIST, KINDS, LAG, of, steps, candles, latest, getJson, ready };
})();
