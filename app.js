/* Paper Rupee's screens. The money sums are in engine.js. Everything is saved in this browser, and in the person's account if they sign in (account.js). */
(function () {
  "use strict";
  const E = window.Engine, M = window.Markets, Y = window.Strategy, D = window.Draw, LW = window.LightweightCharts, A = window.Account, LIST = M.LIST, $ = (id) => document.getElementById(id);
  const KEY = "dry-run-v1", RATE_KEY = "dry-run-rate";
  const MIN = 6e4, HOUR = 36e5, DAY = 864e5;
  const COINS = { // for replays. since: first day with enough price history
    BTC: { name: "Bitcoin", since: "2017-10-01" }, ETH: { name: "Ethereum", since: "2017-10-01" }, SOL: { name: "Solana", since: "2020-09-01" },
    XRP: { name: "XRP", since: "2018-06-01" }, BNB: { name: "BNB", since: "2017-12-01" }, DOGE: { name: "Dogecoin", since: "2019-08-01" },
  };
  const STEP_NAMES = { "5m": "5m", "15m": "15m", "1h": "1h", "4h": "4h", "1d": "1D", "1w": "1W" };
  const REASONS = { trying: "Just trying", rising: "It's going up", cheap: "It looks cheap", hype: "Everyone's talking about it", plan: "I have a plan" };
  const LINK = "https://lancerzz13777.github.io/paperrupee/"; // goes into shared results; change to the store link once the app is there
  const native = (window.Capacitor && window.Capacitor.Plugins) || {}; // empty in a normal browser
  const VIEWS = { // name and icon
    money: ["Home", "M4 11l8-7 8 7v9h-5v-6H9v6H4z"], trade: ["Trade", "M7 4v3m0 8v5M4.5 7h5v8h-5zM17 3v4m0 6v4M14.5 7h5v6h-5z"], lab: ["Strategy", "M4 20h16M5 15l4-5 4 3 6-8M19 9V5h-4"],
    league: ["League", "M7 4h10v6a5 5 0 0 1-10 0zM7 6H4c0 3 1 5 3.5 5M17 6h3c0 3-1 5-3.5 5M12 15v3m-4 2h8"], machine: ["Replay", "M4 12a8 8 0 1 0 2.6-5.9M4 4v4h4M12 8v4l3 2"], coach: ["Learn", "M3 9l9-4 9 4-9 4zM7 11v4c3 2.500 7 2.500 10 0v-4M21 9v5"],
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
    "fee": ["Fee", "What it costs each time you buy or sell. Crypto: 0.25% plus 18% GST each way. Forex: no fee, only the spread. It comes out every time, even when you lose."],
    "tax": ["Tax on profit", "Crypto: in India you pay 30% of every profit plus 4% cess, so 31.2%. A loss doesn't reduce it: win ₹1,000 on one coin and lose ₹1,000 on another, and you still owe ₹312. Forex: it's added to your other income, so it depends on what you earn and isn't taken here."],
    "tds": ["TDS", "1% of the sale value, usually held back when you sell and sent to the tax office. It counts towards your tax bill. Small yearly amounts can be exempt."],
    "safety sell": ["Safety sell", "Sells for you if the price falls to the level you chose. Others call it a stop-loss. If the price jumps past that level, you get the lower price."],
    "goal sell": ["Goal sell", "Sells for you when the price rises to the level you chose, so you don't have to watch it. Others call it a target."],
    "leverage": ["Trading with borrowed money", "Others call it leverage. With 10x, ₹1,000 acts like ₹10,000, so a 10% fall takes your whole ₹1,000. Paper Rupee doesn't let you trade with it, but the Learn page shows what it does."],
    "spread": ["Spread", "The gap between the buying and the selling price. You buy slightly above the price you see and sell slightly below it. Here it's 0.1% each way for crypto and 0.01% for forex."],
    "short": ["Betting on a fall", "Others call it shorting. You win when the price goes down and lose when it goes up. A price can rise without limit, so a real short can lose more than you put in. Here you can't lose more than that: it closes by itself if the price nearly doubles. Daily charges for holding a real short aren't counted."],
    "own price": ["An order at your price", "It waits until the price gets there, then buys. Below today's price others call it a limit order: you hope to buy cheaper. Above it, a stop order: you buy only once the price proves it can rise. If the price jumps past your level, you get the price it jumped to. It also fills while the app is closed, from the real prices of that time. For a short it's the other way round: you wait for a higher price, or for a fall to begin."],
    "trailing": ["A safety sell that follows", "Others call it a trailing stop. When the price rises, your safety sell rises with it and keeps the same distance. When the price falls, it stays where it is. For a short it follows the price down instead."],
    "risk 1%": ["Risk 1%", "Picks the amount for you: small enough that if your safety sell is reached, you lose about 1% of all your money, costs included. Many careful traders size every trade like this."],
    "world price": ["Why this isn't an Indian exchange's price", "This is the world price in dollars, turned into rupees with the European Central Bank's rate. Indian exchanges often ask a few percent more or less. Good for practice, not for a real trade."],
    "factor": ["Won for each ₹1 lost", "All your wins added up, divided by all your losses. Above 1 you're ahead, below 1 you're behind. Others call it the profit factor."],
    "candle": ["How to read a candle", "Each candle is one slice of time, such as 15 minutes. The thick part goes from the first price to the last one. Green means it ended higher, red means it ended lower. The thin lines show the highest and lowest price on the way. A candle tells you what happened, not what comes next."],
    "average": ["Average lines", "The yellow line is the average of the last 20 candles, the blue one of the last 50. They smooth out the jumps, so you can see which way the price has been heading."],
    "old prices": ["Testing on old prices", "Others call it a backtest. Your rules are played over past candles, as if you had followed them then. It shows what would have happened, not what will. If you try enough versions, one of them will look good by luck alone. Older than a week there's one price a day, so a dip within a day isn't counted. Old crypto prices are in rupees at that day's own dollar rate."],
    "rsi": ["RSI", "A number from 0 to 100 that compares the last 14 candles' rises with their falls. Many traders call under 30 oversold and over 70 overbought. A strong move can keep it there for a long time."],
    "macd": ["MACD", "The gap between a quick average (12 candles) and a slow one (26). Its signal line is the average of that gap over 9 candles. Crossing above it means the price has started rising faster."],
    "bands": ["Bands", "Two lines around an average, others call them Bollinger bands. They sit twice the usual distance away, so they widen when the price jumps around. Being outside them is unusual, not a promise that it turns back."],
    "worst fall": ["Biggest fall", "The largest drop from a high point to a later low point. Ask yourself if you'd have kept following the rules during it. Others call it drawdown."],
    "forex": ["Forex, and the law in India", "Forex is swapping one country's money for another's. In India you may only trade it for real through a broker registered with SEBI, on an Indian exchange. Many apps and websites that offer it aren't allowed. The RBI keeps an alert list of them."],
    "crypto": ["Crypto coin", "Digital money that isn't run by any bank or government. Its price is only what the next person will pay, so it can move a lot, day and night."],
    "break-even": ["Break-even", "The price at which you get back exactly what you paid, after fees and tax. Anything below it is a loss."],
    "fd": ["Fixed deposit (FD)", "Money you leave with a bank for a fixed time at a fixed rate. Here it earns 6.5% a year."],
  };
  const LESSONS = { // one minute each
    l1: ["What moves a price", "A price is only what the last buyer and seller agreed on. It rises when buyers are in a hurry and falls when sellers are. News matters less than how it differs from what people already expected, which is why a price can fall on good news."],
    l2: ["How much to put in", "Decide what you can stand to lose before you think about what you could win. With ₹10,000, risking 1% means losing ₹100 when you're wrong. You can then be wrong ten times in a row and still have about ₹9,000. Put everything into one trade and one bad day can undo months."],
    l3: ["Getting out", "Choose your way out before you go in. A safety sell limits the loss. A goal sell takes the win. Most beginners do the opposite: they sell winners fast and hold losers, hoping."],
    l4: ["Why costs matter so much", "One crypto round trip here costs about 0.8% before tax. Trade once a day and that's far more than most people could ever earn. Fewer, better trades beat many small ones."],
    l5: ["Most people who trade often lose", "SEBI looked at people in India trading share futures and options from April 2021 to March 2024: 93 in 100 lost money. They weren't all careless. Costs, borrowed money and full-time professionals on the other side add up."],
    l6: ["Before you use real money", "Practise until you've finished at least 30 trades and are ahead after costs. Then use only money you could lose completely. Check that a broker is registered with SEBI, and look at the RBI's alert list for forex apps. Anyone who promises a fixed return, or asks you to pay to take your profit out, is a cheat."],
  };
  const STEPS = [
    ["buy", "Buy a little of anything", "Start small. ₹500 of Bitcoin or gold is plenty.", "trade"],
    ["safety", "Buy once with a safety sell", "It sells for you if the price falls too far.", "trade"],
    ["sell", "Sell something and read the bill", "See where the money goes.", "trade"],
    ["machine", "Finish one replay", "40 days of real prices in two minutes.", "machine"],
    ["borrowed", "See what borrowed money does", "It takes ten seconds, on the Learn page.", "coach"],
    ["wait", "Leave something alone for 24 hours", "Doing nothing is a skill too.", "trade"],
  ];

  // ------------------------------------------------------------------ saved state
  const extras = () => ({ shareGain: 0, week: null, weeks: [], hist: [], friends: {}, badges: {}, marks: {}, plan: null, plans: [], runs: [], orders: [], edits: 0, pro: null, inds: [], tries: 0, name: "", me: Math.random().toString(36).slice(2, 10) }); // added after the first version
  const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && s.v === 1 ? mend({ ...extras(), ...s }) : null; } catch { return null; } };
  /** Things saved by an older version that the app no longer has (Indian shares, the trading volume rule): money put into them goes back to cash. */
  function mend(s) {
    const gone = s.lots.filter((l) => !LIST[l.coin]), has = ([r]) => Y.RULES[r];
    if (gone.length) { s.cash += gone.reduce((a, l) => a + l.paid, 0); s.lots = s.lots.filter((l) => LIST[l.coin]); s.back = (s.back || 0) + gone.reduce((a, l) => a + l.paid, 0); }
    s.orders = s.orders.filter((o) => LIST[o.coin]);
    if (s.pro === null) s.pro = Object.values(s.marks).some((l) => l.length > 0); // whoever drew before keeps the drawing tools
    for (const p of [s.plan, ...s.plans]) if (p) { p.buy = p.buy.filter(has); p.sell = p.sell.filter(has); }
    s.runs = s.runs.filter((r) => LIST[r.plan.coin] && [...r.plan.buy, ...r.plan.sell].every(has));
    return s;
  }
  let S = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { toast("This browser isn't saving your progress. Private mode?"); } };
  addEventListener("storage", (e) => { // changed in another tab
    if (e.key === A.KEY) return paintWho();
    if (e.key !== KEY) return;
    const had = S; S = load();
    if (!S) welcome(); else if (had) refresh(); /* a full redraw would interrupt typing */ else { close(); render(); }
  });
  const ui = { view: "money", coin: "BTC", step: "15m", kind: "candles", filter: "all", amount: 500, stop: 10, target: 0, side: "", when: "", at: "", trail: false, reason: "trying", times: 10, lcoin: "BTC" };

  // ------------------------------------------------------------------ words and numbers
  const rs = (x, d = Math.abs(x) < 100 ? 2 : 0) => (x < 0 && +Math.abs(x).toFixed(d) ? "−" : "") + "₹" + Math.abs(x).toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d });
  const rsPrice = (x) => rs(x, x >= 1000 ? 0 : x >= 1 ? 2 : 4);
  const signed = (x) => `<span class="num ${x >= 0 ? "up" : "down"}">${x >= 0 ? "+" : ""}${rs(x)}</span>`;
  const pct = (x, d = 1) => Math.abs(x * 100).toFixed(d) + "%";
  const word = (w, text) => `<button class="word" data-word="${w}">${text || w}</button>`;
  const ago = (ms) => ms < MIN ? "under a minute" : ms < HOUR ? `${Math.max(1, Math.round(ms / MIN))} min` : ms < 2 * DAY ? `${Math.round(ms / HOUR)} hours` : `${Math.round(ms / DAY)} days`;
  const plural = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;
  /** What was typed, as a number. Nothing typed is 0, anything unclear is NaN: a number is never changed quietly. */
  const typed = (t, digits = 2) => { t = t.replace(/[₹,\s]/g, ""); return new RegExp(`^\\d{0,9}(\\.\\d{0,${digits}})?$`).test(t) ? +t || 0 : NaN; };
  const date = (t) => new Date(t).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  const qty = (x) => x.toLocaleString("en-IN", { maximumSignificantDigits: 4 });
  const pressed = (on) => `aria-pressed="${!!on}"`;
  const name = (sym) => (LIST[sym]?.m === "forex" ? LIST[sym].pair : (LIST[sym] || COINS[sym] || { name: sym }).name);
  const pc = (x, d = 2) => (x < 0 ? "−" : "+") + pct(x, d);
  const pcs = (x) => `<span class="num ${x >= 0 ? "up" : "down"}">${pc(x)}</span>`;
  const what = (l) => name(l.coin) + (l.side === "short" ? " short" : "");
  let toastTimer, toastAt = 0;
  const toast = (t) => { const was = Date.now() - toastAt < 1500 && $("toast").textContent; toastAt = Date.now(); $("toast").textContent = was ? `${was}. ${t}` : t; /* two at once: show both */ clearTimeout(toastTimer); toastTimer = setTimeout(() => ($("toast").textContent = ""), 5000); };

  // ------------------------------------------------------------------ prices (free, no key)
  const live = { p: {}, change: {}, at: {}, rate: 0, rateOld: false }; // p: price in the thing's own money
  const fresh = (sym) => live.rate > 0 && (!LIST[sym] ? false : LIST[sym].daily ? !live.rateOld : !M.closed(sym, Date.now()) && Date.now() - (live.at[sym] || 0) < 30e3);
  const noPrice = (sym) => (M.closed(sym, Date.now()) ? "Forex is closed for the weekend" : "Waiting for a new price");
  const unit = (sym) => (LIST[sym]?.daily ? 1 : live.rate); // rupees for one of its own money
  const inr = (sym) => live.p[sym] * unit(sym);
  const known = () => live.rate > 0 && S.lots.every((l) => inr(l.coin) > 0);
  // shown on screen: crypto in rupees, forex as traders quote it, shares in rupees
  const shown = (sym) => (LIST[sym].m === "crypto" ? live.rate : 1);
  const show = (sym, x) => (LIST[sym].m === "crypto" ? rsPrice(x) : LIST[sym].daily ? rs(x, 2) : x.toFixed(5));
  async function getRate() {
    let old = null;
    try { old = JSON.parse(localStorage.getItem(RATE_KEY)); } catch { /* first visit */ }
    if (old && old.inr > 0) live.rate = old.inr;
    if (live.rate && old && Date.now() - old.at < 12 * HOUR) { live.rateOld = false; return; }
    try {
      const inrPerUsd = (await M.getJson("https://api.frankfurter.dev/v1/latest?base=USD&symbols=INR")).rates.INR;
      if (!(inrPerUsd > 0)) throw new Error("no rate");
      live.rate = inrPerUsd; live.rateOld = false;
      try { localStorage.setItem(RATE_KEY, JSON.stringify({ inr: inrPerUsd, at: Date.now() })); } catch { /* still works for this visit */ }
    } catch { live.rateOld = true; if (!live.rate) live.rate = 93.6; /* 29 Dec 2026; said on screen */ }
  }
  let busy = false, checkedAt = {}, rateAt = 0;
  async function tick() {
    if (busy) return;
    busy = true;
    if (Date.now() - rateAt > (live.rateOld ? 5 * MIN : HOUR)) {
      rateAt = Date.now(); await getRate();
      M.candles("USDINR", "1d", 370).then((k) => { live.change.USDINR = k[k.length - 1].c / k[k.length - 2].c - 1; }, () => {});
    }
    live.p.USDINR = live.rate;
    await Promise.allSettled(Object.keys(M.KINDS).map(async (m) => {
      for (const [k, [p, ch]] of Object.entries(await M.latest(m))) { live.p[k] = p; live.change[k] = ch; live.at[k] = Date.now(); }
    }));
    if (S) {
      try {
        if (!S.startUsd && fresh("BTC")) { S.startUsd = live.p.BTC; S.startRate = live.rate; save(); }
        await autoSells();
        await runPlans();
        S.seenAt = Date.now(); if (known()) S.seen = { at: S.seenAt, worth: total() };
        if (S.lots.some((l) => Date.now() - l.buyAt >= DAY)) done("wait");
        keepScore();
      } catch { /* the next tick tries again */ }
    }
    busy = false;
    refresh();
  }
  /** Waiting orders, safety and goal sells. After a gap (app closed, phone asleep) it goes through the real prices of that time first. */
  async function autoSells() {
    const now = Date.now(), sold = [], filled = [], dropped = [];
    for (const sym of new Set([...S.lots.filter((l) => l.stopUsd || l.targetUsd || l.side), ...S.orders].map((l) => l.coin))) {
      if (!fresh(sym)) continue;
      const run = (k) => { const r = E.walk(S, sym, k, unit(sym)); filled.push(...r.filled); dropped.push(...r.dropped); sold.push(...r.sold); };
      const slow = M.steps(sym).length === 1; // one price a day
      if (slow || now - (checkedAt[sym] || 0) > 90e3) {
        const from = Math.min(...[...S.lots, ...S.orders].filter((l) => l.coin === sym).map((l) => l.checkedTo)), away = now - from;
        // shortcut: a dip inside the first unfinished candle is missed (under a minute if away 11 hours, up to a day if away longer than 6 days). Older than a week there is only one price a day
        const step = slow ? "1d" : away < 700 * MIN ? "1m" : away < 6 * DAY ? "15m" : "1d";
        const s = S; let past;
        try { past = await M.candles(sym, step, 1000, from, true); } catch { continue; } // the next tick tries this coin again; the others still get saved and told
        if (S !== s) return; // started again, or changed in another tab, while we waited: the next tick looks again
        run(past);
      }
      const p = live.p[sym];
      run([{ t: now, T: now, o: p, h: p, l: p }]);
      checkedAt[sym] = now;
    }
    if (S.lots.length || S.orders.length || sold.length || dropped.length) save();
    for (const l of filled) { done("buy"); toast(`Your order filled: ${rs(l.paid, 0)} of ${what(l)}`); }
    if (dropped.length) toast(`${plural(dropped.length, "order")} cancelled: not enough cash`);
    if (!sold.length) { if ((filled.length || dropped.length) && ui.view !== "lab") refresh(); return; }
    done("sell"); save(); render();
    if (!$("dlg").open) soldDialog(sold[sold.length - 1], sold.length);
  }
  /** Keeps this week's league result, and turns the week on Monday. */
  function keepScore() {
    if (!known() || !fresh("BTC")) return;
    const now = Date.now(), gain = E.leagueGain(S, inr);
    if (now - (S.hist[S.hist.length - 1] || [0])[0] > HOUR) S.hist = [...S.hist, [now, Math.round(total())]].slice(-500); // for the line on the Home page
    if (S.week && E.weekStart(S.week.at) !== E.weekStart(now)) { S.weeks = [...S.weeks, { at: S.week.at, pct: S.week.pct, btc: S.week.btc, played: S.week.played }].slice(-60); S.week = null; }
    if (!S.week) { S.week = { at: now, gain, worth: total(), btcUsd: live.p.BTC, px: { ...live.p }, pct: 0, btc: 0, played: false }; save(); }
    const w = S.week;
    Object.assign(w, E.weekResult(w, gain, live.p.BTC));
    w.played = w.played || [...S.lots, ...S.closed].some((l) => l.m !== "india" && (l.sellAt || now) >= w.at);
    const run = E.streak(S.rounds, today()), fresher = E.badges(S, today()).filter((b) => b.got && !S.badges[b.id]);
    if (run > (S.bestStreak || 0)) S.bestStreak = run;
    for (const b of fresher) { S.badges[b.id] = now; toast(`New badge: ${b.name}`); }
    if (fresher.length) save();
  }
  const done = (k) => { if (!S.done[k]) { S.done[k] = Date.now(); save(); if (k !== "buy") toast("Step done: " + STEPS.find((x) => x[0] === k)[1].toLowerCase()); } };

  // ------------------------------------------------------------------ charts: candles you can drag and pinch (Lightweight Charts by TradingView)
  const C = { up: "#34b896", down: "#f0563f", fg: "#eef6f7", soft: "#a3c1c9", grid: "#143645", gold: "#ffb81c" };
  /** One chart in `el`. label(time) turns a time into words; without it, times are real ones. */
  function board(el, { fy, minMove, line, clock, label }) {
    el.innerHTML = "";
    const ch = LW.createChart(el, {
      autoSize: true, layout: { background: { color: "transparent" }, textColor: C.soft, fontFamily: "Mukta, sans-serif", fontSize: 13 },
      grid: { vertLines: { color: C.grid }, horzLines: { color: C.grid } }, rightPriceScale: { borderVisible: false }, crosshair: { mode: 0 },
      timeScale: { borderVisible: false, timeVisible: !!clock, secondsVisible: false, rightOffset: 2, ...(label ? { tickMarkFormatter: (t) => (t < 6 * DAY ? "" : label(t)), rightOffset: 0, shiftVisibleRangeOnNewBar: false } : {}) },
      localization: { locale: "en-IN", ...(label ? { timeFormatter: label } : {}) }, handleScroll: { vertTouchDrag: false },
    });
    const priceFormat = { type: "custom", formatter: fy, minMove };
    const main = line ? ch.addSeries(LW.LineSeries, { color: C.fg, lineWidth: 2, priceFormat }) : ch.addSeries(LW.CandlestickSeries, { upColor: C.up, downColor: C.down, wickUpColor: C.up, wickDownColor: C.down, borderVisible: false, priceFormat });
    let lines = [];
    const mark = (list) => { lines.forEach((l) => main.removePriceLine(l)); lines = list.map(([price, title, color]) => main.createPriceLine({ price, title, color, lineWidth: 1, lineStyle: 2, axisLabelVisible: true })); };
    return { el, ch, main, mark };
  }

  // ------------------------------------------------------------------ page: trade
  const stats = {}; // how each thing usually moves, from a year of real days
  async function getStats(sym) {
    if (stats[sym]) return stats[sym];
    const d = await M.candles(sym, "1d", 365), moves = d.slice(1).map((k, i) => ({ m: k.c / d[i].c - 1, t: k.t }));
    return (stats[sym] = { usual: E.median(moves.map((x) => Math.abs(x.m))), worst: moves.reduce((a, b) => (b.m < a.m ? b : a)) });
  }
  function stepCard() {
    const i = STEPS.findIndex((x) => !S.done[x[0]]);
    if (i < 0) return "";
    const [, title, text, view] = STEPS[i];
    return `<div class="step"><div><b>Step ${i + 1} of ${STEPS.length}: ${title}</b><span>${text}</span></div>${view !== ui.view ? `<button class="btn" data-go="${view}" ${view === "coach" ? 'data-at="wipe"' : ""}>Open</button>` : ""}</div>`;
  }
  const other = (x) => (x.m === "forex" ? x.name : x.pair); // the smaller of its two names
  const marketRow = (k) => `<button data-coin="${k}" ${pressed(ui.view === "trade" && ui.coin === k)}><span><b>${name(k)}</b><small>${other(LIST[k])}</small></span><span class="num"><b data-px="${k}">…</b><small data-chg="${k}"></small></span></button>`;
  /** The list of everything you can trade, with a filter on top. Used beside the chart and in the box on phones. */
  const marketBox = () => `<div class="tabs" role="group" aria-label="Which markets">${[["all", "All"], ...Object.entries(M.KINDS)].map(([k, t]) => `<button data-filter="${k}" ${pressed(ui.filter === k)}>${t}</button>`).join("")}</div>
    <div class="mlist">${Object.keys(LIST).filter((k) => ui.filter === "all" || LIST[k].m === ui.filter).map(marketRow).join("")}</div>`;
  function paintPrices() {
    document.querySelectorAll("[data-px]").forEach((el) => { const k = el.dataset.px; if (live.p[k] && live.rate) el.textContent = show(k, live.p[k] * shown(k)); });
    document.querySelectorAll("[data-chg]").forEach((el) => { const ch = live.change[el.dataset.chg]; if (ch !== undefined) { el.textContent = pc(ch); el.className = ch >= 0 ? "up" : "down"; } });
  }
  const picks = (name, list) => `<div class="picks">${list.map(([v, t]) => `<button data-set="${name}" data-v="${v}" ${pressed(ui[name] == v)}>${t}</button>`).join("")}</div>`;
  const INDS = { // lines for the chart. own: gets its own strip below the prices
    a20: { t: "Avg 20", lines: [[C.gold, (c) => Y.avg(c, 20)]] }, a50: { t: "Avg 50", lines: [["#6db7ff", (c) => Y.avg(c, 50)]] },
    bands: { t: "Bands", lines: [["#c79bff", (c) => Y.band(c, 20, 1)], ["#c79bff", (c) => Y.band(c, 20, -1)]] },
    rsi: { t: "RSI", own: true, marks: [30, 70], lines: [["#ff9ecb", (c) => Y.rsi(c)]] }, macd: { t: "MACD", own: true, lines: [["#6db7ff", (c) => Y.macd(c)[0]], [C.gold, (c) => Y.macd(c)[1]]] },
  };
  const inds = () => (S.pro ? S.inds.filter((k) => INDS[k]) : []);
  const chartSteps = (sym) => M.steps(sym).filter((k) => S.pro || (k !== "5m" && k !== "4h"));
  const asLine = () => LIST[ui.coin].daily || (S.pro && ui.kind === "line");
  function tradePage() {
    const sym = ui.coin, x = LIST[sym], steps = chartSteps(sym), pro = S.pro, on = inds();
    if (!steps.includes(ui.step)) ui.step = steps[0];
    const tag = x.daily ? "One new price each working day. Source: European Central Bank." : x.m === "crypto" ? `World price by Coin Metrics, in rupees. ${word("world price", "Not an Indian exchange's price")}` : `Live prices by Coin Metrics${M.closed(sym, Date.now()) ? ", but forex is closed for the weekend" : ""}. ${word("forex", "Is forex legal in India?")}`;
    return `${pro ? "" : stepCard()}<div class="strip" role="group" aria-label="Quick switch">${Object.keys(LIST).map((k) => `<button data-coin="${k}" ${pressed(sym === k)}><b>${name(k)}</b> <span data-chg="${k}"></span></button>`).join("")}</div>
      <div class="desk${pro ? " pro" : ""}"><aside class="mbox" aria-label="Markets">${marketBox()}</aside>
      <section class="screen"><div class="sym"><button class="symbtn" data-act="pick" aria-label="${name(sym)}, ${other(x)}. Change market"><b>${name(sym)}</b><small>${other(x)}</small></button><h1 class="symname">${name(sym)}<small>${other(x)}</small></h1>
          <div class="px"><b class="num" id="price">…</b><span id="chg"></span></div></div>
        <div class="tools"><div class="tabs" role="group" aria-label="Time for one candle">${steps.map((k) => `<button data-step="${k}" ${pressed(ui.step === k)}>${STEP_NAMES[k]}</button>`).join("")}</div>
          <button class="protoggle" data-act="pro" role="switch" aria-checked="${!!pro}"><i></i>Pro tools</button></div>
        ${pro ? `<div class="tabs inds" role="group" aria-label="Lines on the chart">${x.daily ? "" : `<button data-kind="${ui.kind === "line" ? "candles" : "line"}" ${pressed(ui.kind === "line")}>Line</button>`}${Object.entries(INDS).map(([k, v]) => `<button data-ind="${k}" ${pressed(on.includes(k))}>${v.t}</button>`).join("")}</div>` : ""}
        <div class="canvas">${pro ? `<div class="pens" id="pens" role="group" aria-label="Drawing tools">${pens()}</div>` : ""}<figure class="chart" id="chart" tabindex="0" role="img" ${on.some((k) => INDS[k].own) ? `style="--more:${on.filter((k) => INDS[k].own).length * 110}px"` : ""}><div class="wait">Loading the chart…</div></figure></div>
        ${pro ? `<div class="penbar" id="penbar" role="status"></div>` : ""}<p class="ohlc num" id="ohlc" aria-live="off"></p>
        <p class="tag">${tag}${x.daily ? "" : ` ${word("candle", "How to read a candle")}`}${[["a20", "average", "Average lines"], ["bands", "bands", "Bands"], ["rsi", "rsi", "RSI"], ["macd", "macd", "MACD"]].filter(([k]) => on.includes(k)).map(([, w, t]) => ` ${word(w, t)}`).join("")}</p>
        <p class="mood" id="mood"></p><p class="quiet">${x.about}</p><button class="btn small" data-act="tolab" style="margin-top:10px">Test a strategy on ${name(sym)}</button></section>
      <section class="bill" id="ticket" aria-label="Buy">${ticket()}</section>
      <section class="own"><h2>What you own</h2><div id="owned"></div></section></div>
      <div class="dock" id="dock"><button class="go" data-act="toslip">${pro ? "Trade" : "Buy"} ${name(sym)}</button><button class="go alt" id="docksell" hidden>Sell</button></div>`;
  }
  /** What the slip is set to. at: the price it would happen at, in the market's own money. */
  function wish() {
    const sym = ui.coin, side = S.pro && ui.side ? "short" : undefined, later = !!(S.pro && ui.when), now = live.p[sym], at = later ? typed(ui.at, 6) / shown(sym) : now;
    return { sym, side, later, now, at, p: at * unit(sym), dir: side ? -1 : 1 };
  }
  function ticket() {
    const sym = ui.coin, x = LIST[sym], fx = x.m === "forex", pro = S.pro, short = pro && ui.side === "short", own = (k, label) => (pro ? `<label class="lim">or <input inputmode="decimal" data-pct="${k}" value="${+ui[k] || ""}" placeholder="off" aria-label="${label}, in percent">%</label>` : "");
    return `<h2>${short ? "Short" : "Buy"} ${name(sym)}</h2><p class="have">You have <b class="num">${rs(S.cash)}</b> in cash</p>
        ${pro ? `<span class="field">Which way? ${word("short", "How a short works")}</span>${picks("side", [["", "Buy, it will rise"], ["short", "Short, it will fall"]])}<span class="field">When?</span>${picks("when", [["", "Now"], ["at", "At my price"]])}
        ${ui.when ? `<label class="field" for="at">Wait until ${name(sym)} is at (${word("own price", "how it works")})</label><div class="amount"><span>${sym === "USDINR" || !fx ? "₹" : ""}</span><input id="at" inputmode="decimal" autocomplete="off" value="${typed(ui.at, 6) || ""}"></div>` : ""}` : ""}
        <label class="field" for="amount">How much money?</label>
        <div class="amount"><span>₹</span><input id="amount" inputmode="decimal" autocomplete="off" value="${ui.amount || ""}"></div>
        <div class="picks" id="quick"></div>
        <span class="field">${short ? "Close by itself if it rises" : "Sell by itself if it falls"} (${word("safety sell")})</span>${picks("stop", fx ? [[1, "1%"], [2, "2%"], [5, "5%"], [0, "Never"]] : [[5, "5%"], [10, "10%"], [20, "20%"], [0, "Never"]])}${own("stop", "Safety sell")}
        ${pro ? `<label class="check"><input type="checkbox" id="trail" ${ui.trail ? "checked" : ""}> Let it follow the price</label> ${word("trailing", "What's that?")}` : ""}
        <div class="truth" id="truth"></div>
        <p class="error" id="error" role="alert"></p><button class="go" id="buy" data-act="buy">Buy</button>
        <details id="more" ${ui.more ? "open" : ""}><summary>Full bill, goal and reason</summary><dl class="rows" id="bill"></dl>
          <span class="field">${short ? "Close by itself if it falls" : "Sell by itself if it rises"} (${word("goal sell")})</span>${picks("target", fx ? [[2, "2%"], [5, "5%"], [0, "Never"]] : [[10, "10%"], [25, "25%"], [0, "Never"]])}${own("target", "Goal sell")}
          <label class="field" for="reason">Why ${short ? "do you think it falls" : "are you buying"}?</label><select id="reason">${Object.entries(REASONS).map(([k, t]) => `<option value="${k}" ${ui.reason === k ? "selected" : ""}>${t}</option>`).join("")}</select></details>`;
  }
  let desk = null; // the chart on screen now
  // ---- drawing on it (draw.js): shapes are saved for each market
  const before = {}; // for undo, until the app closes
  const setMarks = (sym, list) => { (before[sym] = before[sym] || []).push(S.marks[sym] || []); before[sym] = before[sym].slice(-50); S.marks[sym] = list.slice(-100); save(); };
  const penIcon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const pens = () => [["", ["Move and select", "M6 3l12 9-6 1-3 6z"]], ...Object.entries(D.TOOLS)].map(([k, [t, d]]) => `<button data-tool="${k}" aria-label="${t}" title="${t}" ${pressed(!k)}>${penIcon(d)}</button>`).join("") +
    `<button data-act="undo" aria-label="Undo" title="Undo">${penIcon("M8 5 4 9l4 4M4 9h10a5 5 0 0 1 0 10H9")}</button><button data-act="clearpens" aria-label="Remove all drawings" title="Remove all drawings">${penIcon("M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13")}</button>`;
  function penSay(tool, step, shape) {
    document.querySelectorAll("#pens [data-tool]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.tool === (tool || "")));
    if (!$("penbar")) return;
    const colors = Object.entries(D.COLORS).map(([c, t]) => `<button class="dot" data-color="${c}" aria-label="${t}" ${pressed(desk?.pen?.color() === c)}><i style="background:${c}"></i></button>`).join("");
    $("penbar").innerHTML = tool ? `<span><b>${D.TOOLS[tool][0]}.</b> ${tool === "pen" ? "Draw on the chart with your finger or mouse." : step ? "Now tap where it ends." : D.TOOLS[tool][2] === 1 ? "Tap the chart to place it." : "Tap where it starts, or drag."}</span><button class="btn small" data-tool="">Cancel</button>`
      : shape ? `<span class="dots5">${colors}</span><button class="btn small" data-act="droppen">Delete</button>` : (S.marks[ui.coin] || []).length ? `<span class="quiet">Tap a drawing to move, recolour or delete it.</span>` : `<span class="quiet">Pick a tool to draw on the chart.</span>`;
  }
  function askNote(done) {
    dialog(`<h2 id="dlg-title">Write a note</h2><input class="text" id="notetext" maxlength="40" autocomplete="off" aria-label="Your note"><button class="go" id="noteok">Put it on the chart</button>`);
    const ok = (e) => { e.stopPropagation(); const t = $("notetext").value.trim(); if (!t) return $("notetext").focus(); close(); done(t); };
    $("noteok").onclick = ok; $("notetext").onkeydown = (e) => { if (e.key === "Enter") ok(e); }; $("notetext").focus();
  }
  /** Turns a real time into the chart's: it draws in UTC, so shift to the phone's own time. */
  const clocked = (step) => !step.endsWith("d") && !step.endsWith("w");
  const chartTime = (sym, step) => { const zone = new Date().getTimezoneOffset() * -60; return (t) => (clocked(step) ? t / 1000 + zone : Math.floor((t) / DAY) * 86400); };
  const finest = (x) => 10 ** Math.min(0, Math.floor(Math.log10(x)) - 4); // the smallest price step worth showing
  async function drawChart() {
    const el = $("chart"), sym = ui.coin, step = ui.step, line = asLine(), on = inds(), key = [sym, step, line, S.pro, on].join();
    if (!el) return;
    try {
      const k = await M.candles(sym, step, 500);
      if ($("chart") !== el || !live.rate || key !== [ui.coin, ui.step, asLine(), S.pro, inds()].join()) return;
      const f = shown(sym), time = chartTime(sym, step);
      const data = k.map((c) => ({ t: c.t, time: time(c.t), open: c.o * f, high: c.h * f, low: c.l * f, close: c.c * f, value: c.c * f }));
      const isNew = desk?.el !== el;
      if (isNew) {
        desk?.ch.remove();
        desk = board(el, { fy: (x) => show(sym, x), minMove: finest(data[data.length - 1].close), line, clock: clocked(step) });
        const d0 = desk;
        if (S.pro) desk.pen = D.attach({ el, ch: desk.ch, main: desk.main, size: M.STEPS[step] * MIN, data: () => d0.data || [], scale: () => shown(sym), fmt: (p) => show(sym, p * shown(sym)), get: () => S.marks[sym] || [], set: (list) => setMarks(sym, list), say: penSay, ask: askNote });
        penSay(null);
        let pane = 0;
        desk.lines = on.flatMap((k) => { // each line with the sum that fills it
          const { own, marks = [], lines } = INDS[k], at = own ? ++pane : 0, priceFormat = { type: "custom", minMove: 1e-6, formatter: k === "rsi" ? (v) => v.toFixed(0) : own ? (v) => (+v.toPrecision(3)).toLocaleString("en-IN", { maximumFractionDigits: 6 }) : (v) => show(sym, v) };
          return lines.map(([color, make], i) => { const s = d0.ch.addSeries(LW.LineSeries, { color, lineWidth: 2, lastValueVisible: false, priceLineVisible: false, crosshairMarkerVisible: false, priceFormat }, at); if (!i) marks.forEach((price) => s.createPriceLine({ price, color: C.soft, lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: "" })); return [s, make]; });
        });
        d0.ch.panes().forEach((p, i, all) => p.setStretchFactor(i ? 1 : Math.max(2, ($("chart").clientHeight - 110 * (all.length - 1)) / 110)));
        desk.ch.subscribeCrosshairMove((e) => { const i = e.time === undefined ? -1 : desk.data.findIndex((d) => d.time === e.time); readCandle(i < 0 ? desk.data.length - 1 : i); });
        let at = null;
        el.onkeydown = (e) => { if (d0.pen?.key(e.key, at ?? d0.data.length - 1)) return e.preventDefault(); const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return; e.preventDefault(); at = Math.min(desk.data.length - 1, Math.max(0, (at ?? desk.data.length) + d)); desk.ch.setCrosshairPosition(desk.data[at].close, desk.data[at].time, desk.main); readCandle(at); };
      }
      Object.assign(desk, { data, sym, at: Date.now() });
      desk.main.setData(data);
      const closes = data.map((d) => d.close);
      for (const [s, make] of desk.lines) s.setData(make(closes).map((value, i) => ({ time: data[i].time, value })).filter((d) => !Number.isNaN(d.value)));
      if (isNew) desk.ch.timeScale().setVisibleLogicalRange({ from: data.length - Math.min(data.length, Math.round(el.clientWidth / 7)), to: data.length + 2 });
      markLots(); readCandle(data.length - 1);
      const last = data[data.length - 1];
      el.setAttribute("aria-label", `${name(sym)} price chart, now ${show(sym, last.close)}. Use the left and right arrow keys to read it. ${S.pro ? "With a drawing tool picked, press Enter to place a point." : ""}`);
    } catch { if ($("chart") === el && !(desk?.el === el)) el.innerHTML = `<div class="wait"><p>The chart didn't load. Check your internet.<br><button class="btn" data-act="redraw" style="margin-top:10px">Try again</button></p></div>`; }
  }
  function readCandle(i) {
    const d = desk.data[i], f = (x) => show(desk.sym, x), was = desk.data[i - 1];
    if (!d || !$("ohlc")) return;
    const ch = was ? d.close / was.close - 1 : 0;
    $("ohlc").innerHTML = (LIST[desk.sym].daily ? "" : `<span>Open ${f(d.open)}</span><span>High ${f(d.high)}</span><span>Low ${f(d.low)}</span>`) + `<span>Close ${f(d.close)}</span>${pcs(ch)}`;
  }
  function markLots() {
    const f = shown(desk.sym), l = S.lots.filter((x) => x.coin === desk.sym).pop(), s = l && E.RULES[l.m || "crypto"].spread;
    desk.mark([...(l ? [[l.buyUsd * (l.side ? 1 - s : 1 + s) * f, l.side ? "You shorted" : "You bought", C.gold], ...(l.stopUsd ? [[l.stopUsd * f, "Safety sell", C.down]] : []), ...(l.targetUsd ? [[l.targetUsd * f, "Goal sell", C.up]] : [])] : []),
      ...S.orders.filter((o) => o.coin === desk.sym).map((o) => [o.at * f, o.side ? "Short order" : "Buy order", C.soft])]);
  }
  function refreshTrade() {
    const sym = ui.coin, x = LIST[sym], p = inr(sym), ch = live.change[sym], st = stats[sym];
    if (!st) getStats(sym).then(() => ui.view === "trade" && ui.coin === sym && refreshTrade(), () => {});
    if (p) {
      $("price").textContent = show(sym, live.p[sym] * shown(sym));
      if (ch !== undefined) {
        $("chg").innerHTML = pcs(ch);
        const k = st ? Math.abs(ch) / (st.usual || 1) : 0;
        $("mood").innerHTML = st ? `<b>${k < 0.6 ? "A quiet day" : k < 1.8 ? "A normal day" : k < 3.5 ? "A busy day" : "A wild day"} for ${name(sym)}.</b> It usually moves about ${pct(st.usual)} a day.${k >= 3.5 ? " Be careful: people rush in and out on days like this." : ""}` : "";
      }
      if (desk?.sym === sym && desk.el === $("chart") && desk.at) { // the newest candle moves with the price
        const v = live.p[sym] * shown(sym), d = desk.data[desk.data.length - 1];
        if (d.close !== v) { d.close = d.value = v; d.high = Math.max(d.high, v); d.low = Math.min(d.low, v); desk.main.update(d); }
      }
    }
    const cash = Math.floor(S.cash), b = $("buy"), w = wish(), all = known() ? total() : 0;
    const risk = S.pro && all && ui.stop > 0 ? Math.floor(Math.min(cash, E.sizeFor(all * 0.01, +ui.stop, x.m, w.side))) : 0;
    const quick = [...[500, 1000, 2500].filter((v) => v < cash).map((v) => [v, rs(v, 0)]), ...(cash >= 100 ? [[cash, "All"]] : []), ...(risk >= 100 ? [[risk, "Risk 1%"]] : [])];
    const html = quick.map(([v, t]) => `<button data-amount="${v}" ${pressed(ui.amount === v)}>${t}</button>`).join("") + (risk >= 100 ? word("risk 1%", "What's Risk 1%?") : "");
    if ($("quick").dataset.h !== html) { const at = [...$("quick").children].indexOf(document.activeElement); $("quick").innerHTML = html; $("quick").dataset.h = html; if (at >= 0) $("quick").children[at]?.focus({ preventScroll: true }); } // keyboard users keep their place
    const near = !w.later || (w.at > w.now / 10 && w.at < w.now * 10), q = w.p > 0 && near ? E.quoteBuy(ui.amount || 0, w.p, x.m, w.side) : null, most = w.side ? 90 : 1000, bad = !(ui.stop <= 90) ? "Safety sell: type a number up to 90" : !(ui.target <= most) ? `Goal sell: type a number up to ${most}` : "", ok = q && !bad && ui.amount >= 100 && ui.amount <= S.cash && q.qty > 0;
    for (const el of document.querySelectorAll("[data-pct]")) el.setAttribute("aria-invalid", !(ui[el.dataset.pct] <= (el.dataset.pct === "stop" ? 90 : most)));
    const ready = fresh(sym) || (w.later && w.now > 0 && M.closed(sym, Date.now())); // an order can be placed while the market rests
    b.disabled = !ok || !ready;
    b.textContent = !ready ? noPrice(sym) : S.cash < 100 ? "No cash left: sell something first" : Number.isNaN(ui.amount) ? "Type a plain number, like 500 or 250.50" : ui.amount > S.cash ? `You have ${rs(S.cash)} in cash` : !(ui.amount >= 100) ? "Type ₹100 or more" : !q ? "Type the price to wait for" : bad ? bad : `${w.side ? "Short" : "Buy"} ${rs(ui.amount, ui.amount % 1 ? 2 : 0)} of ${name(sym)}${w.later ? " at my price" : ""}`;
    $("bill").hidden = $("truth").hidden = !ok;
    if (ok) {
      const lot = { ...q, paid: q.amount }, fx = x.m === "forex", up = fx ? 0.01 : 0.1, keepAt = (move) => E.quoteSell(lot, w.p * (1 + w.dir * move), S.shareGain).keep, keep = keepAt(up), row = (a, v) => `<div><dt>${a}</dt><dd>${v}</dd></div>`, moves = w.side ? "falls" : "rises", part = all ? ui.amount / all : 0;
      $("truth").innerHTML = (fx ? `<b>If it ${moves} 1%, you gain ${rs(keep)}.</b>Currencies move slowly. That's why people borrow to trade them, and why many lose everything.` : `<b>If it ${moves} 10%, you keep ${rs(keep)}, not ${rs(q.cost * up)}.</b>${word("fee", "Fees")} and ${word("tax")} take the rest.`) + (ui.stop > 0 ? ` If your safety sell is reached, you lose about ${rs(-keepAt(-ui.stop / 100))}.` : "") + (part > 0.5 ? `<p><b>This puts ${pct(part, 0)} of your money in one trade.</b></p>` : "");
      $("bill").innerHTML = row(`${word("fee", "Fee")} and charges to buy`, rs(q.fee)) + row(`${word("spread", "Spread")}, each way`, pct(E.RULES[x.m].spread, 2)) + (fx || w.side ? "" : row(`${x.name} you get`, qty(q.qty))) + row(`It must ${w.side ? "fall" : "rise"} this much before you're ahead`, pct(E.breakEven(lot) / w.p - 1, 2)) +
        (st ? row("On a usual day you'd go up or down about", rs(q.amount * st.usual)) + (w.side ? "" : row(`On its worst day in a year (${date(st.worst.t)}) you'd have lost`, rs(-q.amount * st.worst.m))) : "");
    }
    const mine = S.lots.filter((l) => l.coin === sym).pop();
    $("docksell").hidden = !mine; if (mine) $("docksell").dataset.sell = mine.id;
    refreshOwned();
  }
  const slipSeen = new IntersectionObserver((list) => { if ($("dock")) $("dock").hidden = list[list.length - 1].isIntersecting; }, { rootMargin: "0px 0px -25% 0px" }); // the lowest quarter doesn't count: the menu covers part of it
  function refreshOwned() {
    const at = (sym, v) => show(sym, v * shown(sym));
    const html = (S.lots.length ? `<ul class="list">${S.lots.map((l) => {
      const p = inr(l.coin), k = p && live.rate ? E.quoteSell(l, p, S.shareGain).keep : null, up = "rises to", down = "falls to", [bad, good] = l.side ? [up, down] : [down, up], act = l.side ? "Closes" : "Sells";
      const auto = [l.stopUsd && `if it ${bad} ${at(l.coin, l.stopUsd)}${l.trail ? " (follows the price)" : ""}`, l.targetUsd && `if it ${good} ${at(l.coin, l.targetUsd)}`].filter(Boolean).join(" or ");
      return `<li><div><b>${what(l)}</b> <span class="kind">${M.KINDS[l.m || "crypto"]}</span><br><span class="quiet">${rs(l.paid)} put in ${ago(Date.now() - l.buyAt)} ago. ${auto ? `${act} ${auto}.` : "No safety sell."} <button class="word" data-edit="${l.id}" aria-label="Change the safety and goal sell of ${what(l)}">Change</button></span></div><div>${k === null ? "" : `<b>${signed(k)}</b><br><small>${pcs(k / l.paid)}</small><br>`}<button class="btn small" data-sell="${l.id}">${l.side ? "Close" : "Sell"}</button></div></li>`;
    }).join("")}</ul><p class="quiet" style="margin-top:8px">What you'd gain or lose if you sold now, after fees and tax${S.lots.some((l) => l.m === "forex") ? " (forex tax isn't counted)" : ""}.</p>` : `<p class="empty">Nothing yet. Your first buy will show up here, with what you'd really keep if you sold it.</p>`) +
      (S.orders.length ? `<h3 style="margin-top:22px">Waiting orders</h3><ul class="list">${S.orders.map((o) => `<li><div><b>${o.side ? "Short" : "Buy"} ${rs(o.amount, o.amount % 1 ? 2 : 0)} of ${name(o.coin)}</b><br><span class="quiet">When it ${o.above ? "rises" : "falls"} to ${at(o.coin, o.at)}. The money is taken then.</span></div><div><button class="btn small" data-cancel="${o.id}">Cancel</button></div></li>`).join("")}</ul>` : "");
    if ($("owned").dataset.h !== html) {
      const on = $("owned").contains(document.activeElement) && document.activeElement.dataset, k = on && ["sell", "edit", "cancel"].find((x) => on[x]);
      $("owned").innerHTML = html; $("owned").dataset.h = html;
      if (k) $("owned").querySelector(`[data-${k}="${on[k]}"]`)?.focus({ preventScroll: true }); // the page must not jump while they read the chart
    }
  }

  // ------------------------------------------------------------------ page: strategy (its sums are in strategy.js)
  const STARTERS = [ // examples to change, not advice
    { name: "Ride the average", buy: [["crossUp", 20]], sell: [["crossDown", 20]], stop: 10, target: 0, hold: 0 },
    { name: "Buy the dip", buy: [["rsiBelow", 30]], sell: [["rsiAbove", 55]], stop: 10, target: 0, hold: 0 },
    { name: "New highs", buy: [["high", 20]], sell: [["low", 10]], stop: 10, target: 0, hold: 0 },
    { name: "Two averages", buy: [["fastUp", 10, 50]], sell: [["fastDown", 10, 50]], stop: 0, target: 0, hold: 0 },
    { name: "Below the band", buy: [["bandLow", 20]], sell: [["bandHigh", 20]], stop: 10, target: 0, hold: 20 },
  ];
  const copy = (x) => JSON.parse(JSON.stringify(x));
  const testSteps = (sym) => M.steps(sym).filter((k) => k !== "4h"); // only 7 days of those: about 40 candles, too few for a test
  const draft = () => { if (!S.plan) S.plan = { ...copy(STARTERS[0]), coin: "BTC", step: "1d" }; if (!LIST[S.plan.coin]) { S.plan.coin = "BTC"; S.plan.step = "1d"; } if (!testSteps(S.plan.coin).includes(S.plan.step)) S.plan.step = "1d"; return S.plan; };
  const sentence = ([r, ...n]) => { let i = 0; return Y.RULES[r].text.replace(/#/g, () => n[i++]); };
  const inWords = (p) => `Buys when ${p.buy.map(sentence).join(" and ").toLowerCase().replace(/rsi|macd/g, (x) => x.toUpperCase())}.`;
  let lab = null, labCharts = []; // the last test, and the charts that show it
  const clearLab = () => { labCharts.forEach((c) => c.ch.remove()); labCharts = []; };

  function labPage() {
    return `<div class="lab"><div class="head"><h1>Test your strategy</h1><p class="lead">Set the rules once. See how they'd have done on ${word("old prices", "real old prices")}, then let them trade new ones with fake money.</p></div>
      <section class="bill" id="slip" aria-label="Your rules">${slip()}</section>
      <div class="found"><div id="runs"></div><div id="result"></div></div></div>`;
  }
  function slip() {
    const p = draft(), opt = (v, t, on) => `<option value="${v}" ${on ? "selected" : ""}>${t}</option>`, saved = S.plans.findIndex((x) => x.name === p.name);
    const rules = (side) => p[side].map(([r, ...n], i) => `<li>${i ? `<em>${side === "buy" ? "and" : "or"}</em>` : ""}<div class="rule"><select data-rule="${side}.${i}" aria-label="${side === "buy" ? "Buy" : "Sell"} rule ${i + 1}">${Object.entries(Y.RULES).map(([k, x]) => opt(k, x.text.replace(/#/g, "…"), k === r)).join("")}</select><button data-drop="${side}.${i}" aria-label="Remove this rule">✕</button></div>
      ${n.length ? `<div class="nums">${n.map((v, j) => { const bits = Y.RULES[r].text.split("#"); return `<label>${j ? "" : bits[0].trim().split(" ").slice(-2).join(" ")} <input inputmode="decimal" data-num="${side}.${i}.${j}" value="${v}" aria-label="Number ${j + 1} in: ${Y.RULES[r].text.replace(/#/g, "…")}"> ${bits[j + 1].trim()}</label>`; }).join("")}</div>` : ""}</li>`).join("");
    const limit = (k, before, after) => `<label class="lim">${before}<input inputmode="decimal" data-lim="${k}" value="${p[k] || ""}" placeholder="off">${after}</label>`;
    return `<h2>Your rules</h2><div class="picks">${STARTERS.map((x, i) => `<button data-plan="s${i}" ${pressed(x.name === p.name)}>${x.name}</button>`).join("")}${S.plans.map((x, i) => `<button data-plan="p${i}" ${pressed(i === saved)}>${x.name}</button>`).join("")}</div>
      <div class="pair"><label class="field">Market<select data-lab="coin">${Object.entries(LIST).map(([k, x]) => opt(k, name(k), k === p.coin)).join("")}</select></label><label class="field">Each candle<select data-lab="step">${testSteps(p.coin).map((k) => opt(k, { "5m": "5 minutes", "15m": "15 minutes", "1h": "1 hour", "4h": "4 hours", "1d": "1 day", "1w": "1 week" }[k], k === p.step)).join("")}</select></label></div>
      <span class="field">Buy when${p.buy.length > 1 ? " all of these are true" : ""}</span><ul class="rules">${rules("buy")}</ul>${p.buy.length < 4 ? `<button class="word" data-add="buy">Add a buy rule</button>` : ""}
      <span class="field">Sell when${p.sell.length > 1 ? " any of these is true" : ""}</span><ul class="rules">${rules("sell")}</ul>${p.sell.length < 4 ? `<button class="word" data-add="sell">Add a sell rule</button>` : ""}
      <span class="field">Also sell</span>${limit("stop", "if it falls ", "%")}${limit("target", "if it rises ", "%")}${limit("hold", "after ", "candles")}
      <p class="error" id="error" role="alert"></p><button class="go" data-act="testplan" id="testbtn">Test it on old prices</button>
      <div class="controls" style="margin-top:10px"><button class="go alt" data-act="saveplan">Save</button>${saved >= 0 ? `<button class="go alt" data-act="dropplan">Remove</button>` : ""}</div>
      <p class="have" style="margin-top:12px">What do ${word("rsi", "RSI")}, ${word("macd", "MACD")} and ${word("bands")} mean?</p>`;
  }
  /** Any change on the slip. d: the data-… of what was touched. */
  function editPlan(d, el) {
    const p = draft(), at = (d.rule || d.num || d.drop || "").split(".");
    if (d.plan) { const x = d.plan[0] === "s" ? STARTERS[+d.plan.slice(1)] : S.plans[+d.plan.slice(1)]; S.plan = { coin: p.coin, step: p.step, ...copy(x) }; draft(); if (!testSteps(S.plan.coin).includes(S.plan.step)) S.plan.step = "1d"; }
    else if (d.lab) { p[d.lab] = el.value; if (!testSteps(p.coin).includes(p.step)) p.step = "1d"; }
    else if (d.rule) p[at[0]][at[1]] = [el.value, ...Y.RULES[el.value].nums.map((n) => n[0])];
    else if (d.num) { const r = p[at[0]][at[1]]; r[+at[2] + 1] = Y.tidy(r[0], +at[2], el.value); }
    else if (d.lim) { const v = Math.min(d.lim === "hold" ? 1000 : d.lim === "stop" ? 90 : 1000, Math.max(0, +el.value || 0)); p[d.lim] = d.lim === "hold" ? Math.round(v) : v; }
    else if (d.add) p[d.add].push(d.add === "buy" ? ["above", 50] : ["rsiAbove", 70]);
    else if (d.drop) p[at[0]].splice(+at[1], 1);
    else return;
    save();
    const [what] = Object.entries(d)[0] || [], back = el && `[data-${what}="${d[what]}"]`;
    $("slip").innerHTML = slip();
    if (back) $("slip").querySelector(back)?.focus();
    if ($("stale")) $("stale").hidden = !lab || JSON.stringify(lab.plan) === JSON.stringify(draft());
  }
  function savePlan() {
    const n = clean($("pname").value);
    if (!n) { $("ferr").textContent = "Type a name with letters or numbers."; return; }
    if (STARTERS.some((x) => x.name === n)) { $("ferr").textContent = "That's the name of an example. Pick another one."; return; }
    if (S.plans.length >= 20 && !S.plans.some((x) => x.name === n)) { $("ferr").textContent = "You have 20 saved strategies. Remove one first."; return; }
    draft().name = n;
    S.plans = [...S.plans.filter((x) => x.name !== n), copy(S.plan)];
    save(); close(); $("slip").innerHTML = slip(); toast(`Saved "${n}"`);
  }
  function dropPlan() { const n = draft().name; S.plans = S.plans.filter((x) => x.name !== n); S.plan = null; save(); $("slip").innerHTML = slip(); toast(`Removed "${n}"`); }

  async function testPlan(btn) {
    const p = copy(draft());
    if (!p.buy.length) { $("error").textContent = "Add at least one buy rule."; return; }
    if (!p.sell.length && !p.stop && !p.target && !p.hold) { $("error").textContent = "It would never sell. Add a sell rule or a limit."; return; }
    btn.disabled = true; btn.textContent = "Fetching old prices…"; $("error").textContent = "";
    try {
      const k = (await M.history(p.coin, p.step)).filter((c) => c.T <= Date.now()), m = LIST[p.coin].m, r = Y.test(p, m, k);
      if (!r) throw new Error("short");
      const odds = r.trades.length ? E.luck(r.trades, () => r.closes, (t) => t.bars, Math.min(1000, Math.ceil(1e5 / r.trades.length))) : null;
      lab = { plan: p, k, r, odds, all: null }; S.tries++; save();
      if (ui.view === "lab") { showResult(); $("result").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); }
    } catch (e) { if ($("error")) $("error").textContent = e.message === "short" ? "There aren't enough old prices for these rules. Try smaller numbers or another candle size." : "The old prices didn't load. Check your internet and try again."; }
    if ($("testbtn")) { $("testbtn").disabled = false; $("testbtn").textContent = "Test it on old prices"; }
  }
  function showResult() {
    clearLab();
    if (!lab || !LIST[lab.plan.coin]) { $("result").innerHTML = `<p class="empty" style="margin-top:20px">Pick an example or write your own rules, then tap "Test it on old prices". You'll see every buy and sell on the chart, and whether the result could just be luck.</p>`; return; }
    const { plan: p, k, r, odds } = lab, sym = p.coin, n = r.trades.length, day = (t) => date((t)), span = (r.to - r.from) / DAY, won = r.end > r.hold && r.end > r.money, fd = r.money * (1 + (E.FD * (r.to - r.from)) / (365 * DAY));
    const race = [["Your strategy", r.end, "you"], [`Buying ${name(sym)} once and holding`, r.hold, ""], [word("fd", "Fixed deposit"), fd, ""]].sort((a, b) => b[1] - a[1]);
    const ahead = r.thirds.filter((x) => x.me > x.hold).length, beat = odds ? Math.round(odds.beat * 100) : 0;
    const checks = [
      [n >= 30 && span >= 90, `${plural(n, "trade")} in ${span > 730 ? Math.round(span / 365) + " years" : ago(span * DAY)}`, n < 30 ? "Too few to prove anything. Aim for 30 or more." : span < 90 ? "Enough trades, but one short stretch of time proves nothing. Try 1-day candles, which go back years." : "Enough to say something."],
      [beat >= 95, `Better than ${beat}% of random timing`, beat >= 95 ? "That's hard to do by luck alone." : "The same number of buys at random moments could easily have done this."],
      [won, r.end > r.hold ? `${rs(r.end - r.hold)} ahead of holding` : `${rs(r.hold - r.end)} behind holding`, won ? "The work paid off compared with doing nothing." : r.end > r.hold ? "It lost less than holding, but it still lost money." : "Buying once and doing nothing would have been better."],
      [ahead === 3, `Ahead of holding in ${ahead} of 3 stretches of time`, r.thirds.map((x) => `${day(x.from)} to ${day(x.to)}: ${pc(x.me, 0)}, holding ${pc(x.hold, 0)}.`).join("<br>")],
    ], failed = checks.filter((c) => !c[0]).length;
    const lines = [...new Map([...p.buy, ...p.sell].filter(([q]) => Y.RULES[q].line).map(([q, ...a]) => Y.RULES[q].line(k.map((c) => c.c), ...a))).entries()].slice(0, 4), tints = [C.gold, "#6db7ff", "#c79bff", "#ff9ecb"];
    const wins = r.trades.filter((t) => t.keep > 0).map((t) => t.keep / t.paid), losses = r.trades.filter((t) => t.keep <= 0).map((t) => t.keep / t.paid);
    $("result").innerHTML = `<section style="margin-top:26px"><p class="tag" id="stale" ${JSON.stringify(p) === JSON.stringify(draft()) ? "hidden" : ""}>You've changed the rules since this test. Test again to see the new result.</p>
        <p class="quiet">${p.name}, ${name(sym)}, ${day(r.from)} to ${day(r.to)}</p><h2 class="huge num">${rs(r.money, 0)} became ${rs(r.end, 0)}</h2><p class="lead">${LIST[sym].m === "forex" ? "After the spread. Tax isn't counted, because it depends on your income." : "After every fee and tax."}${n ? "" : " It never bought anything."}${r.short ? " Sometimes there wasn't enough money for one buy." : ""}</p>
        <div class="race">${race.map(([t, v, c]) => `<div class="${c}"><div class="between"><span>${t}</span><b class="num">${rs(v, 0)}</b></div><div class="bar" style="width:${(v / race[0][1]) * 100}%"></div></div>`).join("")}</div></section>
      <section><h2>${!n ? "Nothing to judge yet" : failed ? `Not proven: it missed ${failed} of 4 checks` : "It passed all 4 checks"}</h2>${failed ? "" : `<p class="lead">Good sign, but old prices prove nothing about new ones. Run it on new prices before you believe it.</p>`}
        ${n ? checks.map(([ok, t, x]) => `<div class="note"><h3 data-mark="${ok ? "✓" : "✕"}">${t}</h3><p>${x}</p></div>`).join("") : `<p class="lead">Loosen a rule or try another market.</p>`}
        ${S.tries >= 10 ? `<p class="lead">You've run ${S.tries} tests so far. The more versions you try, the more likely one looks good by luck.</p>` : ""}
        <div class="controls"><button class="go${failed || !n ? " alt" : ""}" data-act="runplan">Run it on new prices</button><button class="go alt" data-act="everywhere" id="evbtn">Test it on every market</button></div><div id="every">${lab.all || ""}</div></section>
      <section><h2>Every buy and sell</h2><p class="tag"><span style="color:${C.gold}">▲</span> buy <span style="margin-left:10px">▼</span> sell${lines.map(([t], i) => `<span style="margin-left:14px;color:${tints[i]}">${t}</span>`).join("")}</p><figure class="chart" id="labchart" role="img" aria-label="Price chart with ${n} buys and their sells. They are listed below."></figure></section>
      <section><h2>Your money along the way</h2><p class="tag"><span style="color:${C.gold}">Your strategy</span><span style="margin-left:14px">Holding</span></p><figure class="chart low" id="labmoney" role="img" aria-label="Your strategy ended at ${rs(r.end, 0)}, holding at ${rs(r.hold, 0)}."></figure>
        <dl class="tiles"><div><dt>Winning trades</dt><dd>${r.won} of ${n}</dd></div><div><dt>${word("worst fall", "Biggest fall")}</dt><dd>${pct(r.fall, 0)}</dd></div><div><dt>Holding's biggest fall</dt><dd>${pct(r.holdFall, 0)}</dd></div>${wins.length ? `<div><dt>Typical win</dt><dd>${pc(E.median(wins))}</dd></div>` : ""}${losses.length ? `<div><dt>Typical loss</dt><dd>${pc(E.median(losses))}</dd></div>` : ""}</dl></section>
      ${n ? `<section><h2>${n > 20 ? "Last 20 trades" : "All trades"}</h2>${tradeRows(r.trades.slice(-20), sym, p.step)}</section>` : ""}
      <p class="quiet" style="margin-top:20px">Each buy uses all the money and happens at the next candle's opening price. If one candle touches both the fall and the rise limit, the fall counts. No borrowing and no betting on falls. Practice, not advice.</p>`;
    const time = chartTime(sym, p.step), f = shown(sym), num = (x) => show(sym, x), a = board($("labchart"), { fy: num, minMove: finest(k[k.length - 1].c * f), line: LIST[sym].daily, clock: clocked(p.step) });
    a.main.setData(k.map((c) => ({ time: time(c.t), open: c.o * f, high: c.h * f, low: c.l * f, close: c.c * f, value: c.c * f })));
    lines.forEach(([, v], i) => a.ch.addSeries(LW.LineSeries, { color: tints[i], lineWidth: 2, lastValueVisible: false, priceLineVisible: false, crosshairMarkerVisible: false }).setData(v.map((x, j) => (Number.isNaN(x) ? null : { time: time(k[j].t), value: x * f })).filter(Boolean)));
    LW.createSeriesMarkers(a.main, r.trades.flatMap((t) => [{ time: time(t.at), position: "belowBar", shape: "arrowUp", color: C.gold }, ...(t.how === "end" ? [] : [{ time: time(t.out), position: "aboveBar", shape: "arrowDown", color: C.fg }])]).sort((x, y) => x.time - y.time));
    a.ch.timeScale().setVisibleLogicalRange({ from: k.length - Math.min(k.length, Math.round(a.el.clientWidth / 5)), to: k.length + 2 });
    const b = board($("labmoney"), { fy: (x) => rs(x, 0), minMove: 1, line: true, clock: clocked(p.step) });
    const some = r.worth.map((x, i) => ({ time: time(x.t), me: x.v, hold: r.held[i] })).filter((_, i, all) => (all.length - 1 - i) % Math.ceil(all.length / 250) === 0); // few enough to fit the whole time on a phone
    b.main.applyOptions({ color: C.soft, lineWidth: 1 }); b.main.setData(some.map((x) => ({ time: x.time, value: x.hold })));
    b.ch.addSeries(LW.LineSeries, { color: C.gold, lineWidth: 2, priceFormat: { type: "custom", formatter: (x) => rs(x, 0), minMove: 1 } }).setData(some.map((x) => ({ time: x.time, value: x.me })));
    b.ch.timeScale().fitContent();
    labCharts = [a, b];
  }
  const moment = (t) => new Date(t).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  const tradeRows = (list, sym, step) => `<ul class="list">${[...list].reverse().map((t) => `<li><div><b>${(clocked(step) ? moment : date)(t.at)}</b> to ${(clocked(step) ? moment : date)(t.out)}<br><span class="quiet">${show(sym, t.buy * shown(sym))} to ${show(sym, t.sell * shown(sym))}. ${{ rule: "Sold by your rule", safety: "Fell to your limit", goal: "Rose to your limit", end: "Still open at the end" }[t.how]}.</span></div><div><b>${signed(t.keep)}</b><br><small>${pcs(t.keep / t.paid)}</small></div></li>`).join("")}</ul>`;
  /** The same rules on everything else: a real idea usually works in more than one place. */
  async function everywhere(btn) {
    const mine = lab, { plan: p } = mine;
    btn.disabled = true; btn.textContent = "Testing…";
    const syms = Object.keys(LIST).filter((s) => testSteps(s).includes(p.step)), rows = (await Promise.allSettled(syms.map(async (s) => [s, Y.test(p, LIST[s].m, (await M.history(s, p.step)).filter((c) => c.T <= Date.now()))]))).filter((x) => x.status === "fulfilled" && x.value[1]).map((x) => x.value);
    const won = rows.filter(([, r]) => r.end > r.money).length, beat = rows.filter(([, r]) => r.end > r.hold).length;
    mine.all = rows.length ? `<h3 style="margin-top:22px">It made money in ${won} of ${rows.length} markets and beat holding in ${beat}</h3><p class="lead">A real idea usually works in more than one place. Be careful with huge numbers: some coins rose thousands of times over, so almost any rule shows a big gain on them. What counts is whether it beat holding.</p><ul class="list">${rows.map(([s, r]) => `<li><div><b>${name(s)}</b><br><span class="quiet">${r.trades.length} trades. Holding: ${pc(r.hold / r.money - 1, 0)}</span></div><div><b>${pcs(r.end / r.money - 1)}</b><br><small>${r.end > r.hold ? "beat holding" : "behind holding"}</small></div></li>`).join("")}</ul>` : `<p class="lead">The old prices didn't load. Check your internet and try again.</p>`;
    if (lab === mine && $("every")) { $("every").innerHTML = mine.all; btn.disabled = false; btn.textContent = "Test it on every market"; }
  }

  // ---- running on new prices: each one has its own fake ₹10,000, apart from the person's own trades
  function runPlan() {
    if (S.runs.length >= 5) return toast("Five strategies are running. Stop one first.");
    const { plan: p, k } = lab, now = Date.now(), seen = k.filter((c) => c.T <= now), t = Math.max(seen[seen.length - 1].t, now - 2 * M.STEPS[p.step] * MIN); // a test from earlier must not trade the time in between
    S.runs.push({ id: S.nextId++, since: now, plan: copy(p), s: Y.fresh(10000, t) });
    save(); refreshRuns(); $("runs").scrollIntoView({ block: "center" }); toast(`"${p.name}" is running with fake money`);
  }
  const tried = {};
  /** Lets every running strategy see the candles that finished since it last looked, also after the app was closed. */
  async function runPlans() {
    const now = Date.now(), was = S;
    for (const r of S.runs) {
      const { coin, step } = r.plan, size = M.STEPS[step] * MIN;
      if (!LIST[coin] || now < r.s.t + 2 * size || now - (tried[r.id] || 0) < MIN) continue;
      tried[r.id] = now;
      let k;
      // shortcut: candles under a day only go back 7 days, so a strategy on them misses what happened before that if the app stays closed for longer
      try { k = await M.history(coin, step, Math.min(20000, Y.warm(r.plan) + Math.ceil((now - r.s.t) / size) + 200), true); } catch { continue; }
      if (S !== was) return;
      const n = r.s.trades.length, held = r.s.held?.at;
      Y.play(r.plan, LIST[coin].m, k, r.s, now);
      if (r.s.trades.length > n) toast(`"${r.plan.name}" sold ${name(coin)}: ${r.s.trades[r.s.trades.length - 1].keep >= 0 ? "a gain" : "a loss"}`); else if (r.s.held && r.s.held.at !== held) toast(`"${r.plan.name}" bought ${name(coin)}`);
      r.s.trades = r.s.trades.slice(-300);
      save();
    }
  }
  const runWorth = (r) => r.s.cash + (r.s.held ? E.quoteSell(r.s.held, live.p[r.plan.coin] || r.s.held.open, r.s.gain).get : 0);
  function refreshRuns() {
    if (!$("runs")) return;
    const html = S.runs.length ? `<section style="margin-top:22px"><h2>Running on new prices</h2><ul class="list">${S.runs.map((r) => { const { coin, step } = r.plan, w = runWorth(r), n = r.s.trades.length; return `<li><div><b>${r.plan.name}</b> on ${name(coin)}, ${STEP_NAMES[step]} candles<br><span class="quiet">${!LIST[coin] ? "This market isn't available here." : r.s.held ? `Holding since ${date((r.s.held.at))}.` : r.s.order ? "Placing its order." : "Waiting for its buy rule."} ${n} finished ${n === 1 ? "trade" : "trades"} in ${ago(Date.now() - r.since)}.</span></div><div><b class="num">${rs(w)}</b><br><small>${pcs(w / 10000 - 1)}</small> <button class="btn small" data-stoprun="${r.id}">Stop</button></div></li>`; }).join("")}</ul><p class="quiet" style="margin-top:8px">Each has its own fake ₹10,000, apart from your own trades. It looks when a candle ends, and catches up when you open the app.</p></section>` : "";
    if ($("runs").innerHTML !== html && $("runs").dataset.h !== html) { $("runs").innerHTML = html; $("runs").dataset.h = html; }
  }
  function stopRun(id) {
    const r = S.runs.find((x) => x.id === id), gain = runWorth(r) - 10000;
    dialog(`<h2 id="dlg-title">Stop "${r.plan.name}"?</h2><p>${inWords(r.plan)}</p><p>In ${ago(Date.now() - r.since)} it made ${signed(gain)} from ₹10,000. Its record goes away when you stop it.</p>${r.s.trades.length && LIST[r.plan.coin] ? tradeRows(r.s.trades.slice(-10), r.plan.coin, r.plan.step) : ""}<button class="go" data-stopyes="${id}">Stop it</button><button class="go alt" data-act="close">Keep it running</button>`);
  }

  // ------------------------------------------------------------------ page: portfolio
  const total = () => E.worth(S, inr);
  let pdesk = null; // the line of your money over time
  const FAVS = ["BTC", "GOLD", "USDINR", "ETH"]; // names people know, first
  let away = null; // what the money was worth when this person last looked
  const noteAway = () => { if (S?.seen && Date.now() - S.seen.at > 30 * MIN) away = S.seen; };
  noteAway();
  function moneyPage() {
    const n = today(), played = S.rounds.some((r) => r.daily === n);
    return `<div class="home"><div><section id="sum"></section><section class="own"><h2>What you own</h2><div id="owned"></div></section></div>
      <div>${stepCard()}<section><h2>Buy something</h2><div class="mlist favs">${FAVS.map(marketRow).join("")}</div><button class="btn alt" data-act="pick">See all ${Object.keys(LIST).length} markets</button></section>
      <section class="own"><h2>Today's mystery chart</h2><p class="lead">${played ? "You've played it. A new one comes tomorrow." : "Trade 40 days of a real old chart in two minutes, without knowing which one it is."}</p><button class="btn alt" data-go="machine" style="margin-top:10px">${played ? "See your rounds" : "Play it"}</button></section></div></div>
      <div class="stack cols later"><section class="wide"><h2>Your money over time</h2><figure class="chart low" id="path" role="img" aria-label="Your fake money since you started"></figure></section>
      <section><h2>You against two people who did nothing</h2><p class="lead">They began on ${date(S.startedAt)} with the same ${rs(S.start, 0)}. If you can't beat them, trading isn't paying you for your time.</p><div class="race" id="race"></div></section>
      <section id="numbers"></section>
      <section><h2>Finished trades</h2><div id="closed"></div></section>
      <section><h2>Start again</h2><p class="lead">Clears your trades and gives you new fake money. Your name, friends, drawings, saved strategies and this week's league result stay.</p><button class="btn alt" data-act="reset" style="margin-top:12px">Start again</button></section></div>`;
  }
  function numbers() {
    const x = E.stats(S.closed);
    if (!x) return `<h2>Your numbers</h2><p class="empty">They start with your first finished trade.</p>`;
    const tile = (a, v) => `<div><dt>${a}</dt><dd>${v}</dd></div>`;
    return `<h2>Your numbers</h2><dl class="tiles">${tile("Winning trades", `${x.won} of ${x.n}`)}${x.won ? tile("Average win", rs(x.win)) : ""}${x.won < x.n ? tile("Average loss", rs(x.loss)) : ""}${x.factor === null ? "" : tile(word("factor", "Won for each ₹1 lost"), "₹" + x.factor.toFixed(2))}${tile("Paid in fees", rs(x.costs))}${tile(word("worst fall", "Biggest fall"), rs(x.fall))}</dl>${x.n < 30 ? `<p class="quiet" style="margin-top:8px">After 30 trades these start to mean something.</p>` : ""}<button class="btn small" data-act="csv" style="margin-top:12px">Save my trades as a file</button>`;
  }
  /** All finished trades as a table for Excel or Sheets. */
  async function csv() {
    const day = (t) => new Date(t - new Date(t).getTimezoneOffset() * MIN).toISOString().slice(0, 16).replace("T", " "), r = (x) => x.toFixed(2);
    const text = ["Opened,Closed,Market,Direction,Put in (Rs),Price in (Rs),Price out (Rs),Fees (Rs),Tax (Rs),Result (Rs),Ended by,Reason", ...S.closed.map((t) => [day(t.buyAt), day(t.sellAt), name(t.coin), t.side || "buy", r(t.paid), t.buyPrice, t.sellPrice, r(t.buyFee + t.sellFee), r(t.tax), r(t.keep), t.how, REASONS[t.reason] || ""].join(","))].join("\n");
    if (native.Share) return send(text); // phone apps can't save files, so hand it to another app
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + text], { type: "text/csv" })); a.download = "paper-rupee-trades.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
  }
  function refreshMoney() {
    const ready = known() && live.p.BTC > 0, w = ready ? total() : null, diff = w - S.start;
    const since = away && ready ? w - away.worth : 0;
    $("sum").innerHTML = ready ? `<p class="quiet">Your fake money, if you sold everything now</p><h1 class="huge num">${rs(w)}</h1><p class="lead">${Math.abs(diff) < 0.5 ? `That's what you started with.` : `${signed(diff)} (${pcs(diff / S.start)}) since you started, after fees and tax.`}</p>${away ? `<p class="since"><b>${Math.abs(since) < 0.5 ? "Nothing changed" : `You're ${since > 0 ? "up" : "down"} ${rs(Math.abs(since))}`}</b> since you last looked, ${ago(Date.now() - away.at)} ago.</p>` : ""}
      <dl class="tiles"><div><dt>Cash</dt><dd>${rs(S.cash)}</dd></div><div><dt>In trades</dt><dd>${rs(w - S.cash)}</dd></div><div><dt>Put aside for ${word("tax")}</dt><dd>${rs(S.taxAside)}</dd></div></dl>` : `<p class="quiet">Your fake money</p><h1 class="huge">Getting prices…</h1>`;
    refreshOwned();
    { const h = numbers(); if ($("numbers").dataset.h !== h) { $("numbers").innerHTML = h; $("numbers").dataset.h = h; } }
    if (ready) {
      if (!pdesk) { // your money since the start, with a line at what you started with
        const zone = new Date().getTimezoneOffset() * -60, at = (t) => Math.floor(t / 1000) + zone, pts = new Map([[at(S.startedAt), S.start], ...S.hist.map(([t, v]) => [at(t), v]), [at(Date.now()), w]]);
        pdesk = board($("path"), { fy: (y) => rs(y, 0), minMove: 0.01, line: true, clock: true });
        pdesk.main.setData([...pts].sort((x, y) => x[0] - y[0]).map(([time, value]) => ({ time, value }))); pdesk.mark([[S.start, "Start", C.gold]]); pdesk.ch.timeScale().fitContent();
      }
      const t = E.twins(S, inr("BTC"), Date.now());
      const rows = [["You", w, "you"], ["Bought Bitcoin on day one and never looked", t.btc, ""], [`Put it in a ${word("fd", "fixed deposit")}`, t.fd, ""]].sort((a, b) => b[1] - a[1]), max = rows[0][1];
      $("race").innerHTML = rows.map(([n, v, c]) => `<div class="${c}"><div class="between"><span>${n}</span><b class="num">${rs(v)}</b></div><div class="bar" style="width:${(v / max) * 100}%"></div></div>`).join("");
    }
    $("closed").innerHTML = S.closed.length ? `<ul class="list">${[...S.closed].reverse().slice(0, 50).map((t) => `<li><div><b>${what(t)}</b>, held ${ago(t.sellAt - t.buyAt)}<br><span class="quiet">${date(t.sellAt)}. ${{ you: "You sold it", safety: "Safety sell", goal: "Goal sell" }[t.how]}. Fees ${rs(t.buyFee + t.sellFee)}${t.tax ? `, tax ${rs(t.tax)}` : ""}</span></div><div><b>${signed(t.keep)}</b></div></li>`).join("")}</ul>${S.closed.length > 50 ? `<p class="quiet">Showing the latest 50 of ${S.closed.length}.</p>` : ""}` : `<p class="empty">No finished trades yet. Sell something you own and its full bill lands here.</p>`;
  }

  // ------------------------------------------------------------------ page: league
  // Friends' scores travel inside a link, because there is no server. shortcut: a friend could cheat by editing the link; needs a server to stop it
  const clean = (t) => String(t).replace(/[^\p{L}\p{M}\p{N} ._-]/gu, "").trim().slice(0, 16); // names go into the page, so only plain letters
  const weekNo = (t) => E.weekStart(t) / MIN;
  function leaguePage() {
    const b = E.badges(S, today()), got = b.filter((x) => x.got).length, run = E.streak(S.rounds, today()), played = S.rounds.some((r) => r.daily === today());
    return `<div class="stack"><section><h1>This week's league</h1><p class="lead">Highest % by Sunday night wins. The computer players use real prices and pay the same fees as you.</p><div id="board"><p class="empty">Working out the scores…</p></div>
        <div class="controls"><button class="go" data-act="challenge">Challenge a friend</button><button class="go alt" data-act="addfriend">Add a friend's score</button></div>
      </section>
      <section class="split"><div><h2>Daily chart streak</h2><p class="huge num">${run} ${run === 1 ? "day" : "days"}</p><div class="dots" aria-hidden="true">${[6, 5, 4, 3, 2, 1, 0].map((i) => `<i class="${S.rounds.some((r) => r.daily === today() - i) ? "on" : ""}"></i>`).join("")}</div>
        <p class="lead">${played ? "Today's chart is done. Come back tomorrow for the next one." : run ? "Play today's chart to keep it going." : "Play today's chart to start one."}</p>${played ? "" : `<button class="btn" data-go="machine" style="margin-top:10px">Play today's chart</button>`}</div>
      <div><h2>Badges</h2><p class="lead">${got} of ${b.length}. They're for good habits, never for trading more.</p><ul class="badges">${b.map((x) => `<li class="${x.got ? "got" : ""}"><b>${x.name}</b><span>${x.text}</span><div class="progress"><i style="width:${(x.have / x.need) * 100}%"></i></div><small>${x.got ? "Done" : `${x.have} of ${x.need}`}</small></li>`).join("")}</ul></div></section>
      ${S.weeks.length ? `<section><h2>Past weeks</h2><ul class="list">${[...S.weeks].reverse().slice(0, 12).map((w) => `<li><div><b>Week of ${date(E.weekStart(w.at) + DAY / 2)}</b><br><span class="quiet">Bitcoin: ${pc(w.btc)}</span></div><div><b>${pcs(w.pct)}</b></div></li>`).join("")}</ul></section>` : ""}</div>`;
  }
  let rivals = null;
  async function loadRivals() {
    const at = S.week.at, from = Math.floor(at / HOUR) * HOUR - DAY;
    if (rivals && rivals.week === at && Date.now() - rivals.at < 20e3) return rivals.list;
    const got = (await Promise.all([...Object.keys(COINS), "EURUSD"].map(async (k) => [k, await M.hours(k, from)]))).filter(([, c]) => c.length > 24); // without a coin the source no longer has
    if (!got.length) throw new Error("short");
    const names = got.map(([k]) => k), all = got.map(([, c]) => c), n = Math.min(...all.map((c) => c.length));
    rivals = { week: at, at: Date.now(), list: E.rivals(Object.fromEntries(names.map((k, i) => { const c = all[i].slice(-n), px = S.week.px?.[k]; return [k, px ? [...c.slice(0, 24), px, ...c.slice(24)] : c]; })), 24, weekNo(at)) }; // they start at the price of the moment you joined
    return rivals.list;
  }
  async function refreshLeague() {
    if (!S.week) return;
    let list, el = $("board");
    try { list = await loadRivals(); } catch { if (el === $("board")) el.innerHTML = `<p class="empty">The scores didn't load. Check your internet; this page tries again by itself.</p>`; return; }
    if (!$("board")) return;
    const now = weekNo(Date.now()), friends = Object.values(S.friends).filter((f) => f.week === now);
    const rows = [...list.map(([n, text, p]) => ({ n, text, p, tag: "Computer" })), ...friends.map((f) => ({ n: f.name, text: `Sent ${ago(Date.now() - f.at)} ago`, p: f.pct, tag: "Friend" })), { n: S.name || "You", text: S.name ? "You" : "", p: S.week.pct, you: true }].sort((a, b) => b.p - a.p);
    const mine = rows.findIndex((r) => r.you) + 1, left = E.weekStart(Date.now()) + 7 * DAY - Date.now();
    ui.rank = [mine, rows.length];
    $("board").innerHTML = `<p class="place"><b>You're number ${mine} of ${rows.length}</b><span>${ago(left)} left</span></p><ol class="board">${rows.map((r, i) => `<li class="${r.you ? "you" : ""}"><span class="rank num">${i + 1}</span><div><b>${r.n}</b>${r.tag ? ` <span class="kind">${r.tag}</span>` : ""}<br><span class="quiet">${r.text}</span></div><b>${pcs(r.p)}</b></li>`).join("")}</ol><p class="quiet" style="margin-top:8px">Everyone's score counts from ${new Date(S.week.at).toLocaleString("en-IN", { weekday: "long", hour: "numeric", minute: "2-digit" })}, when you joined this week.</p>`;
  }
  async function send(text) {
    try {
      if (native.Share) await native.Share.share({ text });
      else if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); toast("Copied. Paste it to a friend."); }
    } catch { /* they closed the share sheet */ }
  }
  function challenge() {
    if (!S.name) return dialog(`<h2 id="dlg-title">What should friends call you?</h2><p>A nickname is best. It's saved on this phone and goes only into links you send yourself.</p><input class="text" id="nick" maxlength="16" autocomplete="off" aria-label="Your name"><p class="error" id="ferr" role="alert"></p><button class="go" data-act="savename">Save and share</button><button class="go alt" data-act="close">Cancel</button>`);
    if (!S.week) return toast("Still getting prices. Try again in a moment.");
    const link = `${LINK}#f=${encodeURIComponent([S.me, S.name, Math.round(S.week.pct * 1e4), weekNo(Date.now())].join("~"))}`;
    send(`I'm at ${pc(S.week.pct)} in this week's Paper Rupee league, with fake money and real prices. Can you beat me?\n${link}`);
  }
  function saveName() {
    const n = clean($("nick").value);
    if (!n) { $("ferr").textContent = "Type a name with letters or numbers."; return; }
    S.name = n; save(); close(); render(); challenge();
  }
  function addfriend() { dialog(`<h2 id="dlg-title">Add a friend's score</h2><p>Ask your friend to tap "Challenge a friend", then paste their message here.</p><input class="text" id="flink" autocomplete="off" aria-label="Your friend's message"><p class="error" id="ferr" role="alert"></p><button class="go" data-act="savefriend">Add</button><button class="go alt" data-act="close">Cancel</button>`); }
  /** Reads a friend's link. Everything in it was written by someone else, so each part is checked. */
  function readFriend(text) {
    const m = /#f=([^\s]+)/.exec(text);
    if (!m) return false;
    let parts;
    try { parts = decodeURIComponent(m[1]).split("~"); } catch { return false; }
    const [id, who, p, week] = parts, n = clean(who || ""), pct = +p / 1e4;
    if (!/^[a-z0-9]{4,12}$/.test(id) || !n || !(Math.abs(pct) <= 100) || !Number.isInteger(+week)) return false;
    if (id === S.me) { toast("That's your own link. Send it to a friend."); return true; }
    S.friends = Object.fromEntries([...Object.entries(S.friends).filter(([k]) => k !== id).slice(-29), [id, { name: n, pct, week: +week, at: Date.now() }]]);
    save(); go("league");
    toast(+week === weekNo(Date.now()) ? `${n} is on your board` : `${n}'s score is from another week. Ask for a new one.`);
    return true;
  }
  function readLink() {
    if (!location.hash.startsWith("#f=")) return;
    const h = location.hash;
    history.replaceState(null, "", location.pathname);
    readFriend(h);
  }

  // ------------------------------------------------------------------ page: replay
  const { SHOWN, PLAY } = E;
  const today = () => { const d = new Date(); return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 11, 29)) / DAY) || 1; }; // day 1 is 30 Dec 2026 (it began while it was still the 29th in the west)
  let G = null, gdesk = null;
  function machinePage() {
    if (G) return `<div id="game"></div>`;
    const n = today(), mine = S.rounds.find((x) => x.daily === n);
    const r = S.rounds, won = r.filter((x) => x.keep > x.hold).length;
    return `<div class="stack"><section><h1>Trade the past without knowing when it is</h1><p class="lead">You get a real crypto chart from some time since 2017, with the coin and the dates hidden. Play 40 days, one tap at a time, with ${rs(10000, 0)} of separate fake money. At the end you find out what it was.</p>
      ${mine ? `<p class="lead"><b>You played today's chart: ${signed(mine.keep)}.</b> A new one comes tomorrow.</p><button class="btn alt" data-act="share" style="margin-top:12px">Share my result</button>` : `<button class="go" data-act="daily" style="max-width:340px">Play today's chart</button><p class="quiet" style="margin-top:6px">Everyone gets the same one today, so you can compare with friends.</p>`}
      <button class="go${mine ? "" : " alt"}" data-act="round" style="max-width:340px">Play a random chart</button></section>
      ${r.length ? `<section><h2>Your rounds</h2><p class="lead">You did better than simply holding the coin in ${won} of ${r.length}.</p><ul class="list">${[...r].reverse().slice(0, 10).map((x) => `<li><div><b>${name(x.coin)}</b>, ${date(x.from)}<br><span class="quiet">Holding: ${rs(x.hold)}</span></div><div><b>${signed(x.keep)}</b></div></li>`).join("")}</ul></section>` : ""}</div>`;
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
      const k = await M.candles(coin, "1d", SHOWN + PLAY, start);
      if (k.length < SHOWN + PLAY) throw new Error("short");
      if (G && !G.result) return; // another round started while this one loaded
      const base = k[SHOWN - 1].c;
      G = { coin, story, daily: dailyNo, k, day: 0, base, p: k.map((c) => (c.c / base) * 100), s: E.newState(10000, 0) };
      if (ui.view === "machine") render();
    } catch { btn.disabled = false; btn.textContent = label; toast("The old prices didn't load. Check your internet and try again."); }
  }
  const gPrice = () => G.p[SHOWN - 1 + G.day];
  function drawGame() {
    const el = $("game"); if (!el) return;
    const over = G.day >= PLAY, s = G.s, own = s.lots[0], w = E.worth(s, gPrice);
    if (!$("gchart")) el.innerHTML = `<div class="two"><div><h1 id="gtitle"></h1><div class="progress"><i id="gbar"></i></div><figure class="chart" id="gchart"></figure></div><div id="gside"></div></div>`;
    $("gbar").style.width = (G.day / PLAY) * 100 + "%";
    $("gtitle").textContent = over ? `It was ${name(G.coin)}` : G.day ? `Day ${G.day} of ${PLAY}` : "What happens next?";
    const el2 = $("gchart"), at = (i) => i * 864e2, label = (t) => { const i = Math.round(t / 864e2); return over ? date(G.k[Math.min(i, G.k.length - 1)].t) : i < SHOWN - 1 ? `${plural(SHOWN - 1 - i, "day")} before` : i === SHOWN - 1 ? "Start" : `Day ${i - SHOWN + 1}`; };
    if (gdesk?.el !== el2 || gdesk.over !== over) { gdesk?.ch.remove(); gdesk = { ...board(el2, { fy: (y) => "₹" + y.toFixed(0), minMove: 1, label }), over }; }
    const f = 100 / G.base;
    gdesk.main.setData([...G.k.slice(0, SHOWN + G.day).map((c, i) => ({ time: at(i), open: c.o * f, high: c.h * f, low: c.l * f, close: c.c * f })), ...Array.from({ length: PLAY - G.day }, (_, i) => ({ time: at(SHOWN + G.day + i) }))]);
    gdesk.mark(own ? [[own.buyPrice, "You bought", "#ffb81c"]] : []);
    gdesk.ch.timeScale().setVisibleLogicalRange({ from: 0, to: SHOWN + PLAY - 1 });
    el2.setAttribute("aria-label", `Mystery coin, now at ${gPrice().toFixed(0)} rupees. It was 100 when you started.`);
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
  function share() {
    const r = [...S.rounds].reverse().find((x) => x.daily), /* the latest daily one, also after midnight */ p = (x) => (x < 0 ? "−" : "+") + Math.abs(x / 100).toFixed(1) + "%";
    const text = `Paper Rupee, daily chart ${r.daily}\nMe: ${p(r.keep)}\nJust holding: ${p(r.hold)}\nCan you do better?${LINK ? "\n" + LINK : ""}`;
    send(text);
  }

  // ------------------------------------------------------------------ page: coach
  function coachPage() {
    const { notes, reasons } = E.coach(S);
    const left = STEPS.some(([k]) => !S.done[k]), h = left ? "h2" : "h1";
    const steps = `<section class="wide"><${left ? "h1" : "h2"}>Your first six steps</${left ? "h1" : "h2"}><ol class="steps">${STEPS.map(([k, t, more, view]) => `<li class="${S.done[k] ? "done" : ""}">${S.done[k] ? `${t} <span class="quiet">(done)</span>` : `<button data-go="${view}" ${view === "coach" ? 'data-at="wipe"' : ""}><b>${t}</b><span class="quiet">${more}</span></button>`}</li>`).join("")}</ol></section>`;
    return `<div class="stack cols">${left ? steps : ""}<section><${h}>What your trades say about you</${h}>${notes.length ? `<div style="margin-top:14px">${notes.map((n) => `<div class="note"><h3 data-mark="${n.good ? "✓" : "!"}">${n.title}</h3><p>${n.text}</p></div>`).join("")}</div>` : `<p class="lead">Nothing to say yet. After about three trades I'll point out habits that cost beginners money, using only what you did.</p>`}</section>
      ${reasons.length ? `<section><h2>Which reason for buying works for you?</h2><ul class="list">${reasons.map((r) => `<li><div><b>${REASONS[r.reason]}</b><br><span class="quiet">${r.n} finished ${r.n === 1 ? "trade" : "trades"}</span></div><div><b>${signed(r.keep)}</b></div></li>`).join("")}</ul></section>` : ""}
      <section><h2>Were you good, or lucky?</h2><p class="lead">1,000 pretend traders buy the same things as you, with the same money, for the same time, but at random moments.</p><div id="luck">${S.closed.some((t) => LIST[t.coin]) ? `<button class="btn" data-act="luck" style="margin-top:12px">Compare me with them</button>` : `<p class="empty"><b>Finish a trade first.</b></p>`}</div></section>
      <section><h2>What borrowed money does</h2><p class="lead">Many apps let you trade with 10x or 50x ${word("leverage", "borrowed money")}. Pick one and see how often betting on a rise would have lost everything, using the past year's real prices. Most days here have one price, so the real numbers are this high or higher.</p>
        <div class="picks">${["BTC", "ETH", "DOGE", "EURUSD", "GBPUSD"].map((k) => `<button data-set="lcoin" data-v="${k}" ${pressed(ui.lcoin === k)}>${name(k)}</button>`).join("")}</div>
        <div class="picks">${[2, 5, 10, 20, 50].map((x) => `<button data-set="times" data-v="${x}" ${pressed(ui.times == x)}>${x}x</button>`).join("")}</div><p class="bigfact" id="wipe" role="status">${wipeText}</p></section>
      ${left ? "" : steps}
      <section><h2>One-minute lessons</h2><ul class="lessons">${Object.entries(LESSONS).map(([k, [t]]) => `<li><button data-word="${k}">${t}</button></li>`).join("")}</ul></section>
      <section><h2>Words, in plain language</h2><div class="words">${Object.entries(WORDS).map(([k, [t]]) => `<button data-word="${k}">${t}</button>`).join("")}</div></section>
      <section class="quiet wide"><p class="lead">Prices: <a href="https://docs.coinmetrics.io/packages/coin-metrics-community-data" target="_blank" rel="noopener" style="color:inherit">Coin Metrics Community Data</a>, licensed under <a href="https://creativecommons.org/licenses/by-nc/4.0/" target="_blank" rel="noopener" style="color:inherit">CC BY-NC 4.0</a>, turned into candles and rupees by this app and given without any warranty. Old crypto days use that day's own dollar rate. These are world prices, and Indian exchanges often differ by a few percent. Older forex days, the dollar in rupees and all rupee amounts are worked out from the reference rates of the European Central Bank, through Frankfurter${live.rateOld ? " (today's rate didn't load, so rupee amounts are approximate)" : ""}. The charts are drawn with <a href="https://www.tradingview.com/" target="_blank" rel="noopener" style="color:inherit">TradingView</a> Lightweight Charts, copyright TradingView, Inc. Fees are a typical guess and real ones differ. The tax is the 2026-27 rule in simple form. This is practice, not advice. Nobody named here has checked or approved this app. <a href="privacy.html" style="color:inherit">Privacy</a>, <a href="terms.html" style="color:inherit">rules and complaints</a></p></section></div>`;
  }
  let wipeText = "Tap a number above.";
  async function showWipe() {
    const { lcoin, times } = ui;
    wipeText = "Checking a year of prices…"; if ($("wipe")) $("wipe").textContent = wipeText;
    try {
      const share = E.wipeout(await M.candles(lcoin, "1d", 365), +times);
      if (ui.lcoin !== lcoin || ui.times !== times) return;
      const n = Math.floor(share * 100);
      wipeText = `At ${times}x on ${name(lcoin)}, ${share === 0 ? "no starting day of this past year would have lost you everything within a month, by the daily prices. A fast drop within a day could still have done it." : `you'd have lost everything within a month ${n >= 95 ? "from nearly every starting day" : n < 1 ? "from a few starting days" : `from at least ${n} in 100 starting days`} of this past year.`}`;
      done("borrowed");
    } catch { wipeText = "The prices didn't load. Check your internet and tap again."; }
    if ($("wipe")) $("wipe").textContent = wipeText;
  }
  async function showLuck() {
    const el = $("luck"), trades = S.closed.filter((t) => LIST[t.coin]).slice(-50);
    el.innerHTML = `<p class="lead">Asking 1,000 pretend traders…</p>`;
    try {
      const kind = (t) => { const h = t.sellAt - t.buyAt; return M.steps(t.coin).length === 1 ? ["1d", DAY] : h < 3 * HOUR ? ["5m", 5 * MIN] : h < DAY ? ["1h", HOUR] : ["1d", DAY]; }, sets = {};
      for (const t of trades) { const key = t.coin + kind(t)[0]; sets[key] = sets[key] || (await M.candles(t.coin, kind(t)[0], 1000)).map((c) => c.c * unit(t.coin)); }
      const r = E.luck(trades, (t) => sets[t.coin + kind(t)[0]], (t) => Math.round((t.sellAt - t.buyAt) / kind(t)[1])), beat = Math.round(r.beat * 1000);
      if ($("luck") !== el) return;
      el.innerHTML = `<p class="bigfact">You beat ${beat.toLocaleString("en-IN")} of 1,000 random traders.</p><p class="lead">You made ${signed(r.mine)}. The typical one made ${signed(r.typical)}. ${trades.length < 20 ? `With only ${trades.length} finished ${trades.length === 1 ? "trade" : "trades"} this proves nothing. Look again after 20.` : beat >= 950 ? "That's hard to do by luck alone. Keep going and see if it lasts." : beat >= 500 ? "That's better than average, but luck can easily do that." : "Picking random moments would usually have done better."}</p>`;
    } catch { if ($("luck") === el) el.innerHTML = `<p class="lead">The old prices didn't load.</p><button class="btn" data-act="luck" style="margin-top:12px">Try again</button>`; }
  }

  // ------------------------------------------------------------------ dialogs
  function dialog(html, onClose) { const d = $("dlg"); d.innerHTML = html; d.onclose = onClose || null; if (!d.open) d.showModal(); $("dlg-title").tabIndex = -1; $("dlg-title").focus(); d.scrollTop = 0; } // so no button looks already chosen
  const close = () => $("dlg").open && $("dlg").close();
  function welcome() {
    dialog(`<h1 id="dlg-title">Practise first. Lose nothing.</h1><p>Paper Rupee gives you fake rupees and real prices for crypto, gold and forex. You can't lose real money here, and you can't win any either.</p><p>It also shows the parts beginners miss: the fees, the tax, and whether you were good or just lucky.</p><p><b>How much fake money do you want?</b> Pick what you'd really have.</p>
      <div class="picks">${[5000, 10000, 100000].map((x) => `<button data-start="${x}">${rs(x, 0)}</button>`).join("")}</div><p class="quiet" style="margin-top:14px">For people aged 18 or over. By picking an amount you say you are, and that you accept the <a href="terms.html" style="color:inherit">rules</a>.</p>${A.on() ? `<p><button class="word" data-act="signin">I already have an account</button></p>` : ""}`, () => { if (!S) welcome(); });
  }
  function begin(money) {
    const { me, name: who, friends, marks, plan, plans, pro, inds, week, weeks } = S || extras();
    S = { ...extras(), ...E.newState(money, Date.now()), me, name: who, friends, marks, plan, plans, pro: !!pro, inds, weeks, week: week && { ...week, base: week.pct, gain: 0, worth: money } }; // a new start doesn't wipe a bad week in the league
    away = null;
    if (fresh("BTC")) { S.startUsd = live.p.BTC; S.startRate = live.rate; }
    G = null; checkedAt = {}; save(); go("money"); close(); readLink();
  }
  /** lot: what was bought. sale: {price, fee, tax, get}. Every rupee between the two has its own line. */
  function billRows(lot, sale) {
    const b = E.bill(lot, sale), row = (t, v) => `<div><dt>${t}</dt><dd>${v}</dd></div>`, minus = (x) => (x >= 0.005 ? "−" + rs(x, 2) : "₹0");
    return `<dl class="rows">${row("You put in", rs(b.paid, 2))}${row(Math.abs(b.move) < 0.005 ? "Price didn't move" : `Price went ${(b.move < 0) !== !!lot.side ? "down" : "up"}`, (b.move >= 0.005 ? "+" : "") + rs(b.move, 2))}${b.fees ? row(`${word("fee", "Fees")}, buying and selling`, minus(b.fees)) : ""}${row(`${word("spread", "Spread")}, both ways`, minus(b.spread))}${row(`${word("tax", "Tax")} on the profit`, LIST[lot.coin]?.m === "forex" ? "Not counted" : minus(b.tax))}${row("<b>You get</b>", rs(sale.get, 2))}</dl>`;
  }
  function sellDialog(id, part = 1) {
    const l = S.lots.find((x) => x.id === id);
    if (!l) return close();
    if (!fresh(l.coin)) return toast(noPrice(l.coin) + ". Try again later");
    const cut = { ...l, qty: l.qty * part, cost: l.cost * part, paid: l.paid * part }, q = E.quoteSell(cut, inr(l.coin), S.shareGain), verb = l.side ? "Close" : "Sell";
    const why = LIST[l.coin].m === "forex" ? (q.keep > 0 ? "In real life this profit is added to your income and taxed with it." : "There's no profit, so there's nothing to tax.")
      : l.side ? "In real life the tax on a short depends on how it's done. Here it's the same as for buying." : q.tax ? `In real life ${rs(q.tds)} of the tax would be held back at once as ${word("tds", "TDS")}.` : `No tax, because there's no profit. In real life ${rs(q.tds)} can still be held back as ${word("tds", "TDS")}, and it counts towards your tax bill.`;
    dialog(`<h2 id="dlg-title">${verb} ${what(l)}</h2><div class="picks"><button data-part="1" data-id="${id}" ${pressed(part === 1)}>All of it</button><button data-part="0.5" data-id="${id}" ${pressed(part !== 1)}>Half</button></div>${billRows(cut, q)}
      <div class="truth"><b>You put in ${rs(cut.paid)}, so you ${q.keep >= 0 ? "gain" : "lose"} ${rs(Math.abs(q.keep))}.</b>${why}</div>
      <button class="go" data-confirm="${id}" data-size="${part}">${verb} for ${rs(q.get, 2)}</button><button class="go alt" data-act="close">Keep it</button>`);
  }
  function soldDialog(t, n = 1) {
    const why = { you: t.side ? "You closed your " : "You sold ", safety: "Safety sell: ", goal: "Goal sell: " }[t.how] + what(t), up = (t.how === "safety") === !!t.side;
    dialog(`<h2 id="dlg-title">${why}</h2>${t.how !== "you" ? `<p>The price ${up ? "rose" : "fell"} to the level ${t.stopUsd || t.how === "goal" ? "you set" : "where a short has lost its money"}, so it ${t.side ? "closed" : "sold"} by itself on ${moment(t.sellAt)}.${n > 1 ? ` ${n - 1} more also ended; see Home.` : ""}</p>` : ""}${billRows(t, { price: t.sellPrice, fee: t.sellFee, tax: t.tax, get: t.get })}
      <div class="truth"><b>${t.keep >= 0 ? `You made ${rs(t.keep)}.` : `You lost ${rs(-t.keep)}.`}</b>${t.keep < 0 ? "It was fake money. Take a moment before the next one." : t.m === "forex" ? "Tax isn't taken off, because it depends on your income." : "That's yours to keep, after everything."}</div><button class="go" data-act="close">Done</button>`);
  }
  /** Change the safety and goal sell of something you own. */
  function editBox(id) {
    const l = S.lots.find((x) => x.id === id);
    if (!l || !live.p[l.coin]) return toast("Waiting for a new price");
    const f = shown(l.coin), box = (k, t, v) => `<label class="field" for="${k}">${t}</label><input class="text" id="${k}" inputmode="decimal" autocomplete="off" placeholder="none" value="${v ? +(v * f).toPrecision(7) : ""}">`;
    dialog(`<h2 id="dlg-title">Your way out of ${what(l)}</h2><p>The price is ${show(l.coin, live.p[l.coin] * f)} now. Leave a box empty to switch it off.</p>
      ${box("estop", `Safety sell, if it ${l.side ? "rises" : "falls"} to`, l.stopUsd)}${box("egoal", `Goal sell, if it ${l.side ? "falls" : "rises"} to`, l.targetUsd)}
      <label class="check"><input type="checkbox" id="etrail" ${l.trail ? "checked" : ""}> Let the safety sell follow the price</label>
      <p class="error" id="ferr" role="alert"></p><button class="go" data-saveedit="${id}">Save</button><button class="go alt" data-act="close">Cancel</button>`);
  }
  function saveEdit(id) {
    const l = S.lots.find((x) => x.id === id); if (!l) return close();
    const f = shown(l.coin), now = live.p[l.coin], stop = typed($("estop").value, 6) / f, goal = typed($("egoal").value, 6) / f, low = l.side ? goal : stop, high = l.side ? stop : goal, say = (t) => { $("ferr").textContent = t; };
    if (Number.isNaN(stop) || Number.isNaN(goal)) return say("Type plain numbers, like 45000 or 1.0550.");
    if (low >= now || (high && high <= now)) return say(`${low >= now ? (l.side ? "The goal" : "The safety sell") : l.side ? "The safety sell" : "The goal"} must be ${low >= now ? "below" : "above"} the price now.`);
    if (l.side && stop > l.buyUsd * E.SHORT_END) return say(`A short closes by itself at ${show(l.coin, l.buyUsd * E.SHORT_END * f)}. Type less than that.`);
    if ($("etrail").checked && !stop) return say("Type a safety sell for it to follow the price.");
    const same = $("estop").value === $("estop").defaultValue; // left alone: keeps its exact price and distance
    if (!same) l.stopUsd = stop || null;
    l.targetUsd = goal || null; l.trail = !$("etrail").checked ? undefined : same && l.trail ? l.trail : Math.abs(1 - stop / now) * 100;
    l.checkedTo = Date.now(); S.edits++; // the new levels count from now, not for older prices
    save(); close(); render(); toast("Saved");
  }

  // ------------------------------------------------------------------ doing things
  function doBuy(sure) {
    const now = Date.now(), lossy = [...S.closed].reverse().find((t) => t.keep < -0.01 * S.start && now - t.sellAt < 10 * MIN); // a real loss, not just the fees
    if (lossy && !sure) return dialog(`<h2 id="dlg-title">You lost ${rs(-lossy.keep)} ${ago(now - lossy.sellAt)} ago</h2><p>Buying again straight away to win it back is called revenge trading. It's an easy way to turn a small loss into a big one.</p><p>A ten-minute break costs nothing. The market will still be there.</p><button class="go" data-act="close">Take a break</button><button class="go alt" data-act="buysure">Buy anyway</button>`);
    close();
    const { sym, side, later, at, now: usd } = wish(), o = { coin: sym, m: LIST[sym].m, side, amount: ui.amount, usd, rate: unit(sym), stopPct: +ui.stop, targetPct: +ui.target, trail: !!(S.pro && ui.trail && +ui.stop), reason: ui.reason, now };
    if (!later && !fresh(sym)) return refresh();
    try {
      if (later) { const w = E.place(S, { ...o, at }); toast(`Order placed. It fills if ${name(sym)} ${w.above ? "rises" : "falls"} to ${show(sym, at * shown(sym))}`); }
      else {
        const lot = E.buy(S, o); done("buy"); if (+ui.stop) done("safety");
        toast(`${side ? "Shorted" : "Bought"} ${rs(lot.paid, 0)} of ${name(sym)}${+ui.stop ? `. It ${side ? "closes" : "sells"} by itself if it ${side ? "rises" : "falls"} ${ui.stop}%` : ""}`);
      }
    } catch (e) { $("error").textContent = e.message; return; }
    checkedAt[sym] = now; save();
    ui.amount = Math.min(500, Math.floor(S.cash)); ui.at = "";
    render();
    keepScore();
  }
  const ACTS = {
    pro: () => { S.pro = !S.pro; if (!S.pro) ui.side = ui.when = ""; save(); render(); if (S.pro) toast("Pro tools are on: drawing, indicators, shorts and orders at your price"); }, csv,
    toslip: () => { document.querySelector(".bill").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });},
    undo: () => { const b = before[ui.coin]; if (!b?.length) return toast("Nothing to undo"); S.marks[ui.coin] = b.pop(); save(); desk?.pen?.reload(); }, droppen: () => desk?.pen?.drop(),
    clearpens: () => { if (!(S.marks[ui.coin] || []).length) return toast("There are no drawings here"); setMarks(ui.coin, []); desk?.pen?.reload(); toast("Drawings removed. Tap undo to bring them back."); },
    tolab: () => { const p = draft(); p.coin = ui.coin; p.step = testSteps(ui.coin).includes(ui.step) ? ui.step : "1d"; save(); go("lab"); },
    testplan: testPlan, everywhere, runplan: runPlan, saveplan: () => dialog(`<h2 id="dlg-title">Name your strategy</h2><input class="text" id="pname" maxlength="16" autocomplete="off" aria-label="Its name" value="${draft().name}"><p class="error" id="ferr" role="alert"></p><button class="go" data-act="saveplanok">Save</button>`), saveplanok: savePlan, dropplan: dropPlan,
    buy: () => doBuy(false), buysure: () => doBuy(true), close, redraw: drawChart, pick: () => dialog(`<h2 id="dlg-title">Pick a market</h2><div class="mbox">${marketBox()}</div>`) || paintPrices(), challenge, addfriend, savename: () => saveName(), savefriend: () => { if (readFriend($("flink").value)) close(); else $("ferr").textContent = "That isn't a Paper Rupee link. Copy the whole message your friend sent."; }, luck: showLuck, round: (b) => newRound(b), daily: (b) => newRound(b, today()), share,
    gbuy: () => { E.buy(G.s, { coin: G.coin, amount: G.s.cash, usd: gPrice(), rate: 1, now: 0 }); drawGame(); }, gsell: () => { E.sell(G.s, G.s.lots[0].id, { usd: gPrice(), rate: 1, now: 0 }); drawGame(); },
    gnext: () => advance(1), gskip: () => advance(5), gend: () => { G = null; render(); }, again: (b) => newRound(b),
    reset: () => dialog(`<h2 id="dlg-title">Start again?</h2><p>This removes your ${plural(S.lots.length + S.closed.length, "trade")}${S.orders.length ? " and waiting orders" : ""}, your replays, badges and steps${S.runs.length ? ", and stops your running strategies" : ""}. It can't be undone.</p><p><b>New fake money:</b></p><div class="picks">${[5000, 10000, 100000].map((x) => `<button data-start="${x}">${rs(x, 0)}</button>`).join("")}</div><button class="go alt" data-act="close">Keep what I have</button>`),
  };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) { if (e.target === $("dlg") && S) close(); return; }
    const d = b.dataset;
    if (d.word) { const [t, x] = WORDS[d.word] || LESSONS[d.word], back = $("dlg").open ? $("dlg").innerHTML : ""; dialog(`<h2 id="dlg-title">${t}</h2><p>${x}</p><button class="go" id="gotit">Got it</button>`); $("gotit").onclick = (ev) => { ev.stopPropagation(); if (back) $("dlg").innerHTML = back; else close(); }; }
    else if (d.go) { go(d.go); if (d.at) $(d.at).scrollIntoView({ block: "center" }); }
    else if (d.form) formBox(d.form);
    else if (d.tool !== undefined) { if (desk?.pen) desk.pen.pick(d.tool || null); }
    else if (d.color) desk?.pen?.paint(d.color);
    else if (d.plan || d.add || d.drop) editPlan(d);
    else if (d.stoprun) stopRun(+d.stoprun); else if (d.stopyes) { S.runs = S.runs.filter((r) => r.id !== +d.stopyes); save(); close(); refreshRuns(); }
    else if (d.start) begin(+d.start);
    else if (d.act) ACTS[d.act](b);
    else if (d.coin) { if (LIST[d.coin].m === "forex" !== (LIST[ui.coin].m === "forex")) { ui.stop = LIST[d.coin].m === "forex" ? 2 : 10; ui.target = 0; } /* currencies move far less */ ui.coin = d.coin; ui.at = ""; if (!M.steps(d.coin).includes(ui.step)) ui.step = "1d"; close(); if (ui.view === "trade") render(); else go("trade"); }
    else if (d.filter) { ui.filter = d.filter; document.querySelectorAll(".mbox").forEach((x) => (x.innerHTML = marketBox())); paintPrices(); }
    else if (d.step) { ui.step = d.step; render(); }
    else if (d.kind) { ui.kind = d.kind; render(); }
    else if (d.ind) { S.inds = S.inds.includes(d.ind) ? S.inds.filter((k) => k !== d.ind) : [...S.inds, d.ind]; save(); render(); }
    else if (d.edit) editBox(+d.edit); else if (d.saveedit) saveEdit(+d.saveedit);
    else if (d.cancel) { S.orders = S.orders.filter((o) => o.id !== +d.cancel); S.edits++; save(); refresh(); if (desk?.data) markLots(); toast("Order cancelled"); }
    else if (d.amount) { ui.amount = +d.amount; $("amount").value = d.amount; refresh(); }
    else if (d.set) { ui[d.set] = d.v; b.parentNode.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b)); if ($("ticket")?.contains(b)) { if (d.set === "side" || d.set === "when") $("ticket").innerHTML = ticket(); else { const own = document.querySelector(`[data-pct="${d.set}"]`); if (own) own.value = +d.v || ""; } refresh(); } if (d.set === "times" || d.set === "lcoin") showWipe(); }
    else if (d.sell) sellDialog(+d.sell);
    else if (d.part) sellDialog(+d.id, +d.part);
    else if (d.confirm) {
      const lot = S.lots.find((l) => l.id === +d.confirm);
      if (!lot) return close();
      if (!fresh(lot.coin)) return toast(noPrice(lot.coin) + ". Try again later");
      const t = E.sell(S, lot.id, { usd: live.p[lot.coin], rate: unit(lot.coin), now: Date.now(), part: +d.size });
      save(); done("sell"); render(); soldDialog(t); keepScore();
    }
  });
  document.addEventListener("toggle", (e) => { if (e.target.id === "more") ui.more = e.target.open; }, true);
  document.addEventListener("change", (e) => { if (e.target.closest("#slip")) editPlan(e.target.dataset, e.target); });
  document.addEventListener("input", (e) => {
    if (e.target.id === "reason") ui.reason = e.target.value;
    const el = e.target, k = el.dataset.pct;
    if (el.id === "amount") ui.amount = typed(el.value); else if (el.id === "at") ui.at = el.value; else if (el.id === "trail") ui.trail = el.checked;
    else if (k) { // your own percent
      ui[k] = typed(el.value); // too big or unclear: the Buy button says so
      document.querySelectorAll(`[data-set="${k}"]`).forEach((b) => b.setAttribute("aria-pressed", +b.dataset.v === ui[k]));
    } else return;
    $("error").textContent = ""; refresh(); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && ["amount", "at"].includes(e.target.id)) return $("buy").click();
    if (ui.view !== "trade" || !desk?.pen || $("dlg").open || e.target.closest("input, select")) return;
    if (e.key === "Delete" || e.key === "Backspace") desk.pen.drop(); else if ((e.ctrlKey || e.metaKey) && e.key === "z") { e.preventDefault(); ACTS.undo(); }
  });

  // ------------------------------------------------------------------ account (optional; the requests are in account.js)
  const back = () => { if (!S) welcome(); }; // a box closed before there is any fake money
  let clash = null, syncing = null, syncAt = 0, syncError = "";
  const FORMS = { // title, text above the boxes, button, second button
    join: ["Save your progress", `Make a free account, and your practice is there on every phone and computer you sign in on. You can also go on without one.`, "Make my account", "in", "I already have an account"],
    in: ["Sign in", "Your saved progress opens on this device.", "Sign in", "join", "Make a new account"],
    forgot: ["New password", "Type your email. If it has an account, we send a link to choose a new password.", "Send the link", "in", "Back to sign in"],
    erase: ["Delete your account?", "This deletes your login and the saved copy of your progress. It can't be undone. What's on this device stays. Type your password to go on.", "Delete my account", "account", "Keep my account"],
  };
  function formBox(kind) {
    const [title, text, button, other, label] = FORMS[kind], fresh = kind === "join";
    dialog(`<h2 id="dlg-title">${title}</h2><p>${text}</p><form id="accform" data-kind="${kind}">
      ${kind === "erase" ? "" : `<label class="field" for="email">Email</label><input class="text" id="email" type="email" autocomplete="username" required maxlength="200">`}
      ${kind === "forgot" ? "" : `<label class="field" for="pw">Password${fresh ? ", at least 8 characters" : ""}</label><input class="text" id="pw" type="password" autocomplete="${fresh ? "new" : "current"}-password" required ${fresh ? 'minlength="8"' : ""} maxlength="200">`}
      ${fresh ? `<p class="quiet">For people aged 18 or over. By making an account you agree that we keep your email and your practice progress with Google Firebase until you delete them. <a href="privacy.html" style="color:inherit">Privacy</a>, <a href="terms.html" style="color:inherit">rules</a></p>` : ""}
      <p class="error" id="ferr" role="alert"></p><button class="go" type="submit">${button}</button></form>
      ${kind === "in" ? `<button class="go alt" data-form="forgot">I forgot my password</button>` : ""}<button class="go alt" ${other === "account" ? 'data-act="account"' : `data-form="${other}"`}>${label}</button>`, back);
  }
  function accountBox() {
    const m = A.who();
    if (!m) return formBox("join");
    if (clash) return clashBox();
    if (!m.refresh) return formBox("in");
    dialog(`<h2 id="dlg-title">Your account</h2><p id="accmail" style="overflow-wrap:anywhere"></p><p class="quiet" id="accsay" role="status"></p>
      <button class="go" data-act="signout">Sign out</button><button class="go alt" data-form="erase">Delete my account</button>`, back);
    $("accmail").textContent = m.email; // typed by the person, so never as HTML
    paintWho();
  }
  const sizeUp = (s) => `${rs(s.start, 0)} to start, ${s.lots.length + s.closed.length} ${s.lots.length + s.closed.length === 1 ? "trade" : "trades"}, begun ${date(s.startedAt)}`;
  function clashBox() {
    dialog(`<h2 id="dlg-title">Which progress do you want?</h2><p>This device and your account hold different progress. Pick one. <b>The other is deleted.</b></p>
      <button class="go" data-act="keepcloud">Use my account's</button><p class="quiet">${sizeUp(clash.state)}</p><button class="go alt" data-act="keephere">Use this device's</button><p class="quiet">${sizeUp(S)}</p>`, back);
  }
  function paintWho() {
    const m = A.who(), b = $("who"), ok = m?.refresh && !clash && !syncError;
    b.hidden = !A.on(); b.className = `who${ok ? " in" : m ? " bad" : ""}`;
    b.setAttribute("aria-label", !m ? "Save your progress or sign in" : ok ? "Your account" : "Your account: needs a look");
    if (m && $("accsay")) $("accsay").textContent = syncError || (S && A.changed(S) ? "Saving your latest changes…" : m.saved ? `Saved ${ago(Date.now() - m.saved)} ago.` : "Not saved yet.");
  }
  /** Puts the saved copy on this device. */
  function takeCopy(doc) { S = mend({ ...extras(), ...doc.state }); G = null; checkedAt = {}; clash = null; save(); A.took(doc); close(); render(); paintWho(); }
  async function syncNow() {
    if (!A.on() || !A.who()?.refresh || clash) return;
    return (syncing ||= syncOnce().finally(() => { syncing = null; paintWho(); }));
  }
  async function syncOnce() {
    syncAt = Date.now();
    const was = S, mark = S && A.print(S);
    try {
      const r = await A.sync(S);
      if (S !== was || (S && (r.take || r.clash) && A.print(S) !== mark)) syncAt = 0; // something changed while we waited: look again
      else if (r.take) takeCopy(r.take);
      else if (r.clash) { clash = r.clash; clashBox(); }
      syncError = "";
    } catch (e) { syncError = e.message; }
  }
  async function submitForm(form) {
    const kind = form.dataset.kind, b = form.querySelector("[type=submit]"), label = b.textContent, email = $("email")?.value.trim(), pw = $("pw")?.value;
    b.disabled = true; b.textContent = "One moment…"; $("ferr").textContent = "";
    try {
      if (kind === "forgot") { await A.forgot(email); dialog(`<h2 id="dlg-title">Look in your email</h2><p>If that email has an account, a link is on its way. Look in the spam folder too.</p><button class="go" data-form="in">Back to sign in</button>`, back); return; }
      if (kind === "erase") { await A.erase(pw); clash = null; close(); toast("Your account and its saved copy are deleted"); }
      else {
        await A.enter(kind === "join" ? "signUp" : "signInWithPassword", email, pw);
        clash = null; await syncNow();
        if (syncError) throw new Error(`You're signed in, but: ${syncError}`);
        if (clash) return;
        if (!S) welcome(); else { close(); toast(kind === "join" ? "Account made. Your progress is saved." : "You're signed in"); }
      }
      paintWho();
    } catch (e) { paintWho(); if (form.isConnected) { $("ferr").textContent = e.message; b.disabled = false; b.textContent = label; } }
  }
  document.addEventListener("submit", (e) => { e.preventDefault(); submitForm(e.target); });
  async function signOut(b) {
    b.disabled = true; b.textContent = "One moment…";
    await syncing; await syncNow();
    if (clash) return clashBox();
    if (S && (syncError || A.changed(S))) return accountBox(); // it says what's wrong; signing out now would lose the latest changes
    A.forget(); S = null; clash = null; localStorage.removeItem(KEY); paintWho(); $("view").innerHTML = ""; $("purse").textContent = "";
    welcome();
  }
  Object.assign(ACTS, {
    account: accountBox, signin: () => formBox("in"), signout: signOut, keepcloud: () => takeCopy(clash),
    keephere: async (b) => { b.disabled = true; try { await A.keepMine(S, clash); clash = null; syncError = ""; close(); toast("Saved to your account"); } catch (e) { clash = null; syncAt = 0; close(); toast(e.message); } paintWho(); },
  });

  // ------------------------------------------------------------------ drawing
  function go(view) { ui.view = view; render(); scrollTo(0, 0); $("view").focus({ preventScroll: true }); }
  function render() {
    if (!S) return;
    const at = $("view").contains(document.activeElement) && document.activeElement.id; // keyboard users keep their place
    desk?.ch.remove(); gdesk?.ch.remove(); pdesk?.ch.remove(); desk = gdesk = pdesk = null; clearLab(); // the page below them is about to go
    $("nav").innerHTML = Object.entries(VIEWS).map(([k, [t, icon]]) => `<button data-go="${k}" class="${k === "machine" ? "roomy" : ""}" ${ui.view === k ? 'aria-current="page"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icon}"/></svg>${t}</button>`).join("");
    $("view").innerHTML = { trade: tradePage, lab: labPage, money: moneyPage, league: leaguePage, machine: machinePage, coach: coachPage }[ui.view]();
    document.querySelector(".strip [aria-pressed=true]")?.scrollIntoView({ inline: "center", block: "nearest" }); // the picked one can be off the side
    slipSeen.disconnect();
    if (ui.view === "trade") { slipSeen.observe(document.querySelector(".bill")); drawChart(); }
    if (ui.view === "machine" && G) drawGame();
    if (ui.view === "lab") showResult();
    refresh();
    if (at) $(at)?.focus({ preventScroll: true });
  }
  function refresh() {
    const down = ["crypto", "forex"].filter((m) => { const at = Math.max(0, ...M.of(m).map((k) => live.at[k] || 0)); return at ? Date.now() - at > 30e3 : tick.failed; });
    $("offline").hidden = !down.length;
    if (down.length) $("offline").textContent = `No live ${down.length === 2 ? "" : down[0] + " "}prices right now. ${down.length === 2 ? "Check your internet. " : ""}Your fake money is safe, and buying ${down.length === 2 ? "" : down[0] + " "}is paused.`;
    if (!S) return;
    $("purse").textContent = known() ? rs(total(), 0) : S.lots.length ? "…" : rs(S.cash, 0);
    paintPrices();
    if (ui.view === "trade") { refreshTrade(); if (Date.now() - (desk?.at || 0) > MIN && live.p[ui.coin]) drawChart(); }
    if (ui.view === "league") refreshLeague();
    if (ui.view === "lab") refreshRuns();
    if (ui.view === "money") refreshMoney();
  }
  addEventListener("visibilitychange", () => { if (document.hidden) { if (S) save(); } else { noteAway(); tick(); } syncNow(); });
  setInterval(() => { if (S?.seen) save(); }, MIN); // remembers when you last looked, and what you had then

  // Android's back button: close the box, then go Home, then leave
  if (native.App) native.App.addListener("backButton", () => { if ($("dlg").open) { if (S) close(); } else if (ui.view !== "money") go("money"); else native.App.exitApp(); });

  {
    S ? render() : welcome();
    if (S?.back) { dialog(`<h2 id="dlg-title">Indian shares are gone</h2><p>The app has no permission to show their prices. The ${rs(S.back, 0)} you put in is back in your cash.</p><button class="go" data-act="close">OK</button>`); delete S.back; save(); }
    if (S) readLink();
    addEventListener("hashchange", readLink);
    setTimeout(() => { tick.failed = true; refresh(); }, 15e3);
    setInterval(tick, 5e3);
    paintWho(); syncNow();
    setInterval(() => { if (S && A.changed(S) && Date.now() - syncAt > (syncError ? 6e4 : 15e3)) syncNow(); }, 3e3); // shortcut: whole progress each time, at most 4 a minute; the free plan allows 20,000 saves a day
    tick().then(() => { if (ui.view === "trade" && S) drawChart(); });
  }
})();
