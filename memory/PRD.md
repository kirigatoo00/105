# SMI V4.7 "Scale & Shield" — PRD

## Original Problem Statement
Lead Quantitative Developer role. Project: SMI V4.7 "Scale & Shield" — Final Implementation. Migrated codebase from V4.6 "The Final Shield". Mission: complete V4.7 upgrades:
1. Scalable Strategy Discovery (Frequency Boost)
2. Institutional Dashboard (War Room Upgrades)
3. Safety & Execution Verification (P2)

## Architecture
- **Backend**: FastAPI (Python) on port 8001
- **Frontend**: React + Tailwind + Recharts on port 3000
- **Database**: MongoDB (trade_journal, execution_journal, paper_positions, paper_account)
- **Market Data**: Binance API
- **Sentiment**: Alternative.me Fear & Greed Index
- **WebSocket**: Real-time signal feed at /ws/signals

## User Personas
- Single-user Quantitative Trader War Room (no auth)
- Paper trading marathon mode (30-day code freeze)

## Core Requirements (Static)
- ROBUST 3/3 walk-forward validation
- ATR(14) x 2.0 global stop-loss standard
- 3% daily kill-switch
- Smart Override: Confidence > 8.5 + Liquidation Sweep + 0.5% risk haircut
- V4.7 Safety Gate: sig <= 3.0 requires PF > 1.7 AND DD < 15%

## What's Been Implemented (V4.7 - March 10, 2026)

### P0: Scalable Strategy Discovery (Frequency Boost)
- Expanded `_build_backtest_configs()` from ~677 to 1,389 configurations
- Added V4.7 Frequency Boost configs with thresholds [2.5, 2.8, 3.0]
- Three filter types: freq_relaxed (ADX>=18, vol>=0.8x), freq_standard (ADX>=20, vol>=1.0x), freq_moderate (ADX>=22, vol>=1.0x)
- Added freq_mtf configs with multi-timeframe confirmation
- V4.7 safety gate: PF > 1.7 AND DD < 15% hard filter for all frequency configs
- Tiered selection: Sniper > Freq MTF > Freq Standard > MTF Strict > General

### P1: Institutional Dashboard (War Room Upgrades)
- **Equity Curve Chart** (Recharts): Real-time balance growth visualization
  - Green dots: Executed trades
  - Red dots: Blocked by gates
  - Orange dots: User overrides
  - Blue dots: Backtest baseline (when no real trades)
  - Fallback: Shows best backtest result as 30-day baseline until first real trade
- **Edge Audit Panel**: Header bar showing Total Configs Tested (1,389), % Profitable, Robust Avg PF, Active ROBUST count, V4.7 Freq Boost pass rate
- V4.7 branding throughout UI

### P2: Safety & Execution Verification
- **Safety Verification Panel**: 4-point compliance check visible in War Room
  - Smart Override: Confidence > 8.5 + Sweep + 0.5% risk reduction ✅
  - Daily Kill-Switch: 3% max loss ✅
  - SL Standard: ATR(14) x 2.0 ✅
  - V4.7 Safety Gate: sig<=3.0 PF>1.7 + DD<15% ✅
- "ALL SYSTEMS COMPLIANT" + "CODE FREEZE READY" status
- `/api/war-room/safety-verification` endpoint for programmatic verification

## Testing Status
- Backend: 100% (4/4 core V4.7 endpoints)
- Frontend: 93% (14/15 tests passed, minor spacing fix applied)
- Overall: 95%

## Prioritized Backlog
### P0 (Done)
- [x] Frequency Boost configs [2.5, 2.8, 3.0]
- [x] PF > 1.7 + DD < 15% filter
- [x] Equity Curve with markers

### P1 (Done)
- [x] Edge Audit header panel
- [x] Backtest baseline fallback
- [x] Safety verification panel

### P2 (Deferred - Post Code Freeze)
- [ ] Historical equity curve export
- [ ] Multi-asset equity overlay comparison
- [ ] Configurable frequency targets per asset
- [ ] Email/Telegram alerts for kill-switch triggers

## Next Tasks
1. **30-DAY CODE FREEZE** — Paper Trading Marathon begins
2. Monitor equity curve growth with real paper trades
3. After 30 days: Review frequency boost performance vs target (40-80 trades/month)
4. Evaluate if relaxed ADX configs (18, 20) maintain edge in live conditions
