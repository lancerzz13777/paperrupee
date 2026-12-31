/* Tests a trading plan on past prices, and runs one on new prices with the same sums. No screen code: node test.js
   Rules look only at finished candles; the order goes in at the next candle's opening price, so nothing peeks ahead. */
(function (root) {
  "use strict";
  const E = root.Engine || require("./engine.js");
  const avg = (a, n) => { let s = 0; return a.map((x, i) => { s += x - (i >= n ? a[i - n] : 0); return i >= n - 1 ? s / n : NaN; }); };
  /** Average that gives newer candles more weight; `a` may begin with NaNs. */
  const quickAvg = (a, n) => {
    const from = a.findIndex((x) => !Number.isNaN(x)), at = from + n - 1, w = 2 / (n + 1), out = a.map(() => NaN);
    if (from < 0 || at >= a.length) return out;
    out[at] = a.slice(from, at + 1).reduce((x, y) => x + y, 0) / n;
    for (let i = at + 1; i < a.length; i++) out[i] = a[i] * w + out[i - 1] * (1 - w);
    return out;
  };
  function rsi(c, n = 14) {
    let up = 0, down = 0;
    return c.map((x, i) => {
      if (!i) return NaN;
      const d = x - c[i - 1], u = Math.max(d, 0), v = Math.max(-d, 0);
      if (i <= n) { up += u / n; down += v / n; } else { up = (up * (n - 1) + u) / n; down = (down * (n - 1) + v) / n; }
      return i < n ? NaN : up + down === 0 ? 50 : (100 * up) / (up + down);
    });
  }
  function band(c, n, side) { // the average plus or minus two typical distances from it
    const m = avg(c, n);
    return m.map((x, i) => { if (i < n - 1) return NaN; let s = 0; for (let j = i - n + 1; j <= i; j++) s += (c[j] - x) ** 2; return x + side * 2 * Math.sqrt(s / n); });
  }
  function macd(c) { const a = quickAvg(c, 12), b = quickAvg(c, 26), line = a.map((x, i) => x - b[i]); return [line, quickAvg(line, 9)]; }
  const edge = (k, i, n, key, pick) => { if (i < n) return NaN; let x = k[i - n][key]; for (let j = i - n + 1; j < i; j++) x = pick(x, k[j][key]); return x; };
  const over = (a, b) => (i) => a[i] > b[i] && a[i - 1] <= b[i - 1], under = (a, b) => (i) => a[i] < b[i] && a[i - 1] >= b[i - 1];

  // text: # is where a number goes. nums: [start value, smallest, largest]. warm: candles needed first. make(candles, closes, ...nums) -> (i) => true or false. line: what to draw on the chart
  const N = (v) => [v, 2, 200], P = (v) => [v, 0.1, 90];
  const RULES = {
    crossUp: { text: "Price crosses above its average of # candles", nums: [N(20)], warm: (n) => n + 1, make: (k, c, n) => over(c, avg(c, n)), line: (c, n) => ["Average of " + n, avg(c, n)] },
    crossDown: { text: "Price crosses below its average of # candles", nums: [N(20)], warm: (n) => n + 1, make: (k, c, n) => under(c, avg(c, n)), line: (c, n) => ["Average of " + n, avg(c, n)] },
    above: { text: "Price is above its average of # candles", nums: [N(50)], warm: (n) => n, make: (k, c, n) => { const m = avg(c, n); return (i) => c[i] > m[i]; }, line: (c, n) => ["Average of " + n, avg(c, n)] },
    below: { text: "Price is below its average of # candles", nums: [N(50)], warm: (n) => n, make: (k, c, n) => { const m = avg(c, n); return (i) => c[i] < m[i]; }, line: (c, n) => ["Average of " + n, avg(c, n)] },
    fastUp: { text: "Average of # crosses above average of #", nums: [N(10), N(50)], warm: (a, b) => Math.max(a, b) + 1, make: (k, c, a, b) => over(avg(c, a), avg(c, b)), line: (c, a, b) => ["Average of " + b, avg(c, b)] },
    fastDown: { text: "Average of # crosses below average of #", nums: [N(10), N(50)], warm: (a, b) => Math.max(a, b) + 1, make: (k, c, a, b) => under(avg(c, a), avg(c, b)), line: (c, a, b) => ["Average of " + a, avg(c, a)] },
    rsiBelow: { text: "RSI is below #", nums: [[30, 1, 99]], warm: () => 90, make: (k, c, x) => { const r = rsi(c); return (i) => r[i] < x; } },
    rsiAbove: { text: "RSI is above #", nums: [[70, 1, 99]], warm: () => 90, make: (k, c, x) => { const r = rsi(c); return (i) => r[i] > x; } },
    high: { text: "Price closes above the highest of the last # candles", nums: [N(20)], warm: (n) => n, make: (k, c, n) => (i) => c[i] > edge(k, i, n, "h", Math.max) },
    low: { text: "Price closes below the lowest of the last # candles", nums: [N(10)], warm: (n) => n, make: (k, c, n) => (i) => c[i] < edge(k, i, n, "l", Math.min) },
    fell: { text: "Price fell #% or more in # candles", nums: [P(5), [3, 1, 200]], warm: (x, n) => n, make: (k, c, x, n) => (i) => c[i] / c[i - n] - 1 <= -x / 100 },
    rose: { text: "Price rose #% or more in # candles", nums: [P(5), [3, 1, 200]], warm: (x, n) => n, make: (k, c, x, n) => (i) => c[i] / c[i - n] - 1 >= x / 100 },
    macdUp: { text: "MACD crosses above its signal line", nums: [], warm: () => 160, make: (k, c) => over(...macd(c)) },
    macdDown: { text: "MACD crosses below its signal line", nums: [], warm: () => 160, make: (k, c) => under(...macd(c)) },
    bandLow: { text: "Price closes below the lower band of # candles", nums: [N(20)], warm: (n) => n, make: (k, c, n) => { const b = band(c, n, -1); return (i) => c[i] < b[i]; }, line: (c, n) => ["Lower band", band(c, n, -1)] },
    bandHigh: { text: "Price closes above the upper band of # candles", nums: [N(20)], warm: (n) => n, make: (k, c, n) => { const b = band(c, n, 1); return (i) => c[i] > b[i]; }, line: (c, n) => ["Upper band", band(c, n, 1)] },
  };
  /** A typed number, kept inside what the rule allows. */
  const tidy = (rule, i, v) => { const [start, lo, hi] = RULES[rule].nums[i]; v = +v || start; return Math.min(hi, Math.max(lo, Number.isInteger(lo) ? Math.round(v) : v)); };
  const warm = (plan) => Math.max(1, ...[...plan.buy, ...plan.sell].map(([r, ...n]) => RULES[r].warm(...n)));
  const fresh = (money, t) => ({ t, cash: money, held: null, order: null, gain: 0, trades: [], short: false });

  /** Plays `plan` over candles that come after s.t and changes s. An unfinished last candle only fills a waiting order. Returns what the money was worth at each finished candle.
      plan: {buy: [[rule, ...numbers]], sell: [...], stop, target (in %, 0 is off), hold (candles, 0 is off)}. All buy rules must be true; one sell rule is enough. */
  function play(plan, m, k, s, now = Infinity) {
    const c = k.map((d) => d.c), of = (list) => list.map(([r, ...n]) => RULES[r].make(k, c, ...n)), buys = of(plan.buy), sells = of(plan.sell), worth = [];
    const out = (price, t, how) => {
      const h = s.held, q = E.quoteSell(h, price, s.gain);
      s.gain += q.gain; s.cash += q.get; s.held = null; s.order = null;
      s.trades.push({ m, at: h.at, out: t, bars: h.bars, paid: h.paid, buy: h.open, sell: price, keep: q.keep, how });
    };
    for (let i = 0; i < k.length; i++) {
      const d = k[i];
      if (d.t <= s.t) continue;
      if (s.order === "sell" && s.held) out(d.o, d.t, "rule");
      else if (s.order === "buy" && !s.held) {
        const q = E.quoteBuy(s.cash, d.o, m);
        if (q.qty > 0 && s.cash >= 100) { s.held = { ...q, paid: q.amount, open: d.o, at: d.t, bars: 0 }; s.cash -= q.amount; } else s.short = true;
      }
      s.order = null;
      if (d.T > now) break;
      const h = s.held, stop = h && plan.stop ? h.open * (1 - plan.stop / 100) : 0, target = h && plan.target ? h.open * (1 + plan.target / 100) : Infinity;
      if (h) {
        h.bars++;
        if (d.l <= stop) out(Math.min(d.o, stop), d.t, "safety"); // both touched in one candle: the worse one counts
        else if (d.h >= target) out(Math.max(d.o, target), d.t, "goal");
      }
      if (s.held) { if ((plan.hold && s.held.bars >= plan.hold) || sells.some((f) => f(i))) s.order = "sell"; }
      else if (!h && buys.length && buys.every((f) => f(i))) s.order = "buy";
      s.t = d.t;
      worth.push({ t: d.t, v: s.cash + (s.held ? E.quoteSell(s.held, d.c, s.gain).get : 0) });
    }
    return worth;
  }

  const fall = (v) => { let top = 0, worst = 0; for (const x of v) { top = Math.max(top, x); worst = Math.max(worst, 1 - x / top); } return worst; };
  /** The full report on finished past candles. null: not enough of them. */
  function test(plan, m, k, money = 10000) {
    const from = warm(plan);
    if (k.length < from + 30) return null;
    const s = fresh(money, k[from - 1].t), worth = play(plan, m, k, s), q = E.quoteBuy(money, k[from].o, m), open = !!s.held;
    const held = k.slice(from).map((d) => (q.qty > 0 ? money - q.amount + E.quoteSell({ ...q, paid: q.amount }, d.c).get : money));
    if (s.held) { const d = k[k.length - 1]; s.held.bars = Math.max(1, s.held.bars); const h = s.held, sale = E.quoteSell(h, d.c, s.gain); s.trades.push({ m, at: h.at, out: d.t, bars: h.bars, paid: h.paid, buy: h.open, sell: d.c, keep: sale.keep, how: "end" }); }
    const end = worth[worth.length - 1].v, v = worth.map((x) => x.v), won = s.trades.filter((t) => t.keep > 0).length;
    // the time cut in three: did it beat holding each time, or only in one lucky stretch?
    const thirds = [0, 1, 2].map((i) => { const a = Math.floor((i * v.length) / 3), b = Math.floor(((i + 1) * v.length) / 3) - 1, p = (list, first) => list[b] / (a ? list[a - 1] : first) - 1; return { from: worth[a].t, to: worth[b].t, me: p(v, money), hold: p(held, money) }; });
    return { money, end, worth, held, hold: held[held.length - 1], trades: s.trades, won, open, short: s.short, fall: fall([money, ...v]), holdFall: fall([money, ...held]), thirds, from: k[from].t, to: k[k.length - 1].T, closes: k.slice(from).map((d) => d.c) };
  }

  root.Strategy = { RULES, tidy, warm, fresh, play, test, avg, rsi, band, macd, quickAvg };
  if (typeof module !== "undefined") module.exports = root.Strategy;
})(typeof window !== "undefined" ? window : globalThis);
