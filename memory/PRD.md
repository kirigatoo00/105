# SMI V4.6 "The Final Shield & Surgical Strike" — PRD

## Project Overview
Production-ready quantitative trading terminal. FastAPI + React + MongoDB. 5 assets (BTC, ETH, SOL, BNB, ARB). Walk-forward optimization with 1242+ configurations.

## Architecture
- **Backend**: FastAPI, MongoDB, Binance API, yFinance, BLS, Alternative.me F&G
- **Frontend**: React, TailwindCSS, TradingView, WebSockets (/ws/optimization, /ws/signals)
- **Database**: MongoDB (signals, positions, journal, accounts, alerts)

## Version History

### V4.4 "Sniper" — Implemented
- Sniper/Sniper_Elite backtest configs (ADX>=28/30)
- VPVR POC-ATR dynamic proximity (1 ATR), Liquidity Sweep detection
- /ws/signals WebSocket, Sparkline fallback from backtest data
- Robustness 2.0 reliability adjustment

### V4.5 "Institutional War Room" — Implemented
- BTC Correlation Gate (dual 1H+4H EMA 50/200)
- Sentiment/Macro Hard-Gate (F&G<20 blocks, FOMC/CPI schedule)
- Liquidation Proxy (+20% confidence boost)
- Smart Position Sizer (1% default risk)
- War Room UI (/war-room)

### V4.6 "The Final Shield" — Implemented (March 9, 2026)

#### 1. Smart Gate Override — IMPLEMENTED
- Override button appears ONLY when gates block AND signal has confidence > 8.5 AND liquidity sweep confirmed
- 2-step confirmation modal with explicit warning about counter-trend risk
- Automatic 0.5% risk haircut (instead of standard 1%)
- POST /api/war-room/override with "CONFIRM_OVERRIDE" code
- Pending overrides tracked in _pending_overrides dict, shown in War Room UI

#### 2. Daily Drawdown Kill-Switch — IMPLEMENTED
- 3% daily max loss threshold (rolling 24h window)
- Exceeding threshold LOCKS all trading for 24 hours
- Kill-switch status shown in War Room (progress bar, budget remaining)
- GET /api/war-room/killswitch endpoint
- KILLSWITCH_ACTIVATED event logged to execution journal

#### 3. ATR-Adaptive Stop Loss — IMPLEMENTED
- Stop Distance = ATR(14) * 2.0 (was 1.5x)
- Prevents noise stop-outs, reacts only to structural breaks
- Displayed in risk config bar as "SL: ATR x2.0"
- atr_sl_multiplier=2.0 in risk_config API response

#### 4. Persistent Execution Journal — IMPLEMENTED
- Every decision logged to MongoDB execution_journal collection
- Decision types: EXECUTED, OVERRIDDEN, BLOCKED, REJECTED, KILLSWITCH_ACTIVATED
- Context includes: gate reason, confidence, direction, BTC regime, F&G value
- 30-day analytics: execution rate, block rate, override count, killswitch count
- GET /api/war-room/journal endpoint with filtering
- Journal panel in War Room UI with real-time stats

## API Endpoints (Complete V4.6)
- `GET /api/` — Health
- `GET /api/analytics/strategy-leaderboard` — Leaderboard
- `GET /api/analytics/btc-regime` — BTC Correlation Gate
- `GET /api/analytics/sentiment-gate` — Sentiment Hard-Gate
- `GET /api/war-room` — Full War Room data
- `GET /api/war-room/killswitch` — Kill-switch status
- `GET /api/war-room/overrides` — Pending override signals
- `GET /api/war-room/journal` — Execution journal with analytics
- `POST /api/war-room/override` — Execute Smart Override
- `WS /ws/optimization` — Optimization progress
- `WS /ws/signals` — Real-time signal broadcasts

## Risk Management Stack (V4.6)
1. **BTC Correlation Gate**: Block altcoin longs in BTC downtrend
2. **Sentiment Gate**: Block all trades when F&G < 20
3. **Macro Gate**: Block around FOMC/CPI events
4. **Daily Kill-Switch**: Lock 24h after 3% daily loss
5. **Smart Position Sizer**: 1% risk, 0.5% on override
6. **ATR-Adaptive SL**: 2.0x ATR structural stops
7. **Max Open Trades**: 3 concurrent positions
8. **Max Portfolio DD**: 15% total drawdown limit

## CODEBASE LOCKED — 30-Day Paper Trade Marathon Starts
No more features. Pure algorithmic execution.

## Monitoring Checklist
- [ ] Track daily journal stats (execution rate should rise as market improves)
- [ ] Monitor kill-switch activations
- [ ] Verify override signals appear during extreme conditions
- [ ] Check if sniper configs achieve ROBUST 3/3 + PF > 1.7
- [ ] Weekly equity curve review
