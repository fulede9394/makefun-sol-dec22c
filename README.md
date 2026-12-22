# Rank-and-Trail Solana Hourly Bot

[![make.fun](https://make.fun/badge/u-bryanphan-solana-1h-bar-paper-8d67937f.svg)](https://make.fun/bounty/u-bryanphan-solana-1h-bar-paper-8d67937f)
[![rank](https://make.fun/badge/u-bryanphan-solana-1h-bar-paper-8d67937f/fulede9394/makefun-sol-dec22c/rank.svg)](https://make.fun/bounty/u-bryanphan-solana-1h-bar-paper-8d67937f)
[![reward](https://make.fun/badge/u-bryanphan-solana-1h-bar-paper-8d67937f/fulede9394/makefun-sol-dec22c/reward.svg)](https://make.fun/bounty/u-bryanphan-solana-1h-bar-paper-8d67937f)

Each hour the universe is ranked by trailing 24h return; only the top four
names with momentum above +0.8% are held, equal-weighted under the 25%
per-symbol cap. A 5.5% trailing stop from the best close since entry cuts
positions that roll over. When nothing is rising the bot holds cash, so it
is downside insurance rather than a return engine and will lag a broad rally.

Dev window (kit grade-local, process driver): net PnL -269.46 USDC on
10,000 USDC capital vs buy-and-hold baseline -869.34 USDC (margin +599.88).
46 trades, fees 109.32 USDC, max drawdown 3.93%, exposure ~23%. The dev
window fell, which flatters flat-by-default designs; no claim is made about
the final window.

Run: the harness speaks agent-fun/bars-replay/v1 on stdin/stdout.
`node main.ts` (Node 22.18+) with `vendor/makefun-bars.ts` as shipped.
Grade locally: `node cli/makefun.mjs grade-local --kit <kit> --bot . --driver process`.
