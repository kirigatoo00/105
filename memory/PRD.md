# SMI V4.7.1 "Scale & Shield" — PRD (Pre-Freeze Final)

## Original Problem Statement
Lead Quantitative Developer. Project: SMI V4.7 "Scale & Shield" — Final Implementation + V4.7.1 Pre-Freeze Robustness Improvements. Migrated from V4.6 "The Final Shield". 

### V4.7 Requirements (Completed)
1. Scalable Strategy Discovery: Freq Boost with [2.5, 2.8, 3.0] thresholds, PF > 1.7, DD < 15%
2. Institutional Dashboard: Equity Curve + Edge Audit Panel
3. Safety & Execution Verification: Smart Override, Kill-Switch, ATR x 2.0 SL

### V4.7.1 Requirements (Completed — Pre-Freeze)
1. Walk-Forward Stability Scoring
2. Market Regime Detection Layer
3. Volatility-Adaptive Position Sizing
4. ML Confidence Integration
5. Trade Decision Log (Observability)
6. Daily Performance Digest

## Architecture
- **Backend**: FastAPI (Python) on port 8001
- **Frontend**: React + Tailwind + Recharts on port 3000
- **Database**: MongoDB (trade_journal, execution_journal, paper_positions, paper_account, trade_decision_log)
- **Market Data**: Binance API
- **Sentiment**: Alternative.me Fear & Greed Index
- **WebSocket**: Real-time signal feed at /ws/signals

## User Personas
- Single-user Quantitative Trader War Room (no auth)
- Paper trading marathon mode (30-day code freeze)

## Core Requirements (Static — CODE FREEZE)
- ROBUST 3/3 walk-forward validation
- ATR(14) x 2.0 global stop-loss standard
- 3% daily kill-switch
- Smart Override: Confidence > 8.5 + Liquidation Sweep + 0.5% risk haircut
- V4.7 Safety Gate: sig <= 3.0 requires PF > 1.7 AND DD < 15%
- V4.7.1 Stability Score: val_PF * (1 - abs(train_PF - val_PF))
- V4.7.1 Regime Layer: TREND=normal | RANGE=+1.5 | HIGH_VOL=0.5x/block
- V4.7.1 ATR Sizing: ATR>3%=0.7x | ATR 2-3%=0.85x | ATR<1%=1.0x
- V4.7.1 ML Filter: block <45% | boost >70%

## What's Been Implemented

### V4.7 (March 10, 2026)
- Expanded backtest configs from ~677 to 1,389
- V4.7 Frequency Boost configs [2.5, 2.8, 3.0] with 3 filter tiers
- Equity Curve Chart (Recharts) with color-coded markers + backtest baseline fallback
- Edge Audit Panel in War Room header
- Safety Verification Panel (P2)

### V4.7.1 (March 10, 2026) — Pre-Freeze Robustness

**1. Walk-Forward Stability Scoring**
- Formula: `stability_score = val_PF * (1 - abs(train_PF - val_PF))`
- Optimizer ranks by (stability_score, total_pl) instead of raw total_pl
- Fields added: stability_score, train_pf, val_pf, pf_divergence

**2. Market Regime Detection Layer**
- Existing detect_market_regime() now acts as trade permission layer
- TREND → normal signal threshold
- RANGE → signal threshold +1.5 (confidence penalty)
- HIGH_VOLATILITY → 0.5x position risk OR block if confidence < 7.5
- Logging: block_reason includes regime type

**3. Volatility-Adaptive Position Sizing**
- ATR% > 3.0 → 0.7x position (reduce 30%)
- ATR% 2.0-3.0 → 0.85x position (reduce 15%)
- ATR% < 1.0 → 1.0x position (standard)
- Regime risk factor applied as separate multiplier
- All limits remain within existing safety caps (max 3% risk, 15% position)

**4. ML Confidence Integration**
- ML confidence < 45% → BLOCK signal (weak setup filter)
- ML confidence > 70% → qualifies for Smart Override boost
- ML in STANDBY until 20+ trades available for training
- predict_signal_quality() returns win_probability for logging

**5. Trade Decision Log (Observability Layer)**
- MongoDB collection: trade_decision_log
- Fields: asset, timestamp, signal_score, ml_confidence, detected_regime, trade_action, block_reason, atr_value, entry/SL/TP
- Every signal evaluation logged (executed + blocked)
- Indexed: timestamp, asset+timestamp, trade_action
- GET /api/war-room/decision-log — returns logs + stats + regime distribution

**6. Daily Performance Digest**
- GET /api/war-room/daily-digest — 24h summary
- Metrics: net P/L, executed trades, win rate, total evaluations, blocked signals
- Kill-Switch status, top/worst asset, best/worst trade
- Gate block breakdown by reason type
- Regime distribution (TREND/RANGE/HIGH_VOL/LOW_VOL)
- Frontend panel in War Room sidebar

## Testing Status
- Iteration 1 (V4.7): 95% pass — all core features functional
- Iteration 2 (V4.7.1): 99% pass — all 6 robustness enhancements working
- Backend: 100% (6/6 API endpoints)
- Frontend: 98% (13/13 core tests, 2 minor UI artifacts)

## CODE FREEZE MANIFEST
The following are now FROZEN and must not be modified:
- Strategy logic (signal generation, verdict calculation)
- Signal thresholds [2.5, 2.8, 3.0, 3.5, 4.0]
- Optimizer parameters (PF > 1.7, DD < 15%, 3/3 windows)
- Risk limits (1% per trade, 3% daily, 0.5% override)
- Position sizing formula + ATR scaling
- Walk-forward validation windows
- Stability scoring formula
- Regime permission rules
- ML filter thresholds (45% block, 70% boost)

## Paper Trading Validation Plan
- **Phase 1**: 3-day smoke test (verify trade execution flow)
- **Phase 2**: 7-day stability test (confirm regime detection + ML training)
- **Phase 3**: 30-day marathon (target: 40-80 trades/month, PF > 1.7)

## Prioritized Backlog (Post-Freeze)
### P0 (Done)
- [x] All V4.7 + V4.7.1 features implemented

### P1 (Post 30-Day Review)
- [ ] ML model re-training automation (weekly)
- [ ] Regime transition alerts (Telegram)
- [ ] Historical stability score tracking per symbol

### P2 (Future)
- [ ] Multi-timeframe regime consensus
- [ ] Portfolio-level equity curve with individual asset breakdown
- [ ] Automated trade frequency analysis report
- [ ] Telegram daily digest automation
