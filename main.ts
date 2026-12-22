// Rank-and-trail: each hour, rank the universe by trailing 24h return and
// hold only the strongest names that are actually rising. A trailing stop
// measured from the best close since entry cuts positions that roll over.

import { runBars, type OrderInput } from './vendor/makefun-bars.ts';

const LOOKBACK = 24;
const MAX_NAMES = 4;
const TRAIL = 0.055;
const MIN_MOMENTUM = 0.008; // a name must be clearly rising, not merely green

const history = new Map<string, number[]>();
const peakSinceEntry = new Map<string, number>();

function momentum(closes: number[]): number | null {
  if (closes.length <= LOOKBACK) return null;
  const past = closes[closes.length - 1 - LOOKBACK]!;
  const now = closes[closes.length - 1]!;
  return past > 0 ? now / past - 1 : null;
}

await runBars({
  onBatch(state, batch) {
    for (const bar of batch.bars) {
      const meta = state.symbols.get(bar.symbol);
      if (!meta) continue;
      const close = Number(bar.c) / 10 ** meta.price_scale;
      const closes = history.get(bar.symbol) ?? [];
      closes.push(close);
      if (closes.length > 144) closes.shift();
      history.set(bar.symbol, closes);
      if (state.positions.has(bar.symbol)) {
        peakSinceEntry.set(bar.symbol, Math.max(peakSinceEntry.get(bar.symbol) ?? close, close));
      }
    }
    if (state.warmingUp) return [];
    const equity = Number(state.equity);
    if (equity <= 0) return [];

    const ranked = [...history.entries()]
      .map(([symbol, closes]) => ({ symbol, mom: momentum(closes), last: closes[closes.length - 1]! }))
      .filter((r): r is { symbol: string; mom: number; last: number } => r.mom !== null && r.mom > MIN_MOMENTUM)
      .sort((a, b) => b.mom - a.mom || (a.symbol < b.symbol ? -1 : 1));
    const wanted = new Set(ranked.slice(0, MAX_NAMES).map((r) => r.symbol));

    const orders: OrderInput[] = [];
    for (const [symbol, pos] of state.positions) {
      if (pos.qty === 0n) continue;
      const closes = history.get(symbol);
      const last = closes?.[closes.length - 1];
      const peak = peakSinceEntry.get(symbol);
      const stopped = last !== undefined && peak !== undefined && last < peak * (1 - TRAIL);
      if (stopped || !wanted.has(symbol)) {
        orders.push({ side: 'sell', symbol, qty: pos.qty, max_slippage_bps: 250 });
        peakSinceEntry.delete(symbol);
      }
    }
    if (orders.length > 0) return orders;
    if (wanted.size === 0) return [];

    const slice = Math.min(0.23, 0.95 / wanted.size);
    let cash = Number(state.cash);
    for (const symbol of wanted) {
      const held = state.positions.get(symbol);
      const heldValue = held ? Number(state.value(symbol, held.qty)) : 0;
      const gap = slice * equity - heldValue;
      if (gap <= 0.04 * equity) continue;
      const spend = Math.min(gap, cash * 0.98, Number(state.weightRoom(symbol)));
      if (spend <= 0.005 * equity) continue;
      orders.push({ side: 'buy', symbol, notional_quote_units: BigInt(Math.floor(spend)), max_slippage_bps: 250 });
      cash -= spend;
    }
    return orders;
  },
});
