/* Paper Rupee's money sums. No screen code here, so everything can be tested: node test.js
   Prices are in rupees unless a name ends in Usd. One purchase = one "lot"; it is sold in full or in half. */
(function (root) {
  "use strict";
  const FEE = 0.0025 * 1.18; // crypto exchange fee per order, a typical guess (real ones run from about 0.1% to 0.5%), plus 18% GST
  // spread: you buy a little above the shown price and sell a little below it. buy/sell: charges as a share of the order. flat: rupees per sale
  const RULES = {
    crypto: { spread: 0.001, buy: FEE, sell: FEE, flat: 0, tax: 0.312, tds: 0.01 }, // 30% + 4% cess, losses never reduce it; the 1% TDS counts towards it
    forex: { spread: 0.0001, buy: 0, sell: 0, flat: 0, tax: 0 },                     // the cost is in the spread; the tax depends on the person's income, so it's only mentioned
    india: { spread: 0.0002, buy: 0.0011862, sell: 0.0010362, flat: 15.34, tax: 0.208, offset: true, whole: true }, // delivery: STT, stamp duty, exchange and SEBI fees with GST, depository fee; 20% + 4% cess on gains within a year, losses count
  };
  const FD = 0.065; // fixed deposit used for comparison
  const ruleOf = (x) => RULES[x.m || "crypto"]; // trades saved before forex and shares existed have no market

  const newState = (money, now) => ({ v: 1, start: money, startedAt: now, cash: money, taxAside: 0, lots: [], closed: [], orders: [], done: {}, rounds: [], nextId: 1, startUsd: null, startRate: null });

  /** The bill for spending up to `amount` rupees, charges included. Indian shares are sold whole, so less may be spent (qty 0: not even one).
      side "short": the money is set aside and wins when the price falls. */
  function quoteBuy(amount, price, m = "crypto", side) {
    const r = RULES[m], paidPrice = price * (1 + (side === "short" ? -r.spread : r.spread));
    let cost = amount / (1 + r.buy), qty = cost / paidPrice;
    if (r.whole) { qty = Math.floor(qty + 1e-9); cost = qty * paidPrice; }
    const fee = r.whole ? cost * r.buy : amount - cost;
    return { amount: cost + fee, cost, fee, price: paidPrice, qty, m, side };
  }
  /** The bill for selling: what is left after charges and tax. `paid` includes the buying charges, `cost` doesn't (tax ignores charges).
      gainSoFar: earlier share gains minus losses, because for shares only the total is taxed (tax can be negative: money back). */
  function quoteSell(lot, price, gainSoFar = 0) {
    const r = ruleOf(lot), short = lot.side === "short", out = price * (1 + (short ? r.spread : -r.spread)), value = lot.qty * out; // a short buys back, so it pays the higher price
    const gross = short ? Math.max(0, 2 * lot.cost - value) : value, fee = Math.min(gross, value * r.sell + r.flat), gain = gross - lot.cost;
    const tax = r.tax * (r.offset ? Math.max(0, gainSoFar + gain) - Math.max(0, gainSoFar) : Math.max(0, gain));
    const get = gross - fee - tax;
    return { gross, fee, gain, tax, tds: short ? 0 : gross * (r.tds || 0), get, keep: get - lot.paid, price: out };
  }
  /** Where the money went between buying and selling: paid + move - fees - spread - tax = get. sale: {price, fee, tax}. */
  function bill(lot, sale) {
    const s = ruleOf(lot).spread, dir = lot.side === "short" ? -1 : 1, back = lot.qty * sale.price, from = lot.cost / (1 + dir * s), to = back / (1 - dir * s);
    const over = dir < 0 ? Math.max(0, back - 2 * lot.cost) : 0; // a jump past double: a short never loses more than was put in
    return { paid: lot.paid, move: dir * (to - from) + over, fees: (lot.paid - lot.cost) + sale.fee, spread: Math.abs(lot.cost - from) + Math.abs(back - to), tax: sale.tax };
  }
  /** The price at which selling returns exactly what was paid, after everything. */
  function breakEven(lot) {
    const r = ruleOf(lot);
    if (lot.side === "short") return ((2 - r.tax) * lot.cost - lot.paid - r.flat) / (1 + r.sell - r.tax) / (lot.qty * (1 + r.spread));
    const gross = (lot.paid + r.flat - r.tax * lot.cost) / (1 - r.sell - r.tax);
    return gross / (lot.qty * (1 - r.spread));
  }

  /** How much to put in so that hitting the safety sell costs `risk` rupees, costs included. */
  function sizeFor(risk, stopPct, m, side) {
    const q = quoteBuy(1000, 100, m, side), lost = -quoteSell({ ...q, paid: q.amount }, 100 * (1 + (side === "short" ? stopPct : -stopPct) / 100)).keep;
    return (1000 * risk) / lost;
  }

  function check(s, o) {
    if (!(o.amount >= 100)) throw new Error("The smallest buy is ₹100.");
    if (o.stopPct >= 100 || (o.side === "short" && o.targetPct >= 100)) throw new Error("A price can't fall 100% or more.");
    if (o.amount > s.cash + 0.005) throw new Error("That is more than the cash you have.");
  }
  function buy(s, o) {
    check(s, o);
    if (!(o.usd > 0 && o.rate > 0)) throw new Error("No fresh price yet.");
    const q = quoteBuy(Math.min(o.amount, s.cash), o.usd * o.rate, o.m, o.side), dir = o.side === "short" ? -1 : 1;
    if (!(q.qty > 0)) throw new Error("That isn't enough for one share.");
    const lot = {
      id: o.id || s.nextId++, coin: o.coin, m: q.m, ...(o.side === "short" ? { side: "short" } : {}), qty: q.qty, paid: q.amount, cost: q.cost, buyFee: q.fee, buyPrice: q.price, buyUsd: o.usd, buyAt: o.now, checkedTo: o.now,
      stopUsd: o.stopPct ? o.usd * (1 - (dir * o.stopPct) / 100) : null, targetUsd: o.targetPct ? o.usd * (1 + (dir * o.targetPct) / 100) : null, ...(o.trail && o.stopPct ? { trail: o.stopPct } : {}), reason: o.reason || null,
      share: q.amount / (s.cash + s.lots.reduce((a, l) => a + l.paid, 0)),
    };
    s.cash -= q.amount;
    s.lots.push(lot);
    return lot;
  }

  /** An order that waits for a price. o: like buy(), with `at` (the price waited for) and `usd` (the price now). The money is taken when it fills. */
  function place(s, o) {
    check(s, o);
    if (!(o.usd > 0)) throw new Error("No fresh price yet.");
    if (!(o.at > o.usd / 10 && o.at < o.usd * 10)) throw new Error("Type a price nearer to today's.");
    if (s.orders.length >= 20) throw new Error("You have 20 waiting orders. Cancel one first.");
    const order = { id: s.nextId++, coin: o.coin, m: o.m, side: o.side, amount: o.amount, at: o.at, above: o.at > o.usd, stopPct: o.stopPct, targetPct: o.targetPct, trail: o.trail, reason: o.reason, since: o.now, checkedTo: o.now };
    s.orders.push(order);
    return order;
  }
  /** Fills the waiting orders of a coin whose price was reached. Gives the new lots, and the orders dropped because the cash was gone. */
  function fill(s, coin, candles, rate) {
    const filled = [], dropped = [];
    const from = candles[0]?.o, near = (o) => Math.abs(o.at - from); // the price passes the nearest order first
    for (const o of s.orders.filter((x) => x.coin === coin).sort((a, b) => near(a) - near(b))) {
      const c = candles.find((k) => k.t >= o.checkedTo && (o.above ? k.h >= o.at : k.l <= o.at)), last = candles[candles.length - 1];
      if (!c) { if (last) o.checkedTo = Math.max(o.checkedTo, last.t); continue; }
      s.orders = s.orders.filter((x) => x !== o);
      const usd = o.above ? Math.max(c.o, o.at) : Math.min(c.o, o.at); // after a jump you get the price there was
      try { filled.push(buy(s, { ...o, usd, rate, now: Math.min(c.T, Date.now()) })); } catch { dropped.push(o); }
    }
    return { filled, dropped };
  }

  function sell(s, id, o) {
    const i = s.lots.findIndex((l) => l.id === id);
    if (i < 0) throw new Error("You no longer have this.");
    let lot = s.lots[i];
    if (o.part && o.part < 1) {
      const cut = (l, p) => ({ ...l, qty: l.qty * p, paid: l.paid * p, cost: l.cost * p, buyFee: l.buyFee * p });
      s.lots[i] = cut(lot, 1 - o.part);
      lot = { ...cut(lot, o.part), id: s.nextId++, of: lot.of || lot.id };
    } else s.lots.splice(i, 1);
    const q = quoteSell(lot, o.usd * o.rate, s.shareGain);
    if (ruleOf(lot).offset) s.shareGain = (s.shareGain || 0) + q.gain;
    s.cash += q.get;
    s.taxAside += q.tax;
    const t = { ...lot, sellPrice: q.price, sellUsd: o.usd, sellAt: o.now, sellFee: q.fee, tax: q.tax, tds: q.tds, get: q.get, keep: q.keep, how: o.how || "you" };
    s.closed.push(t);
    return t;
  }

  const SHORT_END = 1.95; // near double, a short has lost all its money, so it closes whatever its owner set
  /** Sales and waiting orders of one coin, candle by candle, so that things happen in the order they would have.
      shortcut: an order that fills in a candle has its safety sell checked from the next one; and after an absence coins are done one by one,
      so cash from another coin's sale, or from a sale in the same candle, can come a little too early or too late */
  function walk(s, coin, candles, rate) {
    const all = { sold: [], filled: [], dropped: [] };
    for (const c of candles) { all.sold.push(...autoSell(s, coin, [c], rate)); const f = fill(s, coin, [c], rate); all.filled.push(...f.filled); all.dropped.push(...f.dropped); }
    return all;
  }

  /** Auto-sells a coin's lots that crossed their safety or goal price. candles: [{t, T, o, h, l}] in its own money (dollars for crypto), oldest first
      (t = open time, T = close time). If one candle touched both, the worse one counts. Returns the sales. */
  function autoSell(s, coin, candles, rate) {
    const sold = [];
    for (const lot of s.lots.filter((l) => l.coin === coin)) {
      for (const c of candles) {
        if (c.t < lot.checkedTo) continue; // a candle that began before we last looked may hold older prices
        const short = lot.side === "short", stop = short ? Math.min(lot.stopUsd || Infinity, lot.buyUsd * SHORT_END) : lot.stopUsd, goal = lot.targetUsd;
        let usd = null, how;
        if (stop && (short ? c.h >= stop : c.l <= stop)) { usd = short ? Math.max(c.o, stop) : Math.min(c.o, stop); how = "safety"; }
        else if (goal && (short ? c.l <= goal : c.h >= goal)) { usd = short ? Math.min(c.o, goal) : Math.max(c.o, goal); how = "goal"; }
        else if (lot.trail && stop) lot.stopUsd = short ? Math.min(stop, c.l * (1 + lot.trail / 100)) : Math.max(stop, c.h * (1 - lot.trail / 100));
        if (usd) { sold.push(sell(s, lot.id, { usd, rate, now: Math.min(c.T, Date.now()), how })); break; }
      }
      const last = candles[candles.length - 1];
      if (last) lot.checkedTo = Math.max(lot.checkedTo, last.t);
    }
    return sold;
  }

  /** What you'd really have if you sold everything now, after fees and tax. price(coin) in rupees. */
  function worth(s, price) {
    let sum = s.cash, gain = s.shareGain || 0;
    for (const l of s.lots) { const q = quoteSell(l, price(l.coin), gain); sum += q.get; if (ruleOf(l).offset) gain += q.gain; }
    return sum;
  }

  /** Two people who began the same day with the same money: one bought Bitcoin and never touched it, one used an FD. */
  function twins(s, btcInr, now) {
    let btc = s.start;
    if (s.startUsd) { const q = quoteBuy(s.start, s.startUsd * s.startRate); btc = quoteSell({ ...q, paid: s.start }, btcInr).get; }
    return { btc, fd: s.start * (1 + FD * (now - s.startedAt) / (365 * 864e5)) };
  }

  /** n pretend traders make your same trades (coin, money, holding time) at random moments. Returns {beat: share you beat, typical}.
      closes(trade) -> prices at even steps; steps(trade) -> how many steps it was held. */
  function luck(trades, closes, steps, n = 1000, rnd = Math.random) {
    const mine = trades.reduce((a, t) => a + t.keep, 0), sums = [];
    for (let i = 0; i < n; i++) {
      let sum = 0, gain = 0; // share losses reduce later tax, as they do for the person
      for (const t of trades) {
        const c = closes(t), k = Math.min(Math.max(1, steps(t)), c.length - 1), at = Math.floor(rnd() * (c.length - k));
        const q = quoteBuy(t.paid, c[at], t.m, t.side);
        if (q.qty > 0) { const x = quoteSell({ ...q, paid: q.amount }, c[at + k], gain); sum += x.keep; if (ruleOf(q).offset) gain += x.gain; }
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
    const revenge = all.filter((b) => c.some((x) => x.keep < -0.01 * s.start && x.id !== b.id && b.buyAt >= x.sellAt && b.buyAt - x.sellAt < 30 * 6e4));
    if (revenge.length) {
      const times = buys.filter((b) => revenge.some((t) => same(t, b))).length;
      const over = revenge.filter((t) => t.sellAt), r = over.reduce((a, t) => a + t.keep, 0);
      add(false, "Buying again right after a loss", `You did this ${times === 1 ? "once" : times + " times"}, within 30 minutes. ${!over.length ? "That's called revenge trading, and it's how small losses grow." : r < 0 ? `Those trades lost ${rs(r)} more.` : "It went fine this time, but it's called revenge trading for a reason."}`);
    }
    const perDay = {};
    buys.forEach((t) => { const d = new Date(t.buyAt).toDateString(); perDay[d] = (perDay[d] || 0) + 1; });
    const busiest = Math.max(0, ...Object.values(perDay));
    if (busiest > 5) add(false, "Too many trades in a day", `Your busiest day had ${busiest} buys. Every one pays fees, win or lose.`);
    if (c.length >= 3) {
      const fees = c.reduce((a, t) => a + t.buyFee + t.sellFee, 0), tax = c.reduce((a, t) => a + t.tax, 0), keep = c.reduce((a, t) => a + t.keep, 0);
      const before = keep + fees + tax;
      if (before > 0 && keep < 0) add(false, "Costs ate your profit", `Your trades made ${rs(before)}, but fees took ${rs(fees)} and tax ${rs(tax)}. You ended ${rs(keep)} down.`);
      const w = c.filter((t) => t.keep > 0), l = c.filter((t) => t.keep <= 0), held = (a) => median(a.map((t) => t.sellAt - t.buyAt));
      if (w.length >= 2 && l.length >= 2 && held(l) > 2 * held(w)) add(false, "Holding losers, dropping winners", "You keep losing trades more than twice as long as winning ones. It's a common habit, because selling at a loss hurts. A safety sell decides for you.");
    }
    const by = {};
    c.forEach((t) => { if (t.reason) (by[t.reason] = by[t.reason] || []).push(t.keep); });
    const reasons = Object.entries(by).map(([reason, k]) => ({ reason, n: k.length, keep: k.reduce((a, b) => a + b, 0) })).sort((a, b) => b.keep - a.keep);
    return { notes: out, reasons };
  }

  /** The numbers traders look at. null: no finished trades. factor: rupees won for each rupee lost. */
  function stats(closed) {
    if (!closed.length) return null;
    const by = {}; for (const t of closed) { const k = t.of || t.id; by[k] = { keep: (by[k]?.keep || 0) + t.keep }; } // sold in parts is still one trade
    const trades = Object.values(by), sum = (a) => a.reduce((x, t) => x + t.keep, 0), w = trades.filter((t) => t.keep > 0), l = trades.filter((t) => t.keep <= 0);
    let run = 0, top = 0, fall = 0;
    for (const t of [...closed].sort((a, b) => a.sellAt - b.sellAt)) { run += t.keep; top = Math.max(top, run); fall = Math.max(fall, top - run); }
    return { n: trades.length, won: w.length, win: w.length ? sum(w) / w.length : 0, loss: l.length ? sum(l) / l.length : 0, factor: l.length && sum(l) ? sum(w) / -sum(l) : null, costs: closed.reduce((a, t) => a + t.buyFee + t.sellFee, 0), fall };
  }

  // ------------------------------------------------------------------ league, streak and badges
  const WEEK = 7 * DAY, IST = 5.5 * 36e5;
  /** This week so far, for the person and for Bitcoin. w.base: the person's result before "Start again". */
  const weekResult = (w, gain, btcUsd) => ({ pct: (w.base || 0) + (gain - w.gain) / w.worth, btc: btcUsd / w.btcUsd - 1 });
  /** Monday 00:00 in India, for the week that holds `now`. */
  const weekStart = (now) => Math.floor((now + IST + 3 * DAY) / WEEK) * WEEK - 3 * DAY - IST;
  /** Rupees won or lost in everything that counts for the league. Indian shares don't: their prices are a year old, so anyone could look up what comes next. */
  const leagueGain = (s, price) => s.closed.reduce((a, t) => a + (t.m === "india" ? 0 : t.keep), 0) + s.lots.reduce((a, l) => a + (l.m === "india" ? 0 : quoteSell(l, price(l.coin)).keep), 0);

  /** The computer players' results. closes: {BTC: [hourly prices], ..., EURUSD: [...]}, all the same length; they start at index `from` (24 or more)
      and think once a day. Same fees and tax as the person. */
  function rivals(closes, from, seed) {
    const coins = Object.keys(closes).filter((c) => c !== "EURUSD"), end = closes[coins[0]].length - 1, m = (c) => (c === "EURUSD" ? "forex" : "crypto");
    const moved = (c, i) => closes[c][i] / closes[c][i - 24] - 1, best = (i, sign) => coins.reduce((a, c) => (sign * moved(c, i) > sign * moved(a, i) ? c : a));
    let x = seed >>> 0;
    const roll = (n) => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return Math.floor((x / 4294967296) * n); };
    const play = (pick) => {
      let money = 10000, held = null;
      const sellAt = (i) => { if (held) money = quoteSell(held, closes[held.coin][i]).get; held = null; };
      for (let i = from; i < end || i === from; i += 24) { // the first buy always happens, so its cost shows at once
        const want = pick(i);
        if (held && held.coin === want) continue;
        sellAt(i);
        if (want) held = { ...quoteBuy(money, closes[want][i], m(want)), coin: want, paid: money };
      }
      sellAt(end);
      return money / 10000 - 1;
    };
    return [
      ...(closes.BTC ? [["Bitcoin holder", "Buys Bitcoin on day one and never looks", play(() => "BTC")]] : []),
      ...(closes.EURUSD ? [["Euro holder", "Buys euros on day one and never looks", play(() => "EURUSD")]] : []),
      ["Winner chaser", "Every day, jumps to yesterday's biggest riser", play((i) => best(i, 1))],
      ["Dip buyer", "Every day, jumps to yesterday's biggest faller", play((i) => best(i, -1))],
      ["Coin flipper", "Every day, picks at random or stays out", play(() => [...coins, null][roll(coins.length + 1)])],
      ["Sleepy saver", "Leaves it in a fixed deposit", (FD * (end - from)) / (24 * 365)],
    ];
  }

  /** Days in a row with a daily chart played, still alive if today's isn't played yet. */
  function streak(rounds, today) {
    const days = new Set(rounds.map((r) => r.daily).filter(Boolean));
    let n = 0;
    for (let d = days.has(today) ? today : today - 1; days.has(d); d--) n++;
    return n;
  }

  /** Badges reward good habits, never the number of trades. Worked out from what the person did. */
  function badges(s, today) {
    const all = [...s.closed, ...s.lots], buys = all.filter((t, i) => all.findIndex((x) => x.buyAt === t.buyAt && x.coin === t.coin) === i);
    const b = (id, name, text, have, need) => ({ id, name, text, have: Math.min(have, need), need, got: have >= need });
    return [
      b("first", "First step", "Buy anything once", buys.length, 1),
      b("net", "Safety net", "Use a safety sell on 5 buys", buys.filter((t) => t.stopUsd).length, 5),
      b("small", "Small bites", "Make 5 buys, each under a fifth of your money", buys.filter((t) => t.share < 0.2).length, 5),
      b("world", "World traveller", "Buy in two different markets", new Set(buys.map((t) => t.m || "crypto")).size, 2),
      b("calm", "Calm hands", "Hold something for a week", Math.floor(Math.max(0, ...all.map((t) => (t.sellAt || s.seenAt || t.buyAt) - t.buyAt)) / DAY), 7),
      b("past", "Time traveller", "Beat simply holding in 5 replays", s.rounds.filter((r) => r.keep > r.hold).length, 5),
      b("streak", "Seven in a row", "Play the daily chart 7 days running", Math.max(s.bestStreak || 0, streak(s.rounds, today)), 7),
      b("btc", "Beat Bitcoin", "End a league week ahead of the Bitcoin holder", (s.weeks || []).filter((w) => w.played && w.pct > w.btc).length, 1),
    ];
  }

  root.Engine = { RULES, FD, newState, weekStart, weekResult, SHORT_END, leagueGain, rivals, streak, badges, quoteBuy, quoteSell, bill, breakEven, sizeFor, buy, place, fill, sell, autoSell, walk, stats, worth, twins, luck, wipeout, daily, SHOWN, PLAY, coach, median };
  if (typeof module !== "undefined") module.exports = root.Engine;
})(typeof window !== "undefined" ? window : globalThis);
