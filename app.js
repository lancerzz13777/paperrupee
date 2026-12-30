/* Paper Rupee's screens. The money sums are in engine.js. Everything is saved in this browser only. */
(function () {
  "use strict";
  const E = window.Engine, M = window.Markets, LW = window.LightweightCharts, LIST = M.LIST, $ = (id) => document.getElementById(id);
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
    trade: ["Trade", "M7 4v3m0 8v5M4.5 7h5v8h-5zM17 3v4m0 6v4M14.5 7h5v6h-5z"], money: ["Portfolio", "M4 7h16v12H4zM9 7V4h6v3M4 12h16"],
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
    "candle": ["How to read a candle", "Each candle is one slice of time, such as 15 minutes. The thick part goes from the first price to the last one. Green means it ended higher, red means it ended lower. The thin lines show the highest and lowest price on the way. A candle tells you what happened, not what comes next."],
    "average": ["Average line", "The yellow line is the average of the last 20 candles. It smooths out the jumps, so you can see which way the price has been heading."],
    "year behind": ["Why shares run a year behind", "India's market regulator, SEBI, doesn't want practice apps to use live share prices. So Indian shares here show the real prices of the same weekday one year ago. The moves are real, only old."],
    "forex": ["Forex, and the law in India", "Forex is swapping one country's money for another's. In India you may only trade it for real through a broker registered with SEBI, on an Indian exchange. Many apps and websites that offer it aren't allowed. The RBI keeps an alert list of them."],
    "crypto": ["Crypto coin", "Digital money that isn't run by any bank or government. Its price is only what the next person will pay, so it can move a lot, day and night."],
    "break-even": ["Break-even", "The price at which you get back exactly what you paid, after fees and tax. Anything below it is a loss."],
    "fd": ["Fixed deposit (FD)", "Money you leave with a bank for a fixed time at a fixed rate. Here it earns 6.5% a year."],
  };
  const STEPS = [
    ["buy", "Buy a little of anything", "Start small. ₹500 of Bitcoin or euros is plenty.", "trade"],
    ["safety", "Buy once with a safety sell", "It sells for you if the price falls too far.", "trade"],
    ["sell", "Sell something and read the bill", "See where the money goes.", "trade"],
    ["machine", "Finish one replay", "40 days of real prices in two minutes.", "machine"],
    ["borrowed", "See what borrowed money does", "It takes ten seconds, on the Learn page.", "coach"],
    ["wait", "Leave something alone for 24 hours", "Doing nothing is a skill too.", "trade"],
  ];

  // ------------------------------------------------------------------ saved state
  const extras = () => ({ shareGain: 0, week: null, weeks: [], friends: {}, badges: {}, name: "", me: Math.random().toString(36).slice(2, 10) }); // added after the first version
  const load = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && s.v === 1 ? { ...extras(), ...s } : null; } catch { return null; } };
  let S = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { toast("This browser isn't saving your progress. Private mode?"); } };
  addEventListener("storage", (e) => { // changed in another tab
    if (e.key !== KEY) return;
    const had = S; S = load();
    if (!S) welcome(); else if (had) refresh(); /* a full redraw would interrupt typing */ else { close(); render(); }
  });
  const ui = { view: "trade", coin: "BTC", step: "15m", kind: "candles", avg: false, filter: "all", amount: 500, stop: 10, target: 0, reason: "trying", times: 10, lcoin: "BTC" };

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
  const name = (sym) => (LIST[sym]?.m === "forex" ? LIST[sym].pair : (LIST[sym] || COINS[sym] || { name: sym }).name);
  const pc = (x, d = 2) => (x < 0 ? "−" : "+") + pct(x, d);
  const pcs = (x) => `<span class="num ${x >= 0 ? "up" : "down"}">${pc(x)}</span>`;
  const day0 = (t) => new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  let toastTimer;
  const toast = (t) => { $("toast").textContent = t; clearTimeout(toastTimer); toastTimer = setTimeout(() => ($("toast").textContent = ""), 5000); };

  // ------------------------------------------------------------------ prices (free, no key)
  const live = { p: {}, change: {}, at: { crypto: 0, forex: 0, india: 0 }, rate: 0, rateOld: false }; // p: price in the thing's own money
  const fresh = (sym) => live.rate > 0 && (!LIST[sym] ? false : LIST[sym].daily ? !live.rateOld : Date.now() - live.at[LIST[sym].m] < 30e3);
  const unit = (sym) => (LIST[sym]?.m === "india" || LIST[sym]?.daily ? 1 : live.rate); // rupees for one of its own money
  const inr = (sym) => live.p[sym] * unit(sym);
  const known = () => live.rate > 0 && S.lots.every((l) => inr(l.coin) > 0);
  // shown on screen: crypto in rupees, forex as traders quote it, shares in rupees
  const shown = (sym) => (LIST[sym].m === "crypto" ? live.rate : 1);
  const show = (sym, x) => (LIST[sym].m === "crypto" ? rsPrice(x) : LIST[sym].m === "india" || LIST[sym].daily ? rs(x, 2) : x.toFixed(5));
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
    await M.ready;
    if (Date.now() - rateAt > (live.rateOld ? 5 * MIN : HOUR)) {
      rateAt = Date.now(); await getRate();
      M.candles("USDINR", "1d", 370).then((k) => { live.change.USDINR = k[k.length - 1].c / k[k.length - 2].c - 1; }, () => {});
    }
    live.p.USDINR = live.rate;
    await Promise.allSettled(Object.keys(M.KINDS).filter((m) => M.of(m).length).map(async (m) => {
      for (const [k, [p, ch]] of Object.entries(await M.latest[m]())) { live.p[k] = p; live.change[k] = ch; }
      live.at[m] = Date.now();
    }));
    if (S) {
      try {
        if (!S.startUsd && fresh("BTC")) { S.startUsd = live.p.BTC; S.startRate = live.rate; save(); }
        await autoSells();
        S.seenAt = Date.now();
        if (S.lots.some((l) => Date.now() - l.buyAt >= DAY)) done("wait");
        keepScore();
      } catch { /* the next tick tries again */ }
    }
    busy = false;
    refresh();
  }
  /** Safety and goal sells. After a gap (app closed, phone asleep) it goes through the real prices of that time first. */
  async function autoSells() {
    const now = Date.now(), sold = [];
    for (const sym of new Set(S.lots.filter((l) => l.stopUsd || l.targetUsd).map((l) => l.coin))) {
      if (!fresh(sym)) continue;
      const slow = M.steps(sym).length === 1; // one price a day
      if (slow || now - (checkedAt[sym] || 0) > 90e3) {
        const from = Math.min(...S.lots.filter((l) => l.coin === sym).map((l) => l.checkedTo)), away = now - from;
        // shortcut: a dip inside the first unfinished candle is missed (under a minute if away 11 hours, up to a day if away a month or for shares on the day you buy)
        const step = slow ? "1d" : away < 700 * MIN ? "1m" : away < 700 * 15 * MIN ? "15m" : away < 700 * HOUR ? "1h" : "1d";
        const s = S, past = await M.candles(sym, step, 1000, from);
        if (S !== s) return; // started again, or changed in another tab, while we waited: the next tick looks again
        sold.push(...E.autoSell(S, sym, past, unit(sym)));
      }
      const p = live.p[sym];
      sold.push(...E.autoSell(S, sym, [{ t: now, T: now, o: p, h: p, l: p }], unit(sym)));
      checkedAt[sym] = now;
    }
    if (S.lots.length) save();
    if (!sold.length) return;
    done("sell"); save(); render();
    if (!$("dlg").open) soldDialog(sold[sold.length - 1], sold.length);
  }
  /** Keeps this week's league result, and turns the week on Monday. */
  function keepScore() {
    if (!known() || !fresh("BTC")) return;
    const now = Date.now(), gain = E.leagueGain(S, inr);
    if (S.week && E.weekStart(S.week.at) !== E.weekStart(now)) { S.weeks = [...S.weeks, { at: S.week.at, pct: S.week.pct, btc: S.week.btc, played: S.week.played }].slice(-60); S.week = null; }
    if (!S.week) { S.week = { at: now, gain, worth: total(), btcUsd: live.p.BTC, pct: 0, btc: 0, played: false }; save(); }
    const w = S.week;
    w.pct = (gain - w.gain) / w.worth; w.btc = live.p.BTC / w.btcUsd - 1;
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
      localization: { locale: "en-IN", priceFormatter: fy, ...(label ? { timeFormatter: label } : {}) }, handleScroll: { vertTouchDrag: false },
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
  const realDay = (sym, t) => t - (LIST[sym].m === "india" ? M.LAG : 0); // the day a price is really from
  const shareCost = (sym) => { const r = E.RULES.india; return LIST[sym].m === "india" && live.p[sym] ? live.p[sym] * (1 + r.spread) * (1 + r.buy) : 0; };
  function stepCard() {
    const i = STEPS.findIndex((x) => !S.done[x[0]]);
    if (i < 0) return "";
    const [, title, text, view] = STEPS[i];
    return `<div class="step"><div><b>Step ${i + 1} of ${STEPS.length}: ${title}</b><span>${text}</span></div>${view !== "trade" ? `<button class="btn" data-go="${view}">Open</button>` : ""}</div>`;
  }
  /** The list of everything you can trade, with a filter on top. Used beside the chart and in the box on phones. */
  const marketBox = () => `<div class="tabs" role="group" aria-label="Which markets">${[["all", "All"], ...Object.entries(M.KINDS)].filter(([k]) => k === "all" || M.of(k).length).map(([k, t]) => `<button data-filter="${k}" ${pressed(ui.filter === k)}>${t}</button>`).join("")}</div>
    <div class="mlist">${Object.entries(LIST).filter(([, x]) => ui.filter === "all" || x.m === ui.filter).map(([k, x]) => `<button data-coin="${k}" ${pressed(ui.coin === k)}><span><b>${x.pair}</b><small>${x.name}</small></span><span class="num"><b data-px="${k}">…</b><small data-chg="${k}"></small></span></button>`).join("")}</div>`;
  function paintPrices() {
    document.querySelectorAll("[data-px]").forEach((el) => { const k = el.dataset.px; if (live.p[k] && live.rate) el.textContent = show(k, live.p[k] * shown(k)); });
    document.querySelectorAll("[data-chg]").forEach((el) => { const ch = live.change[el.dataset.chg]; if (ch !== undefined) { el.textContent = pc(ch); el.className = ch >= 0 ? "up" : "down"; } });
  }
  function tradePage() {
    const sym = ui.coin, x = LIST[sym], steps = M.steps(sym);
    const picks = (name, list) => `<div class="picks">${list.map(([v, t]) => `<button data-set="${name}" data-v="${v}" ${pressed(ui[name] == v)}>${t}</button>`).join("")}</div>`;
    const tag = x.m === "india" ? `Prices from ${day0(Date.now() - M.LAG)}. ${word("year behind", "Why a year behind?")}` : x.daily ? "One new price each working day" : x.m === "forex" ? `Live. ${word("forex", "Is forex legal in India?")}` : "Live, day and night";
    return `${stepCard()}<div class="strip" role="group" aria-label="Quick switch">${Object.entries(LIST).map(([k, v]) => `<button data-coin="${k}" ${pressed(sym === k)}><b>${v.pair.replace("/INR", v.m === "crypto" ? "" : "/INR")}</b> <span data-chg="${k}"></span></button>`).join("")}</div>
      <div class="desk"><aside class="mbox" aria-label="Markets">${marketBox()}</aside>
      <section class="screen"><div class="sym"><button class="symbtn" data-act="pick" aria-label="${x.pair}, ${x.name}. Change market"><b>${x.pair}</b><small>${x.name}</small></button><h1 class="symname">${x.pair}<small>${x.name}</small></h1>
          <div class="px"><b class="num" id="price">…</b><span id="chg"></span></div></div>
        <div class="tools"><div class="tabs" role="group" aria-label="Time for one candle">${steps.map((k) => `<button data-step="${k}" ${pressed(ui.step === k)}>${STEP_NAMES[k]}</button>`).join("")}</div>
          <div class="tabs" role="group" aria-label="Chart style">${x.daily ? "" : `<button data-kind="${ui.kind === "line" ? "candles" : "line"}" ${pressed(ui.kind === "line")}>Line</button>`}<button data-act="avg" ${pressed(ui.avg)}>Avg</button></div></div>
        <figure class="chart" id="chart" tabindex="0" role="img"><div class="wait">Loading the chart…</div></figure>
        <p class="ohlc num" id="ohlc" aria-live="off"></p>
        <p class="tag">${tag}${x.daily ? "" : ` ${word("candle", "How to read a candle")}`}${ui.avg ? ` ${word("average", "What's the yellow line?")}` : ""}</p>
        <p class="mood" id="mood"></p><p class="quiet">${x.about}</p></section>
      <section class="bill" aria-label="Buy"><h2>Buy ${name(sym)}</h2><p class="have">You have <b class="num">${rs(S.cash)}</b> in cash</p>
        <label class="field" for="amount">How much money?</label>
        <div class="amount"><span>₹</span><input id="amount" inputmode="numeric" autocomplete="off" value="${ui.amount || ""}"></div>
        <div class="picks" id="quick"></div>
        <span class="field">Sell by itself if it falls (${word("safety sell")})</span>${picks("stop", x.m === "forex" ? [[1, "1%"], [2, "2%"], [5, "5%"], [0, "Never"]] : [[5, "5%"], [10, "10%"], [20, "20%"], [0, "Never"]])}
        <div class="truth" id="truth"></div>
        <p class="error" id="error" role="alert"></p><button class="go" id="buy" data-act="buy">Buy</button>
        <details id="more" ${ui.more ? "open" : ""}><summary>Full bill, goal and reason</summary><dl class="rows" id="bill"></dl>
          <span class="field">Sell by itself if it rises (${word("goal sell")})</span>${picks("target", x.m === "forex" ? [[2, "2%"], [5, "5%"], [0, "Never"]] : [[10, "10%"], [25, "25%"], [0, "Never"]])}
          <label class="field" for="reason">Why are you buying?</label><select id="reason">${Object.entries(REASONS).map(([k, t]) => `<option value="${k}" ${ui.reason === k ? "selected" : ""}>${t}</option>`).join("")}</select></details>
      </section>
      <section class="own"><h2>What you own</h2><div id="owned"></div></section></div>`;
  }
  let desk = null; // the chart on screen now
  async function drawChart() {
    const el = $("chart"), sym = ui.coin, step = ui.step, line = ui.kind === "line" || LIST[sym].daily, key = [sym, step, line, ui.avg].join();
    if (!el) return;
    try {
      const k = await M.candles(sym, step, 500);
      if ($("chart") !== el || !live.rate || key !== [ui.coin, ui.step, ui.kind === "line" || LIST[ui.coin].daily, ui.avg].join()) return;
      const f = shown(sym), clock = !step.endsWith("d") && !step.endsWith("w"), zone = new Date().getTimezoneOffset() * -60; // the chart draws in UTC, so shift to the phone's own time
      const data = k.map((c) => ({ time: clock ? c.t / 1000 + zone : Math.floor(realDay(sym, c.t) / DAY) * 86400, open: c.o * f, high: c.h * f, low: c.l * f, close: c.c * f, value: c.c * f, v: c.v }));
      const isNew = desk?.el !== el;
      if (isNew) {
        desk?.ch.remove();
        desk = board(el, { fy: (x) => show(sym, x), minMove: 10 ** Math.min(0, Math.floor(Math.log10(data[data.length - 1].close)) - 4), line, clock });
        if (data[0].v !== undefined) { desk.vol = desk.ch.addSeries(LW.HistogramSeries, { priceScaleId: "", priceFormat: { type: "volume" }, lastValueVisible: false, priceLineVisible: false }); desk.vol.priceScale().applyOptions({ scaleMargins: { top: 0.84, bottom: 0 } }); }
        if (ui.avg) desk.avg = desk.ch.addSeries(LW.LineSeries, { color: C.gold, lineWidth: 2, lastValueVisible: false, priceLineVisible: false, crosshairMarkerVisible: false });
        desk.ch.subscribeCrosshairMove((e) => { const i = e.time === undefined ? -1 : desk.data.findIndex((d) => d.time === e.time); readCandle(i < 0 ? desk.data.length - 1 : i); });
        let at = null;
        el.onkeydown = (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return; e.preventDefault(); at = Math.min(desk.data.length - 1, Math.max(0, (at ?? desk.data.length) + d)); desk.ch.setCrosshairPosition(desk.data[at].close, desk.data[at].time, desk.main); readCandle(at); };
      }
      Object.assign(desk, { data, sym, at: Date.now() });
      desk.main.setData(data);
      desk.vol?.setData(data.map((d) => ({ time: d.time, value: d.v, color: d.close >= d.open ? "#34b89655" : "#f0563f55" })));
      desk.avg?.setData(data.slice(19).map((d, i) => ({ time: d.time, value: data.slice(i, i + 20).reduce((a, b) => a + b.close, 0) / 20 })));
      if (isNew) desk.ch.timeScale().setVisibleLogicalRange({ from: data.length - Math.min(data.length, Math.round(el.clientWidth / 7)), to: data.length + 2 });
      markLots(); readCandle(data.length - 1);
      const last = data[data.length - 1];
      el.setAttribute("aria-label", `${name(sym)} price chart, now ${show(sym, last.close)}. Use the left and right arrow keys to read it.`);
    } catch { if ($("chart") === el && !(desk?.el === el)) el.innerHTML = `<div class="wait"><p>The chart didn't load. Check your internet.<br><button class="btn" data-act="redraw" style="margin-top:10px">Try again</button></p></div>`; }
  }
  function readCandle(i) {
    const d = desk.data[i], f = (x) => show(desk.sym, x), was = desk.data[i - 1];
    if (!d || !$("ohlc")) return;
    const ch = was ? d.close / was.close - 1 : 0;
    $("ohlc").innerHTML = (LIST[desk.sym].daily ? "" : `<span>Open ${f(d.open)}</span><span>High ${f(d.high)}</span><span>Low ${f(d.low)}</span>`) + `<span>Close ${f(d.close)}</span>${pcs(ch)}`;
  }
  function markLots() {
    const f = shown(desk.sym), l = S.lots.filter((x) => x.coin === desk.sym).pop();
    desk.mark(l ? [[l.buyUsd * f, "You bought", C.gold], ...(l.stopUsd ? [[l.stopUsd * f, "Safety sell", C.down]] : []), ...(l.targetUsd ? [[l.targetUsd * f, "Goal sell", C.up]] : [])] : []);
  }
  function refreshTrade() {
    const sym = ui.coin, x = LIST[sym], p = inr(sym), ch = live.change[sym], st = stats[sym], isShare = x.m === "india";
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
    const cash = Math.floor(S.cash), one = shareCost(sym), b = $("buy");
    const quick = isShare ? [1, 2, 5, 10].map((n) => [Math.ceil(one * n), n === 1 ? "1 share" : n + " shares"]).filter(([a]) => one && a <= S.cash).slice(0, 3) : [...[500, 1000, 2500].filter((v) => v < cash).map((v) => [v, rs(v, 0)]), ...(cash >= 100 ? [[cash, `All ${rs(cash, 0)}`]] : [])];
    const html = quick.map(([v, t]) => `<button data-amount="${v}" ${pressed(ui.amount === v)}>${t}</button>`).join("");
    if ($("quick").innerHTML !== html) $("quick").innerHTML = html;
    const q = p ? E.quoteBuy(ui.amount || 0, p, x.m) : null, ok = p && ui.amount >= 100 && ui.amount <= S.cash && q.qty > 0;
    b.disabled = !ok || !fresh(sym);
    b.textContent = !p || !fresh(sym) ? "Waiting for a price…" : S.cash < 100 ? "No cash left: sell something first" : ui.amount > S.cash ? `You have ${rs(S.cash)} in cash` : isShare && !(q.qty > 0) ? `One share costs ${rs(one)}` : !(ui.amount >= 100) ? "Type ₹100 or more" : isShare ? `Buy ${q.qty} ${q.qty === 1 ? "share" : "shares"} for ${rs(q.amount)}` : `Buy ${rs(ui.amount, 0)} of ${x.pair.replace("/INR", x.daily ? "/INR" : "")}`;
    $("bill").hidden = $("truth").hidden = !ok;
    if (ok) {
      const lot = { ...q, paid: q.amount }, up = x.m === "forex" ? 0.01 : 0.1, keep = E.quoteSell(lot, p * (1 + up), S.shareGain).keep, row = (a, v) => `<div><dt>${a}</dt><dd>${v}</dd></div>`;
      $("truth").innerHTML = x.m === "forex" ? `<b>If it rises 1%, you gain ${rs(keep)}.</b>Currencies move slowly. That's why people borrow to trade them, and why many lose everything.` : `<b>If it rises 10%, you keep ${rs(keep)}, not ${rs(q.cost * up)}.</b>${word("fee", "Fees")} and ${word("tax")} take the rest.`;
      $("bill").innerHTML = row(`${word("fee", "Fee")} and charges to buy`, rs(q.fee)) + row(`${word("spread", "Spread")}, each way`, pct(E.RULES[x.m].spread, 2)) + (x.m === "forex" ? "" : row(isShare ? "Shares you get" : `${x.name} you get`, qty(q.qty))) + row("It must rise this much before you're ahead", pct(E.breakEven(lot) / p - 1, 2)) +
        (st ? row("On a usual day you'd go up or down about", rs(q.amount * st.usual)) + row(`On its worst day in a year (${date(realDay(sym, st.worst.t))}) you'd have lost`, rs(-q.amount * st.worst.m)) : "");
    }
    refreshOwned();
  }
  function refreshOwned() {
    $("owned").innerHTML = S.lots.length ? `<ul class="list">${S.lots.map((l) => {
      const p = inr(l.coin), k = p && live.rate ? E.quoteSell(l, p, S.shareGain).keep : null, f = LIST[l.coin] ? (v) => show(l.coin, v * shown(l.coin)) : rs, auto = [l.stopUsd && `sells if it falls to ${f(l.stopUsd)}`, l.targetUsd && `sells if it rises to ${f(l.targetUsd)}`].filter(Boolean).join(", ");
      return `<li><div><b>${name(l.coin)}</b> <span class="kind">${M.KINDS[l.m || "crypto"]}</span><br><span class="quiet">${l.m === "india" ? `${l.qty} ${l.qty === 1 ? "share" : "shares"}, ` : ""}${rs(l.paid)} put in ${ago(Date.now() - l.buyAt)} ago. ${auto ? auto[0].toUpperCase() + auto.slice(1) : "No safety sell"}.</span></div><div>${k === null ? "" : `<b>${signed(k)}</b> <small>${pcs(k / l.paid)}</small><br>`}<button class="btn small" data-sell="${l.id}">Sell</button></div></li>`;
    }).join("")}</ul><p class="quiet" style="margin-top:8px">What you'd gain or lose if you sold now, after fees and tax.</p>` : `<p class="empty">Nothing yet. Your first buy will show up here, with what you'd really keep if you sold it.</p>`;
  }

  // ------------------------------------------------------------------ page: portfolio
  const total = () => E.worth(S, inr);
  function moneyPage() {
    return `<div class="stack"><section id="sum"></section><section><h2>What you own</h2><div id="owned"></div></section>
      <section><h2>You against two people who did nothing</h2><p class="lead">They began on ${date(S.startedAt)} with the same ${rs(S.start, 0)}. If you can't beat them, trading isn't paying you for your time.</p><div class="race" id="race"></div></section>
      <section><h2>Finished trades</h2><div id="closed"></div></section>
      <section><h2>Start again</h2><p class="lead">Clears your trades and gives you new fake money. Your name and friends stay.</p><button class="btn alt" data-act="reset" style="margin-top:12px">Start again</button></section></div>`;
  }
  function refreshMoney() {
    const ready = known() && live.p.BTC > 0, w = ready ? total() : null, diff = w - S.start;
    $("sum").innerHTML = ready ? `<p class="quiet">Your fake money, if you sold everything now</p><h1 class="huge num">${rs(w)}</h1><p class="lead">${Math.abs(diff) < 0.5 ? `That's what you started with.` : `${signed(diff)} (${pcs(diff / S.start)}) since you started, after every fee and tax.`}</p>
      <dl class="tiles"><div><dt>Cash</dt><dd>${rs(S.cash)}</dd></div><div><dt>In trades</dt><dd>${rs(w - S.cash)}</dd></div><div><dt>Put aside for ${word("tax")}</dt><dd>${rs(S.taxAside)}</dd></div></dl>` : `<h1>Getting prices…</h1>`;
    refreshOwned();
    if (ready) {
      const t = E.twins(S, inr("BTC"), Date.now());
      const rows = [["You", w, "you"], ["Bought Bitcoin on day one and never looked", t.btc, ""], [`Put it in a ${word("fd", "fixed deposit")}`, t.fd, ""]].sort((a, b) => b[1] - a[1]), max = rows[0][1];
      $("race").innerHTML = rows.map(([n, v, c]) => `<div class="${c}"><div class="between"><span>${n}</span><b class="num">${rs(v)}</b></div><div class="bar" style="width:${(v / max) * 100}%"></div></div>`).join("");
    }
    $("closed").innerHTML = S.closed.length ? `<ul class="list">${[...S.closed].reverse().slice(0, 50).map((t) => `<li><div><b>${name(t.coin)}</b>, held ${ago(t.sellAt - t.buyAt)}<br><span class="quiet">${date(t.sellAt)}. ${{ you: "You sold it", safety: "Safety sell", goal: "Goal sell" }[t.how]}. Fees ${rs(t.buyFee + t.sellFee)}${t.tax ? `, tax ${rs(t.tax)}` : ""}</span></div><div><b>${signed(t.keep)}</b></div></li>`).join("")}</ul>${S.closed.length > 50 ? `<p class="quiet">Showing the latest 50 of ${S.closed.length}.</p>` : ""}` : `<p class="empty">No finished trades yet. Sell something you own and its full bill lands here.</p>`;
  }

  // ------------------------------------------------------------------ page: league
  // Friends' scores travel inside a link, because there is no server. shortcut: a friend could cheat by editing the link; needs a server to stop it
  const clean = (t) => String(t).replace(/[^\p{L}\p{M}\p{N} ._-]/gu, "").trim().slice(0, 16); // names go into the page, so only plain letters
  const weekNo = (t) => E.weekStart(t) / MIN;
  function leaguePage() {
    const b = E.badges(S, today()), got = b.filter((x) => x.got).length, run = E.streak(S.rounds, today()), played = S.rounds.some((r) => r.daily === today());
    return `<div class="stack"><section><h1>This week's league</h1><p class="lead">Highest % by Sunday night wins. The computer players use real prices and pay the same fees as you.</p><div id="board"><p class="empty">Working out the scores…</p></div>
        <div class="controls"><button class="go" data-act="challenge">Challenge a friend</button><button class="go alt" data-act="addfriend">Add a friend's score</button></div>
        ${M.of("india").length ? `<p class="quiet" style="margin-top:12px">Indian shares don't count here. Their prices are a year old, so anyone could look up what comes next.</p>` : ""}</section>
      <section class="split"><div><h2>Daily chart streak</h2><p class="huge num">${run} ${run === 1 ? "day" : "days"}</p><div class="dots" aria-hidden="true">${[6, 5, 4, 3, 2, 1, 0].map((i) => `<i class="${S.rounds.some((r) => r.daily === today() - i) ? "on" : ""}"></i>`).join("")}</div>
        <p class="lead">${played ? "Today's chart is done. Come back tomorrow for the next one." : run ? "Play today's chart to keep it going." : "Play today's chart to start one."}</p>${played ? "" : `<button class="btn" data-go="machine" style="margin-top:10px">Play today's chart</button>`}</div>
      <div><h2>Badges</h2><p class="lead">${got} of ${b.length}. They're for good habits, never for trading more.</p><ul class="badges">${b.map((x) => `<li class="${x.got ? "got" : ""}"><b>${x.name}</b><span>${x.text}</span><div class="progress"><i style="width:${(x.have / x.need) * 100}%"></i></div><small>${x.got ? "Done" : `${x.have} of ${x.need}`}</small></li>`).join("")}</ul></div></section>
      ${S.weeks.length ? `<section><h2>Past weeks</h2><ul class="list">${[...S.weeks].reverse().slice(0, 12).map((w) => `<li><div><b>Week of ${date(E.weekStart(w.at) + DAY / 2)}</b><br><span class="quiet">Bitcoin: ${pc(w.btc)}</span></div><div><b>${pcs(w.pct)}</b></div></li>`).join("")}</ul></section>` : ""}</div>`;
  }
  let rivals = null;
  async function loadRivals() {
    const at = S.week.at, names = [...Object.keys(COINS), "EURUSD"], from = Math.floor(at / HOUR) * HOUR - DAY;
    if (rivals && rivals.week === at && Date.now() - rivals.at < 5 * MIN) return rivals.list;
    const all = await Promise.all(names.map((k) => M.candles(k, "1h", 200, from))), n = Math.min(...all.map((k) => k.length));
    if (n < 25) throw new Error("short");
    rivals = { week: at, at: Date.now(), list: E.rivals(Object.fromEntries(names.map((k, i) => [k, all[i].slice(0, n).map((c) => c.c)])), 24, weekNo(at)) };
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
    if (!S.name) return dialog(`<h2 id="dlg-title">What should friends call you?</h2><p>A nickname is best. It's saved on this phone and goes only into links you send yourself.</p><input class="text" id="nick" maxlength="16" autocomplete="off" aria-label="Your name"><p class="error" id="ferr" role="alert"></p><button class="go" data-act="savename">Save and share</button>`);
    if (!S.week) return toast("Still getting prices. Try again in a moment.");
    const link = `${LINK}#f=${encodeURIComponent([S.me, S.name, Math.round(S.week.pct * 1e4), weekNo(Date.now())].join("~"))}`;
    send(`I'm at ${pc(S.week.pct)} in this week's Paper Rupee league, with fake money and real prices. Can you beat me?\n${link}`);
  }
  function saveName() {
    const n = clean($("nick").value);
    if (!n) { $("ferr").textContent = "Type a name with letters or numbers."; return; }
    S.name = n; save(); close(); render(); challenge();
  }
  function addfriend() { dialog(`<h2 id="dlg-title">Add a friend's score</h2><p>Ask your friend to tap "Challenge a friend", then paste their message here.</p><input class="text" id="flink" autocomplete="off" aria-label="Your friend's message"><p class="error" id="ferr" role="alert"></p><button class="go" data-act="savefriend">Add</button>`); }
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
    const el2 = $("gchart"), at = (i) => i * 864e2, label = (t) => { const i = Math.round(t / 864e2); return over ? date(G.k[Math.min(i, G.k.length - 1)].t) : i < SHOWN - 1 ? `${SHOWN - 1 - i} days before` : i === SHOWN - 1 ? "Start" : `Day ${i - SHOWN + 1}`; };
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
    return `<div class="stack"><section><h1>What your trades say about you</h1>${notes.length ? `<div style="margin-top:14px">${notes.map((n) => `<div class="note"><h3 data-mark="${n.good ? "✓" : "!"}">${n.title}</h3><p>${n.text}</p></div>`).join("")}</div>` : `<p class="lead">Nothing to say yet. After about three trades I'll point out habits that cost beginners money, using only what you did.</p>`}</section>
      ${reasons.length ? `<section><h2>Which reason for buying works for you?</h2><ul class="list">${reasons.map((r) => `<li><div><b>${REASONS[r.reason]}</b><br><span class="quiet">${r.n} finished ${r.n === 1 ? "trade" : "trades"}</span></div><div><b>${signed(r.keep)}</b></div></li>`).join("")}</ul></section>` : ""}
      <section><h2>Were you good, or lucky?</h2><p class="lead">1,000 pretend traders buy the same things as you, with the same money, for the same time, but at random moments.</p><div id="luck">${S.closed.length ? `<button class="btn" data-act="luck" style="margin-top:12px">Compare me with them</button>` : `<p class="empty"><b>Finish a trade first.</b></p>`}</div></section>
      <section><h2>What borrowed money does</h2><p class="lead">Many apps let you trade with 10x or 50x ${word("leverage", "borrowed money")}. Pick one and see how often betting on a rise would have lost everything, using the past year's real prices.</p>
        <div class="picks">${["BTC", "ETH", "DOGE", "EURUSD", "GBPUSD", "RELIANCE"].filter((k) => LIST[k]).map((k) => `<button data-set="lcoin" data-v="${k}" ${pressed(ui.lcoin === k)}>${name(k)}</button>`).join("")}</div>
        <div class="picks">${[2, 5, 10, 20, 50].map((x) => `<button data-set="times" data-v="${x}" ${pressed(ui.times == x)}>${x}x</button>`).join("")}</div><p class="bigfact" id="wipe" role="status">${wipeText}</p></section>
      <section><h2>Your first six steps</h2><ol class="steps" style="margin-top:8px">${STEPS.map(([k, t]) => `<li class="${S.done[k] ? "done" : ""}">${t}${S.done[k] ? ' <span class="quiet">(done)</span>' : ""}</li>`).join("")}</ol></section>
      <section><h2>Words, in plain language</h2><div class="words">${Object.entries(WORDS).map(([k, [t]]) => `<button data-word="${k}">${t}</button>`).join("")}</div></section>
      <section class="quiet"><p class="lead">Crypto prices are live from Binance and forex prices from Kraken. Rupee amounts use the daily ECB rate${live.rateOld ? " (today's rate didn't load, so rupee amounts are approximate)" : ""}. ${M.of("india").length ? "Indian share prices are from one year ago. " : ""}The charts are drawn with <a href="https://www.tradingview.com/" target="_blank" rel="noopener" style="color:inherit">TradingView</a> Lightweight Charts, copyright TradingView, Inc. Fees are a typical guess and real ones differ. The tax is the 2026-27 rule in simple form. This is practice, not advice. <a href="privacy.html" style="color:inherit">Privacy</a></p></section></div>`;
  }
  let wipeText = "Tap a number above.";
  async function showWipe() {
    const { lcoin, times } = ui;
    wipeText = "Checking a year of prices…"; if ($("wipe")) $("wipe").textContent = wipeText;
    try {
      const share = E.wipeout(await M.candles(lcoin, "1d", 365), +times);
      if (ui.lcoin !== lcoin || ui.times !== times) return;
      const n = Math.round(share * 10);
      wipeText = share === 0 ? `At ${times}x on ${name(lcoin)}, nobody lost everything within a month. Not this past year, at least.` : share < 0.05 ? `At ${times}x on ${name(lcoin)}, fewer than 1 in 20 people lost everything within a month.` : `At ${times}x on ${name(lcoin)}, ${n >= 10 ? "nearly everyone" : `about ${Math.max(1, n)} in 10 people`} lost everything within a month.`;
      done("borrowed");
    } catch { wipeText = "The prices didn't load. Check your internet and tap again."; }
    if ($("wipe")) $("wipe").textContent = wipeText;
  }
  async function showLuck() {
    const el = $("luck"), trades = S.closed.slice(-50);
    el.innerHTML = `<p class="lead">Asking 1,000 pretend traders…</p>`;
    try {
      const kind = (t) => { const h = t.sellAt - t.buyAt; return M.steps(t.coin).length === 1 ? ["1d", DAY] : h < 3 * HOUR ? ["5m", 5 * MIN] : h < 10 * DAY ? ["1h", HOUR] : ["1d", DAY]; }, sets = {};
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
    dialog(`<h1 id="dlg-title">Practise first. Lose nothing.</h1><p>Paper Rupee gives you fake rupees and real prices for crypto${M.of("india").length ? ", forex and Indian shares" : " and forex"}. You can't lose real money here, and you can't win any either.</p><p>It also shows the parts beginners miss: the fees, the tax, and whether you were good or just lucky.</p><p><b>How much fake money do you want?</b> Pick what you'd really have.</p>
      <div class="picks">${[5000, 10000, 100000].map((x) => `<button data-start="${x}">${rs(x, 0)}</button>`).join("")}</div>`, () => { if (!S) begin(10000); });
  }
  function begin(money) {
    const { me, name: who, friends } = S || extras();
    S = { ...extras(), ...E.newState(money, Date.now()), me, name: who, friends };
    if (fresh("BTC")) { S.startUsd = live.p.BTC; S.startRate = live.rate; }
    G = null; checkedAt = {}; save(); go("trade"); close(); readLink();
  }
  const billRows = (q, sym) => `<dl class="rows"><div><dt>Your ${name(sym)} sells for</dt><dd>${rs(q.gross)}</dd></div><div><dt>${word("fee", "Fee")} and charges</dt><dd>${q.fee ? "−" + rs(q.fee) : "₹0"}</dd></div><div><dt>${word("tax", "Tax")} on the profit</dt><dd>${LIST[sym]?.m === "forex" ? "Not counted" : q.tax ? (q.tax > 0 ? "−" : "+") + rs(Math.abs(q.tax)) : "₹0"}</dd></div><div><dt>You get</dt><dd>${rs(q.get)}</dd></div></dl>`;
  function sellDialog(id, part = 1) {
    const l = S.lots.find((x) => x.id === id);
    if (!l) return close();
    if (!fresh(l.coin)) return toast("Waiting for a new price. Try again in a moment.");
    const m = LIST[l.coin].m, half = m === "india" ? Math.floor(l.qty / 2) / l.qty : 0.5, q = E.quoteSell({ ...l, qty: l.qty * part, cost: l.cost * part, paid: l.paid * part }, inr(l.coin), S.shareGain);
    const why = m === "forex" ? "In real life this profit is added to your income and taxed with it." : m === "india" ? (q.tax > 0 ? "Shares are taxed on your total gain, after losses." : q.tax < 0 ? "This loss brings back tax you'd put aside on earlier gains." : "No tax: your share trades aren't ahead in total.") : q.tax ? `In real life ${rs(q.tds)} of the tax would be held back at once as ${word("tds", "TDS")}.` : "No tax, because there's no profit. The loss can't reduce tax on other wins.";
    dialog(`<h2 id="dlg-title">Sell ${name(l.coin)}</h2><div class="picks"><button data-part="1" data-id="${id}" ${pressed(part === 1)}>All of it</button>${half ? `<button data-part="${half}" data-id="${id}" ${pressed(part !== 1)}>${m === "india" ? `${Math.floor(l.qty / 2)} of ${l.qty} shares` : "Half"}</button>` : ""}</div>${billRows(q, l.coin)}
      <div class="truth"><b>You put in ${rs(l.paid * part)}, so you ${q.keep >= 0 ? "gain" : "lose"} ${rs(Math.abs(q.keep))}.</b>${why}</div>
      <button class="go" data-confirm="${id}" data-size="${part}">Sell for ${rs(q.get)}</button><button class="go alt" data-act="close">Keep it</button>`);
  }
  function soldDialog(t, n = 1) {
    const why = { you: "You sold ", safety: "Safety sell: ", goal: "Goal sell: " }[t.how] + name(t.coin);
    dialog(`<h2 id="dlg-title">${why}</h2>${t.how !== "you" ? `<p>${t.how === "safety" ? "The price fell to the level you set" : "The price rose to the level you set"}, so it sold by itself on ${new Date(t.sellAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}.${n > 1 ? ` ${n - 1} more also sold; see Portfolio.` : ""}</p>` : ""}${billRows({ gross: t.get + t.sellFee + t.tax, fee: t.sellFee, tax: t.tax, get: t.get }, t.coin)}
      <div class="truth"><b>${t.keep >= 0 ? `You made ${rs(t.keep)}.` : `You lost ${rs(-t.keep)}.`}</b>${t.keep >= 0 ? "That's yours to keep, after everything." : "It was fake money. Take a moment before the next one."}</div><button class="go" data-act="close">Done</button>`);
  }

  // ------------------------------------------------------------------ doing things
  function doBuy(sure) {
    const now = Date.now(), lossy = [...S.closed].reverse().find((t) => t.keep < 0 && now - t.sellAt < 10 * MIN);
    if (lossy && !sure) return dialog(`<h2 id="dlg-title">You lost ${rs(-lossy.keep)} ${ago(now - lossy.sellAt)} ago</h2><p>Buying again straight away to win it back is called revenge trading. It's an easy way to turn a small loss into a big one.</p><p>A ten-minute break costs nothing. The market will still be there.</p><button class="go" data-act="close">Take a break</button><button class="go alt" data-act="buysure">Buy anyway</button>`);
    close();
    const sym = ui.coin, m = LIST[sym].m;
    if (!fresh(sym)) return refresh();
    let lot;
    try {
      lot = E.buy(S, { coin: sym, m, amount: ui.amount, usd: live.p[sym], rate: unit(sym), stopPct: +ui.stop, targetPct: +ui.target, reason: ui.reason, now });
    } catch (e) { $("error").textContent = e.message; return; }
    checkedAt[sym] = now;
    save(); done("buy"); if (+ui.stop) done("safety");
    toast(m === "india" ? `Bought ${lot.qty} ${lot.qty === 1 ? "share" : "shares"} of ${name(sym)}` : `Bought ${rs(lot.paid, 0)} of ${name(sym)}`);
    ui.amount = Math.min(m === "india" ? ui.amount : 500, Math.floor(S.cash));
    render();
    keepScore();
  }
  const ACTS = {
    buy: () => doBuy(false), buysure: () => doBuy(true), close, redraw: drawChart, pick: () => dialog(`<h2 id="dlg-title">Pick a market</h2><div class="mbox">${marketBox()}</div>`) || paintPrices(), avg: () => { ui.avg = !ui.avg; render(); }, challenge, addfriend, savename: () => saveName(), savefriend: () => { if (readFriend($("flink").value)) close(); else $("ferr").textContent = "That isn't a Paper Rupee link. Copy the whole message your friend sent."; }, luck: showLuck, round: (b) => newRound(b), daily: (b) => newRound(b, today()), share,
    gbuy: () => { E.buy(G.s, { coin: G.coin, amount: G.s.cash, usd: gPrice(), rate: 1, now: 0 }); drawGame(); }, gsell: () => { E.sell(G.s, G.s.lots[0].id, { usd: gPrice(), rate: 1, now: 0 }); drawGame(); },
    gnext: () => advance(1), gskip: () => advance(5), gend: () => { G = null; render(); }, again: (b) => newRound(b),
    reset: () => dialog(`<h2 id="dlg-title">Start again?</h2><p>This removes your ${S.lots.length + S.closed.length} trades, your replays, badges and steps. It can't be undone.</p><p><b>New fake money:</b></p><div class="picks">${[5000, 10000, 100000].map((x) => `<button data-start="${x}">${rs(x, 0)}</button>`).join("")}</div><button class="go alt" data-act="close">Keep what I have</button>`),
  };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) { if (e.target === $("dlg") && S) close(); return; }
    const d = b.dataset;
    if (d.word) { const [t, x] = WORDS[d.word], back = $("dlg").open ? $("dlg").innerHTML : ""; dialog(`<h2 id="dlg-title">${t}</h2><p>${x}</p><button class="go" id="gotit">Got it</button>`); $("gotit").onclick = (ev) => { ev.stopPropagation(); if (back) $("dlg").innerHTML = back; else close(); }; }
    else if (d.go) go(d.go);
    else if (d.start) begin(+d.start);
    else if (d.act) ACTS[d.act](b);
    else if (d.coin) { if (LIST[d.coin].m === "forex" !== (LIST[ui.coin].m === "forex")) { ui.stop = LIST[d.coin].m === "forex" ? 2 : 10; ui.target = 0; } /* currencies move far less */ ui.coin = d.coin; const one = shareCost(d.coin); if (one && ui.amount < one) ui.amount = Math.ceil(one); if (!M.steps(d.coin).includes(ui.step)) ui.step = "1d"; close(); if (ui.view === "trade") render(); else go("trade"); }
    else if (d.filter) { ui.filter = d.filter; document.querySelectorAll(".mbox").forEach((x) => (x.innerHTML = marketBox())); paintPrices(); }
    else if (d.step) { ui.step = d.step; render(); }
    else if (d.kind) { ui.kind = d.kind; render(); }
    else if (d.amount) { ui.amount = +d.amount; $("amount").value = d.amount; refresh(); }
    else if (d.set) { ui[d.set] = d.v; b.parentNode.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b)); if (d.set === "times" || d.set === "lcoin") showWipe(); }
    else if (d.sell) sellDialog(+d.sell);
    else if (d.part) sellDialog(+d.id, +d.part);
    else if (d.confirm) {
      const lot = S.lots.find((l) => l.id === +d.confirm);
      if (!lot) return close();
      if (!fresh(lot.coin)) return toast("Waiting for a new price. Try again in a moment.");
      const t = E.sell(S, lot.id, { usd: live.p[lot.coin], rate: unit(lot.coin), now: Date.now(), part: +d.size });
      save(); done("sell"); render(); soldDialog(t); keepScore();
    }
  });
  document.addEventListener("toggle", (e) => { if (e.target.id === "more") ui.more = e.target.open; }, true);
  document.addEventListener("input", (e) => {
    if (e.target.id === "reason") ui.reason = e.target.value;
    if (e.target.id === "amount") { e.target.value = e.target.value.replace(/\D/g, "").slice(0, 8); ui.amount = +e.target.value; $("error").textContent = ""; refresh(); } });

  // ------------------------------------------------------------------ drawing
  function go(view) { ui.view = view; render(); scrollTo(0, 0); $("view").focus({ preventScroll: true }); }
  function render() {
    if (!S) return;
    desk?.ch.remove(); gdesk?.ch.remove(); desk = gdesk = null; // the page below them is about to go
    $("nav").innerHTML = Object.entries(VIEWS).map(([k, [t, icon]]) => `<button data-go="${k}" ${ui.view === k ? 'aria-current="page"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icon}"/></svg>${t}</button>`).join("");
    $("view").innerHTML = { trade: tradePage, money: moneyPage, league: leaguePage, machine: machinePage, coach: coachPage }[ui.view]();
    document.querySelector(".strip [aria-pressed=true]")?.scrollIntoView({ inline: "center", block: "nearest" }); // the picked one can be off the side
    if (ui.view === "trade") drawChart();
    if (ui.view === "machine" && G) drawGame();
    refresh();
  }
  function refresh() {
    const down = ["crypto", "forex"].filter((m) => (live.at[m] ? Date.now() - live.at[m] > 30e3 : tick.failed));
    $("offline").hidden = !down.length;
    if (down.length) $("offline").textContent = `No live ${down.length === 2 ? "" : down[0] + " "}prices right now. ${down.length === 2 ? "Check your internet. " : ""}Your fake money is safe, and buying ${down.length === 2 ? "" : down[0] + " "}is paused.`;
    if (!S) return;
    $("purse").textContent = known() ? rs(total(), 0) : S.lots.length ? "…" : rs(S.cash, 0);
    paintPrices();
    if (ui.view === "trade") { refreshTrade(); if (Date.now() - (desk?.at || 0) > MIN && live.p[ui.coin]) drawChart(); }
    if (ui.view === "league") refreshLeague();
    if (ui.view === "money") refreshMoney();
  }
  addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });

  // Android's back button: close the box, then go to Trade, then leave
  if (native.App) native.App.addListener("backButton", () => { if ($("dlg").open) { if (S) close(); } else if (ui.view !== "trade") go("trade"); else native.App.exitApp(); });

  M.ready.then(() => {
    if (M.of("india").length) { // the web page can run without Indian shares
      WORDS.fee[1] += " Indian shares: about 0.1% each way, mostly a government tax called STT, plus ₹15.34 for each sale.";
      WORDS.tax[1] += " Shares held under a year: 20% plus 4% cess, and only on your total after losses.";
      WORDS.spread[1] += " For Indian shares it's 0.02%.";
    } else delete WORDS["year behind"];
    S ? render() : welcome();
    if (S) readLink();
    addEventListener("hashchange", readLink);
    setTimeout(() => { tick.failed = true; refresh(); }, 15e3);
    setInterval(tick, 5e3);
    tick().then(() => { if (ui.view === "trade" && S) drawChart(); });
  });
})();
