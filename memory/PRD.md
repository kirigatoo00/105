# SMI V4.7.1 "Scale & Shield" — PRD (Pre-Freeze Final)

## Original Problem Statement
Lead Quantitative Developer. SMI V4.7 "Scale & Shield" + V4.7.1 Pre-Freeze Robustness. Migrated from V4.6.

## Architecture
- Backend: FastAPI (Python) port 8001 | Frontend: React+Tailwind+Recharts port 3000
- Database: MongoDB (trade_journal, execution_journal, paper_positions, paper_account, trade_decision_log)
- Market Data: Binance API | Sentiment: Alternative.me | WebSocket: /ws/signals

## What's Been Implemented

### V4.7 (March 10, 2026)
- Expanded backtest configs 677→1,389 with freq thresholds [2.5, 2.8, 3.0]
- Equity Curve (Recharts) with markers + backtest baseline fallback
- Edge Audit Panel + Safety Verification (P2)

### V4.7.1 (March 10, 2026) — Pre-Freeze
1. Walk-Forward Stability: val_PF*(1-|train_PF-val_PF|) ranking
2. Market Regime Layer: TREND=normal | RANGE=+1.5 | HIGH_VOL=0.5x
3. ATR-Adaptive Sizing: ATR>3%→0.7x | 2-3%→0.85x | <1%→1.0x
4. ML Confidence Filter: block<45% | boost>70%
5. Trade Decision Log: MongoDB observability layer
6. Daily Performance Digest: 24h summary panel

### Bug Fix (March 10, 2026)
- **Signals tab crash**: `Cannot read properties of undefined (reading 'map')`
- Root cause: Missing `/api/analysis/signals/{symbol}` endpoint returning 404 dict
- Fix: Created endpoint + Promise.allSettled + optional chaining guards + 60s cache

## Testing Status
- Iteration 1 (V4.7): 95% | Iteration 2 (V4.7.1): 99% | Iteration 3 (Signals fix): 100% FE / 91% BE

## CODE FREEZE MANIFEST
Frozen: strategy logic, thresholds, optimizer params, risk limits, position sizing, stability scoring, regime rules, ML thresholds

## Paper Trading Validation
- Phase 1: 3-day smoke test | Phase 2: 7-day stability | Phase 3: 30-day marathon
- Target: 40-80 trades/month, PF > 1.7

## Backlog (Post-Freeze)
- Weekly ML re-training | Telegram alerts | Portfolio equity overlay | Trade frequency analysis
