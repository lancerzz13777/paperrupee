/* Paper Rupee's money sums. No screen code here, so everything can be tested: node test.js
   Prices are in rupees unless a name ends in Usd. One purchase = one "lot"; it is sold in full or in half. */
(function (root) {
  "use strict";
  const RULES = {
    fee: 0.0025,       // exchange fee per order: a typical guess, real ones run from about 0.1% to 0.5%
    gst: 0.18,         // GST on the fee
    spread: 0.001,     // you buy a little above the shown price and sell a little below it
    tax: 0.312,        // India, crypto profits: 30% + 4% cess. Losses never reduce it
    tds: 0.01,         // held back when you sell; counts towards the tax (shown, not taken twice)
    fd: 0.065,         // fixed deposit used for comparison
  };
  const feeRate = RULES.fee * (1 + RULES.gst);

  const newState = (money, now) => ({ v: 1, start: money, startedAt: now, cash: money, taxAside: 0, lots: [], closed: [], done: {}, rounds: [], nextId: 1, startUsd: null, startRate: null });

  /** The bill for spending `amount` rupees, fee included. */
  function quoteBuy(amount, price) {
    const cost = amount / (1 + feeRate), fee = amount - cost, paidPrice = price * (1 + RULES.spread);
    return { amount, cost, fee, price: paidPrice, qty: cost / paidPrice };
  }
  /** The bill for selling: what is left after fee and tax. `paid` includes the buying fee, `cost` doesn't (tax ignores fees). */
  function quoteSell(lot, price) {
    const gross = lot.qty * price * (1 - RULES.spread), fee = gross * feeRate;
    const tax = Math.max(0, gross - lot.cost) * RULES.tax;
    const get = gross - fee - tax;
    return { gross, fee, tax, tds: gross * RULES.tds, get, keep: get - lot.paid, price: price * (1 - RULES.spread) };
  }
  /** The price at which selling returns exactly what was paid, after everything. */
  function breakEven(lot) {
    const gross = (lot.paid - RULES.tax * lot.cost) / (1 - feeRate - RULES.tax);
    return gross / (lot.qty * (1 - RULES.spread));
  }

  function buy(s, o) {
    if (!(o.amount >= 100)) throw new Error("The smallest buy is ₹100.");
    if (o.amount > s.cash + 0.005) throw new Error("That is more than the cash you have.");
    if (!(o.usd > 0 && o.rate > 0)) throw new Error("No fresh price yet.");
    const q = quoteBuy(Math.min(o.amount, s.cash), o.usd * o.rate);
    const lot = {
      id: s.nextId++, coin: o.coin, qty: q.qty, paid: q.amount, cost: q.cost, buyFee: q.fee, buyPrice: q.price, buyUsd: o.usd, buyAt: o.now, checkedTo: o.now,
      stopUsd: o.stopPct ? o.usd * (1 - o.stopPct / 100) : null, targetUsd: o.targetPct ? o.usd * (1 + o.targetPct / 100) : null, reason: o.reason || null,
      share: q.amount / (s.cash + s.lots.reduce((a, l) => a + l.paid, 0)),
    };
    s.cash -= q.amount;
    s.lots.push(lot);
    return lot;
  }

  function sell(s, id, o) {
    const i = s.lots.findIndex((l) => l.id === id);
    if (i < 0) throw new Error("You no longer have this.");
    let lot = s.lots[i];
    if (o.part && o.part < 1) {
      const cut = (l, p) => ({ ...l, qty: l.qty * p, paid: l.paid * p, cost: l.cost * p, buyFee: l.buyFee * p });
      s.lots[i] = cut(lot, 1 - o.part);
      lot = { ...cut(lot, o.part), id: s.nextId++ };
    } else s.lots.splice(i, 1);
    const q = quoteSell(lot, o.usd * o.rate);
    s.cash += q.get;
    s.taxAside += q.tax;
    const t = { ...lot, sellPrice: q.price, sellUsd: o.usd, sellAt: o.now, sellFee: q.fee, tax: q.tax, tds: q.tds, get: q.get, keep: q.keep, how: o.how || "you" };
    s.closed.push(t);
    return t;
  }

  /** Auto-sells a coin's lots that crossed their safety or goal price. candles: [{t, T, o, h, l}] in dollars, oldest first
      (t = open time, T = close time). If one candle touched both, the worse one counts. Returns the sales. */
  function autoSell(s, coin, candles, rate) {
    const sold = [];
    for (const lot of s.lots.filter((l) => l.coin === coin)) {
      for (const c of candles) {
        if (c.t < lot.checkedTo) continue; // a candle that began before we last looked may hold older prices
        let usd = null, how;
        if (lot.stopUsd && c.l <= lot.stopUsd) { usd = Math.min(c.o, lot.stopUsd); how = "safety"; }
        else if (lot.targetUsd && c.h >= lot.targetUsd) { usd = Math.max(c.o, lot.targetUsd); how = "goal"; }
        if (usd) { sold.push(sell(s, lot.id, { usd, rate, now: Math.min(c.T, Date.now()), how })); break; }
      }
      const last = candles[candles.length - 1];
      if (last) lot.checkedTo = Math.max(lot.checkedTo, last.t);
    }
    return sold;
  }

  /** What you'd really have if you sold everything now, after fees and tax. price(coin) in rupees. */
  const worth = (s, price) => s.cash + s.lots.reduce((a, l) => a + quoteSell(l, price(l.coin)).get, 0);

  /** Two people who began the same day with the same money: one bought Bitcoin and never touched it, one used an FD. */
  function twins(s, btcInr, now) {
    let btc = s.start;
    if (s.startUsd) { const q = quoteBuy(s.start, s.startUsd * s.startRate); btc = quoteSell({ ...q, paid: s.start }, btcInr).get; }
    return { btc, fd: s.start * (1 + RULES.fd * (now - s.startedAt) / (365 * 864e5)) };
  }

  /** n pretend traders make your same trades (coin, money, holding time) at random moments. Returns {beat: share you beat, typical}.
      closes(trade) -> prices at even steps; steps(trade) -> how many steps it was held. */
  function luck(trades, closes, steps, n = 1000, rnd = Math.random) {
    const mine = trades.reduce((a, t) => a + t.keep, 0), sums = [];
    for (let i = 0; i < n; i++) {
      let sum = 0;
      for (const t of trades) {
        const c = closes(t), k = Math.min(Math.max(1, steps(t)), c.length - 1), at = Math.floor(rnd() * (c.length - k));
        const q = quoteBuy(t.paid, c[at]);
        sum += quoteSell({ ...q, paid: t.paid }, c[at + k]).keep;
      }
      sums.push(sum);
    }
    sums.sort((a, b) => a - b);
    return { mine, beat: sums.filter((x) => x < mine).length / n, typical: sums[Math.floor(n / 2)] };
  }

  /** With `times` borrowed-money power: the share of start days that lost everything within `days`. candles daily, {o, l}. */
  function wipeout(candles, times, days = 30) {
    let lost = 0, n = 0;
    for (let i = 0; i + days <= candles.length; i++, n++)
      for (let j = i; j < i + days; j++) if (candles[j].l <= candles[i].o * (1 - 1 / times)) { lost++; break; }
    return n ? lost / n : 0;
  }

  const DAY = 864e5, SHOWN = 60, PLAY = 40;
  /** The time machine's daily chart: the same coin and dates for everyone on day n, with nothing to download. coins: {BTC: "2017-10-01", ...} */
  function daily(n, coins, famous) {
    let x = (n + 1) * 2654435761 >>> 0;
    const rnd = () => { x = x + 0x6d2b79f5 >>> 0; let t = Math.imul(x ^ x >>> 15, x | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    if (rnd() < 1 / 4) return famous[n % famous.length]; // in turn, so never the same one two days running
    const names = Object.keys(coins), coin = names[Math.floor(rnd() * names.length)], from = Date.parse(coins[coin]), to = Date.UTC(2026, 7, 1); // fixed end, so old and new versions agree
    return [coin, new Date(Math.floor((from + rnd() * (to - from)) / DAY) * DAY).toISOString().slice(0, 10), ""];
  }

  const median = (a) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : 0; };

  /** Habits seen in the person's own trades. Each needs enough trades to be fair. */
  function coach(s) {
    const out = [], c = [...s.closed].sort((a, b) => a.sellAt - b.sellAt), all = [...c, ...s.lots].sort((a, b) => a.buyAt - b.buyAt);
    const same = (a, b) => a.buyAt === b.buyAt && a.coin === b.coin, buys = all.filter((t, i) => all.findIndex((x) => same(x, t)) === i); // a half sale is still one buy
    const add = (good, title, text) => out.push({ good, title, text });
    const rs = (x) => "₹" + Math.abs(Math.round(x)).toLocaleString("en-IN");
    if (buys.length >= 3) {
      const bare = buys.filter((t) => !t.stopUsd).length;
      if (bare / buys.length > 0.5) add(false, "No safety net", `${bare} of your ${buys.length} buys had no safety sell. One bad night can undo weeks. Try the 10% one next time.`);
      else add(true, "You use a safety net", `${buys.length - bare} of your ${buys.length} buys had a safety sell. Keep doing that.`);
      const big = buys.filter((t) => t.share > 0.5).length;
      if (big) add(false, "Too much on one buy", `${big} of your buys used more than half your money. With a tenth each time, one mistake costs you little.`);
    }
    const revenge = all.filter((b) => c.some((x) => x.keep < 0 && x.id !== b.id && b.buyAt >= x.sellAt && b.buyAt - x.sellAt < 30 * 6e4));
    if (revenge.length) {
      const times = buys.filter((b) => revenge.some((t) => same(t, b))).length;
      const r = revenge.filter((t) => t.sellAt).reduce((a, t) => a + t.keep, 0);
      add(false, "Buying again right after a loss", `You did this ${times === 1 ? "once" : times + " times"}, within 30 minutes. ${r < 0 ? `Those trades lost ${rs(r)} more.` : "It went fine this time, but it's called revenge trading for a reason."}`);
    }
    const perDay = {};
    buys.forEach((t) => { const d = new Date(t.buyAt).toDateString(); perDay[d] = (perDay[d] || 0) + 1; });
    const busiest = Math.max(0, ...Object.values(perDay));
    if (busiest > 5) add(false, "Too many trades in a day", `Your busiest day had ${busiest} buys. Every one pays fees, win or lose.`);
    if (c.length >= 3) {
      const fees = c.reduce((a, t) => a + t.buyFee + t.sellFee, 0), tax = c.reduce((a, t) => a + t.tax, 0), keep = c.reduce((a, t) => a + t.keep, 0);
      const before = keep + fees + tax;
      if (before > 0 && keep < 0) add(false, "Costs ate your profit", `Your coins made ${rs(before)}, but fees took ${rs(fees)} and tax ${rs(tax)}. You ended ${rs(keep)} down.`);
      const w = c.filter((t) => t.keep > 0), l = c.filter((t) => t.keep <= 0), held = (a) => median(a.map((t) => t.sellAt - t.buyAt));
      if (w.length >= 2 && l.length >= 2 && held(l) > 2 * held(w)) add(false, "Holding losers, dropping winners", "You keep losing coins more than twice as long as winning ones. It's a common habit, because selling at a loss hurts. A safety sell decides for you.");
    }
    const by = {};
    c.forEach((t) => { if (t.reason) (by[t.reason] = by[t.reason] || []).push(t.keep); });
    const reasons = Object.entries(by).map(([reason, k]) => ({ reason, n: k.length, keep: k.reduce((a, b) => a + b, 0) })).sort((a, b) => b.keep - a.keep);
    return { notes: out, reasons };
  }

  root.Engine = { RULES, feeRate, newState, quoteBuy, quoteSell, breakEven, buy, sell, autoSell, worth, twins, luck, wipeout, daily, SHOWN, PLAY, coach, median };
  if (typeof module !== "undefined") module.exports = root.Engine;
})(typeof window !== "undefined" ? window : globalThis);
