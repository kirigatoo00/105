import { useState, useEffect, useRef, useCallback } from "react";
import axios from "axios";
import { cn } from "@/lib/utils";
import {
  Crosshair, Shield, ShieldCheck, ShieldAlert, TrendingUp, TrendingDown, Volume2,
  VolumeX, Zap, Wifi, WifiOff, RefreshCw, AlertTriangle, Lock, Unlock,
  Activity, BarChart3, Target, ArrowUp, ArrowDown, Minus, Crown,
  FileText, AlertCircle, CheckCircle, XCircle, BookOpen, LineChart, FlaskConical,
  ShieldOff, CircleCheck, CircleAlert, Gauge, Layers
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
} from "recharts";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const WS_URL = process.env.REACT_APP_BACKEND_URL?.replace("https://", "wss://").replace("http://", "ws://");

/* ── Signal Meter ────────────────────────────────────────── */
function SignalMeter({ label, score, icon: Icon, detail }) {
  const color = score >= 75 ? "#00FF94" : score >= 50 ? "#FFD600" : score >= 25 ? "#FF8C00" : "#FF0055";
  return (
    <div className="flex items-center gap-2 py-1.5" data-testid={`meter-${label.toLowerCase().replace(/\s/g,'-')}`}>
      <Icon className="h-3.5 w-3.5 flex-shrink-0" style={{ color }} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-0.5">
          <span className="text-[10px] font-mono text-[#A1A1AA] uppercase tracking-wider">{label}</span>
          <span className="text-[10px] font-mono font-bold" style={{ color }}>{score}%</span>
        </div>
        <div className="h-1 bg-[#1c1c1e] rounded-full overflow-hidden">
          <div className="h-full rounded-full" style={{ width: `${Math.min(score, 100)}%`, backgroundColor: color, transition: "width 0.8s ease-out" }} />
        </div>
        {detail && <p className="text-[8px] text-[#555] mt-0.5 truncate">{detail}</p>}
      </div>
    </div>
  );
}

/* ── Elite Asset Card ────────────────────────────────────── */
function EliteAssetCard({ asset }) {
  const ss = asset.signal_strength || {};
  const trend = ss.trend || {};
  const vpoc = ss.volume_poc || {};
  const liq = ss.liquidity || {};
  const composite = ss.composite || 0;
  const compositeColor = composite >= 75 ? "#00FF94" : composite >= 50 ? "#FFD600" : composite >= 25 ? "#FF8C00" : "#FF0055";
  const dirIcon = trend.direction === "BULL" ? ArrowUp : trend.direction === "BEAR" ? ArrowDown : Minus;

  return (
    <div className="p-4 bg-[#0a0a0a] border border-[#1c1c1e] rounded-lg hover:border-[#00FF94]/20 transition-all duration-300"
      style={{ animation: "fadeSlideIn 0.5s ease-out both" }} data-testid={`elite-card-${asset.symbol}`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Crown className="h-4 w-4 text-[#FFD600]" />
          <span className="font-mono font-bold text-white text-lg">{asset.symbol.replace("USDT","")}</span>
          <span className="text-[#555] text-xs">/USD</span>
        </div>
        <div className="flex items-center gap-2">
          <Badge className="bg-[#00FF94]/15 text-[#00FF94] border-[#00FF94]/30 text-[10px]">
            <ShieldCheck className="h-2.5 w-2.5 mr-0.5" /> ROBUST 3/3
          </Badge>
          <span className="font-mono text-sm font-bold" style={{ color: compositeColor }}>{composite}</span>
        </div>
      </div>
      <div className="grid grid-cols-4 gap-2 mb-3 text-center">
        {[
          { label: "WR", value: `${asset.win_rate}%`, color: asset.win_rate >= 55 ? "#00FF94" : "#FFD600" },
          { label: "PF", value: asset.profit_factor?.toFixed(2), color: asset.profit_factor >= 1.7 ? "#00FF94" : "#FFD600" },
          { label: "P/L", value: `$${asset.total_pl?.toFixed(0)}`, color: asset.total_pl >= 0 ? "#00FF94" : "#FF0055" },
          { label: "Trades", value: asset.total_trades, color: "#fff" },
        ].map(m => (
          <div key={m.label}>
            <p className="text-[8px] text-[#555] font-mono uppercase">{m.label}</p>
            <p className="text-sm font-bold font-mono" style={{ color: m.color }}>{m.value}</p>
          </div>
        ))}
      </div>
      <div className="space-y-0.5">
        <SignalMeter label="Trend Alignment" score={trend.score || 0} icon={dirIcon}
          detail={`ADX ${trend.adx||0} | EMA50/200 ${trend.aligned ? "Aligned" : "Divergent"}`} />
        <SignalMeter label="POC Proximity" score={vpoc.score || 0} icon={BarChart3}
          detail={vpoc.poc_price ? `POC $${vpoc.poc_price} | ${vpoc.distance_atr?.toFixed(1)} ATR` : "No POC"} />
        <SignalMeter label="Liquidity Status" score={liq.score || 0} icon={Activity}
          detail={liq.is_hunt_zone ? liq.reasons?.[0] || "Hunt zone" : "No sweep"} />
      </div>
      <p className="text-[8px] text-[#555] mt-2 font-mono truncate">{asset.config_name}</p>
    </div>
  );
}

/* ── Smart Override Modal ────────────────────────────────── */
function OverrideModal({ override, onConfirm, onClose }) {
  const [step, setStep] = useState(1);
  const [confirming, setConfirming] = useState(false);
  if (!override) return null;

  const handleConfirm = async () => {
    setConfirming(true);
    try {
      await onConfirm(override.symbol);
      toast.success(`Override EXECUTED: ${override.direction} ${override.symbol.replace("USDT","")} at 0.5% risk`);
      onClose();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Override failed");
    }
    setConfirming(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm"
      data-testid="override-modal">
      <div className="w-full max-w-md bg-[#0a0a0a] border border-[#FF8C00]/30 rounded-lg p-6 mx-4"
        style={{ animation: "fadeSlideIn 0.3s ease-out" }}>
        <div className="flex items-center gap-2 mb-4">
          <ShieldAlert className="h-5 w-5 text-[#FF8C00]" />
          <h3 className="font-mono text-sm font-bold text-[#FF8C00] uppercase">Smart Override</h3>
        </div>

        {step === 1 && (
          <>
            <div className="bg-[#FF8C00]/5 border border-[#FF8C00]/20 rounded p-3 mb-4 text-xs font-mono text-[#FF8C00]">
              <AlertTriangle className="h-3.5 w-3.5 inline mr-1 mb-0.5" />
              Warning: Market is in Extreme Fear / BTC is Bearish. You are entering a counter-trend "Sniper" setup.
            </div>
            <div className="space-y-2 mb-4 text-xs font-mono">
              <div className="flex justify-between"><span className="text-[#555]">Symbol</span><span className="text-white font-bold">{override.symbol.replace("USDT","")}/USD</span></div>
              <div className="flex justify-between"><span className="text-[#555]">Direction</span>
                <span className={override.direction === "LONG" ? "text-[#00FF94]" : "text-[#FF0055]"}>{override.direction}</span>
              </div>
              <div className="flex justify-between"><span className="text-[#555]">Confidence</span><span className="text-[#FFD600]">{override.confidence}/10</span></div>
              <div className="flex justify-between"><span className="text-[#555]">Entry</span><span className="text-white">${override.signal_data?.entry_price}</span></div>
              <div className="flex justify-between"><span className="text-[#555]">Stop Loss</span><span className="text-[#FF0055]">${override.signal_data?.stop_loss}</span></div>
              <div className="flex justify-between"><span className="text-[#555]">Normal Risk</span><span className="text-white">{override.normal_risk_pct}%</span></div>
              <div className="flex justify-between"><span className="text-[#555]">Override Risk</span><span className="text-[#FF8C00] font-bold">{override.override_risk_pct}% (haircut)</span></div>
            </div>
            <div className="mb-3 text-[9px] font-mono text-[#555]">
              <p className="mb-1">Gate Reasons:</p>
              {override.gate_reasons?.map((r, i) => <p key={i} className="text-[#FF8C00] mb-0.5">{r}</p>)}
              <p className="mt-1">Sweep Details:</p>
              {override.sweep_details?.map((r, i) => <p key={i} className="text-[#00FF94] mb-0.5">{r}</p>)}
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={onClose} className="flex-1 text-[#555]" data-testid="override-cancel-btn">Cancel</Button>
              <Button onClick={() => setStep(2)} className="flex-1 bg-[#FF8C00]/20 text-[#FF8C00] hover:bg-[#FF8C00]/30 border border-[#FF8C00]/30"
                data-testid="override-step2-btn">Proceed to Confirm</Button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div className="bg-[#FF0055]/5 border border-[#FF0055]/20 rounded p-3 mb-4 text-xs font-mono text-[#FF0055]">
              <AlertCircle className="h-3.5 w-3.5 inline mr-1 mb-0.5" />
              Confirm 0.5% risk execution? This trade goes AGAINST the current macro trend. You accept reduced position sizing.
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setStep(1)} className="flex-1 text-[#555]">Back</Button>
              <Button onClick={handleConfirm} disabled={confirming}
                className="flex-1 bg-[#FF0055]/20 text-[#FF0055] hover:bg-[#FF0055]/30 border border-[#FF0055]/30"
                data-testid="override-confirm-btn">
                {confirming ? "Executing..." : "CONFIRM OVERRIDE"}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ── Gate Status Panel ────────────────────────────────────── */
function GateStatusPanel({ btcRegime, sentimentGate, killswitch }) {
  const btc = btcRegime || {};
  const sent = sentimentGate || {};
  const ks = killswitch || {};
  const fgValue = sent.fear_greed_value ?? 50;
  const fgColor = fgValue >= 60 ? "#00FF94" : fgValue >= 40 ? "#FFD600" : fgValue >= 20 ? "#FF8C00" : "#FF0055";
  const regimeColors = { STRONG_UPTREND: "#00FF94", BULLISH_MACRO: "#00FF94", RECOVERY: "#FFD600", NEUTRAL: "#A1A1AA", BEARISH_MACRO: "#FF8C00", STRONG_DOWNTREND: "#FF0055" };
  const btcColor = regimeColors[btc.regime] || "#555";

  return (
    <div className="p-4 bg-[#0a0a0a] border border-[#1c1c1e] rounded-lg" data-testid="gate-status-panel">
      <h3 className="text-[10px] font-mono text-[#A1A1AA] uppercase tracking-wider mb-3 flex items-center gap-1.5">
        <Shield className="h-3 w-3" /> Execution Gates
      </h3>

      {/* Kill-Switch V4.6 */}
      {ks.locked && (
        <div className="mb-3 p-2 bg-[#FF0055]/5 border border-[#FF0055]/20 rounded" data-testid="killswitch-active">
          <div className="flex items-center gap-1 text-[10px] font-mono text-[#FF0055] font-bold">
            <Lock className="h-3 w-3" /> DAILY KILL-SWITCH ACTIVE
          </div>
          <p className="text-[8px] text-[#FF0055]/70 mt-0.5">{ks.reason}</p>
        </div>
      )}
      {!ks.locked && ks.remaining_budget !== undefined && (
        <div className="mb-3 pb-3 border-b border-[#1c1c1e]">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-mono text-[#555]">DAILY DRAWDOWN</span>
            <span className="text-[10px] font-mono font-bold text-white">
              ${Math.abs(ks.current_loss_24h || 0).toFixed(0)} / ${(ks.remaining_budget + Math.abs(ks.current_loss_24h || 0)).toFixed(0)}
            </span>
          </div>
          <div className="h-1 bg-[#1c1c1e] rounded-full overflow-hidden">
            <div className="h-full rounded-full" style={{
              width: `${Math.min((ks.loss_pct || 0) / (ks.threshold_pct || 3) * 100, 100)}%`,
              backgroundColor: (ks.loss_pct || 0) > 2 ? "#FF0055" : (ks.loss_pct || 0) > 1 ? "#FF8C00" : "#00FF94",
              transition: "width 0.5s ease"
            }} />
          </div>
          <p className="text-[8px] text-[#555] mt-0.5">{ks.loss_pct?.toFixed(1) || 0}% of {ks.threshold_pct}% limit | Budget: ${ks.remaining_budget?.toFixed(0)}</p>
        </div>
      )}

      {/* BTC Gate */}
      <div className="mb-3 pb-3 border-b border-[#1c1c1e]">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] font-mono text-[#555]">BTC REGIME</span>
          <span className="text-xs font-mono font-bold" style={{ color: btcColor }}>{btc.regime || "LOADING"}</span>
        </div>
        <div className="flex items-center justify-between text-[9px] font-mono text-[#555]">
          <span>1H: {btc.details?.["1h_trend"] || "-"}</span>
          <span>4H: {btc.details?.["4h_trend"] || "-"}</span>
          <span>ADX: {btc.adx_1h || "-"}</span>
        </div>
        {btc.block_altcoin_longs && (
          <div className="mt-1 flex items-center gap-1 text-[9px] font-mono text-[#FF0055]">
            <Lock className="h-3 w-3" /> ALTCOIN LONGS BLOCKED
          </div>
        )}
        {btc.btc_price > 0 && <p className="text-[9px] font-mono text-[#555] mt-1">BTC: ${btc.btc_price?.toLocaleString()}</p>}
      </div>

      {/* Sentiment Gate */}
      <div className="mb-3 pb-3 border-b border-[#1c1c1e]">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[10px] font-mono text-[#555]">FEAR & GREED</span>
          <div className="flex items-center gap-1.5">
            <div className="w-8 h-2 bg-[#1c1c1e] rounded-full overflow-hidden">
              <div className="h-full rounded-full" style={{ width: `${fgValue}%`, backgroundColor: fgColor }} />
            </div>
            <span className="text-xs font-mono font-bold" style={{ color: fgColor }}>{fgValue}</span>
          </div>
        </div>
        <p className="text-[9px] font-mono text-[#555]">{sent.fear_greed_class}</p>
        {sent.block && (
          <div className="mt-1 flex items-center gap-1 text-[9px] font-mono text-[#FF0055]">
            <Lock className="h-3 w-3" /> ALL TRADING BLOCKED
          </div>
        )}
      </div>

      {/* Warnings */}
      {sent.reasons?.length > 0 && (
        <div>
          <p className="text-[9px] font-mono text-[#555] mb-1">WARNINGS:</p>
          {sent.reasons.map((r, i) => <p key={i} className="text-[8px] font-mono text-[#FF8C00] mb-0.5">{r}</p>)}
        </div>
      )}
    </div>
  );
}

/* ── Pending Override Card ────────────────────────────────── */
function PendingOverrideCard({ override, onOverrideClick }) {
  if (!override.eligible) return null;
  return (
    <div className="p-3 bg-[#FF8C00]/5 border border-[#FF8C00]/20 rounded-lg" data-testid={`override-card-${override.symbol}`}
      style={{ animation: "fadeSlideIn 0.4s ease-out" }}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5">
          <Crosshair className="h-3.5 w-3.5 text-[#FF8C00]" />
          <span className="font-mono font-bold text-white text-sm">{override.symbol.replace("USDT","")}</span>
          <span className={cn("text-[10px] font-mono font-bold",
            override.direction === "LONG" ? "text-[#00FF94]" : "text-[#FF0055]"
          )}>{override.direction}</span>
        </div>
        <Badge className="bg-[#FF8C00]/15 text-[#FF8C00] border-[#FF8C00]/30 text-[9px]">
          OVERRIDE READY
        </Badge>
      </div>
      <div className="grid grid-cols-3 gap-2 mb-2 text-[9px] font-mono text-center">
        <div><p className="text-[#555]">Conf</p><p className="text-[#FFD600] font-bold">{override.confidence}/10</p></div>
        <div><p className="text-[#555]">Risk</p><p className="text-[#FF8C00] font-bold">{override.override_risk_pct}%</p></div>
        <div><p className="text-[#555]">Entry</p><p className="text-white">${override.signal_data?.entry_price}</p></div>
      </div>
      <div className="text-[8px] font-mono text-[#555] mb-2">
        {override.gate_reasons?.map((r, i) => <p key={i} className="text-[#FF8C00]">{r}</p>)}
        {override.sweep_details?.map((r, i) => <p key={i} className="text-[#00FF94]">{r}</p>)}
      </div>
      <Button onClick={() => onOverrideClick(override)} size="sm"
        className="w-full bg-[#FF8C00]/10 text-[#FF8C00] hover:bg-[#FF8C00]/20 border border-[#FF8C00]/30 text-xs"
        data-testid={`override-btn-${override.symbol}`}>
        <Crosshair className="h-3 w-3 mr-1" /> Execute Smart Override
      </Button>
    </div>
  );
}

/* ── Journal Panel ────────────────────────────────────────── */
function JournalPanel({ stats }) {
  if (!stats) return null;
  const s30 = stats.period_30d || {};
  return (
    <div className="p-4 bg-[#0a0a0a] border border-[#1c1c1e] rounded-lg" data-testid="journal-panel">
      <h3 className="text-[10px] font-mono text-[#A1A1AA] uppercase tracking-wider mb-2 flex items-center gap-1.5">
        <BookOpen className="h-3 w-3" /> Execution Journal (30d)
      </h3>
      <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
        <div className="flex items-center gap-1">
          <CheckCircle className="h-3 w-3 text-[#00FF94]" />
          <span className="text-[#555]">Executed</span>
          <span className="text-[#00FF94] ml-auto font-bold">{s30.EXECUTED || 0}</span>
        </div>
        <div className="flex items-center gap-1">
          <XCircle className="h-3 w-3 text-[#FF0055]" />
          <span className="text-[#555]">Blocked</span>
          <span className="text-[#FF0055] ml-auto font-bold">{s30.BLOCKED || 0}</span>
        </div>
        <div className="flex items-center gap-1">
          <ShieldAlert className="h-3 w-3 text-[#FF8C00]" />
          <span className="text-[#555]">Overrides</span>
          <span className="text-[#FF8C00] ml-auto font-bold">{stats.override_count_30d || 0}</span>
        </div>
        <div className="flex items-center gap-1">
          <Lock className="h-3 w-3 text-[#FF0055]" />
          <span className="text-[#555]">Kill-Switch</span>
          <span className="text-[#FF0055] ml-auto font-bold">{stats.killswitch_count_30d || 0}</span>
        </div>
      </div>
      <div className="mt-2 pt-2 border-t border-[#1c1c1e] flex items-center justify-between text-[9px] font-mono text-[#555]">
        <span>Total: {stats.total_decisions_30d || 0}</span>
        <span>Exec Rate: <span className="text-white">{stats.execution_rate_30d || 0}%</span></span>
        <span>Block Rate: <span className="text-[#FF8C00]">{stats.block_rate_30d || 0}%</span></span>
      </div>
    </div>
  );
}

/* ── Live Signal Feed ────────────────────────────────────── */
function LiveSignalFeed({ signals, wsConnected }) {
  return (
    <div className="p-4 bg-[#0a0a0a] border border-[#1c1c1e] rounded-lg" data-testid="war-room-signal-feed">
      <div className="flex items-center gap-1.5 mb-2">
        <Zap className="h-3 w-3 text-[#FF6B00]" />
        <span className="text-[10px] font-mono text-[#FF6B00] uppercase tracking-wider">Sniper Entries</span>
        <span className={cn("ml-auto text-[9px] font-mono flex items-center gap-1", wsConnected ? "text-[#00FF94]" : "text-[#555]")}>
          {wsConnected ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
          {wsConnected ? "LIVE" : "OFFLINE"}
        </span>
      </div>
      {(!signals || signals.length === 0) ? (
        <p className="text-[10px] text-[#555] text-center py-3 font-mono">Waiting for signals...</p>
      ) : (
        <div className="space-y-1.5">
          {signals.slice(0, 5).map((sig, idx) => (
            <div key={idx} className="flex items-center gap-2 text-[10px] font-mono p-1.5 bg-[#111] rounded"
              style={{ animation: `signalSlideIn 0.3s ease-out ${idx * 0.1}s both` }}>
              <span className={cn("w-12 text-center px-1 py-0.5 rounded-[2px] font-bold text-[9px]",
                sig.direction === "LONG" ? "bg-[#00FF94]/10 text-[#00FF94]" :
                sig.direction === "SHORT" ? "bg-[#FF0055]/10 text-[#FF0055]" : "bg-[#555]/10 text-[#555]"
              )}>{sig._event === "trade_closed" ? (sig.pnl >= 0 ? "WIN" : "LOSS") : (sig.direction || "SIG")}</span>
              <span className="text-white font-bold">{(sig.symbol || "").replace("USDT", "")}</span>
              {sig.entry_price && <span className="text-[#555]">${typeof sig.entry_price === 'number' ? sig.entry_price.toFixed(2) : sig.entry_price}</span>}
              {sig.confidence && <span className="text-[#FFD600]">{sig.confidence}/10</span>}
              {sig.timestamp && <span className="text-[#333] ml-auto">{new Date(sig.timestamp).toLocaleTimeString()}</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── V4.7: Edge Audit Panel ────────────────────────────────── */
function EdgeAuditPanel({ audit }) {
  if (!audit) return null;
  const pctColor = audit.profitable_pct >= 10 ? "#00FF94" : audit.profitable_pct >= 5 ? "#FFD600" : "#FF8C00";
  const pfColor = audit.avg_profit_factor_robust >= 1.7 ? "#00FF94" : audit.avg_profit_factor_robust >= 1.5 ? "#FFD600" : "#FF8C00";
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-4 py-2.5 bg-[#0a0a0a] border border-[#1c1c1e] rounded text-[10px] font-mono" data-testid="edge-audit-panel">
      <div className="flex items-center gap-1.5">
        <FlaskConical className="h-3.5 w-3.5 text-[#A78BFA]" />
        <span className="text-[#A78BFA] uppercase tracking-wider font-bold">Edge Audit</span>
      </div>
      <div className="h-3 w-px bg-[#1c1c1e]" />
      <div>
        <span className="text-[#555]">Configs: </span>
        <span className="text-white font-bold">{audit.total_configs_tested?.toLocaleString()}</span>
      </div>
      <div>
        <span className="text-[#555]">Profitable: </span>
        <span style={{ color: pctColor }} className="font-bold">{audit.profitable_configs}</span>
        <span className="text-[#555]"> / {audit.total_results_evaluated} </span>
        <span style={{ color: pctColor }} className="font-bold">({audit.profitable_pct}%)</span>
      </div>
      <div>
        <span className="text-[#555]">Robust Avg PF: </span>
        <span style={{ color: pfColor }} className="font-bold">{audit.avg_profit_factor_robust || "N/A"}</span>
      </div>
      <div>
        <span className="text-[#555]">Active ROBUST: </span>
        <span className="text-white font-bold">{audit.active_robust_count}</span>
      </div>
      {audit.v47_freq_boost_total > 0 && (
        <div>
          <span className="text-[#555]">V4.7 Freq: </span>
          <span className="text-[#00BFFF] font-bold">{audit.v47_freq_boost_passed}/{audit.v47_freq_boost_total}</span>
        </div>
      )}
      {audit.last_optimization && (
        <span className="text-[#333] ml-auto">
          Run #{audit.run_count} | {new Date(audit.last_optimization).toLocaleTimeString()}
        </span>
      )}
    </div>
  );
}

/* ── V4.7: Safety Verification Panel ──────────────────────── */
function SafetyVerificationPanel({ safety }) {
  if (!safety) return null;
  const checks = [
    {
      label: "Smart Override",
      status: safety.smart_override?.compliant,
      detail: `Conf > ${safety.smart_override?.min_confidence} + Sweep + ${safety.smart_override?.risk_reduction}`,
      icon: ShieldAlert,
    },
    {
      label: "Daily Kill-Switch",
      status: safety.daily_killswitch?.compliant,
      detail: `${safety.daily_killswitch?.threshold_pct}% max | ${safety.daily_killswitch?.status}`,
      icon: Lock,
    },
    {
      label: "SL Standard",
      status: safety.stop_loss_standard?.compliant,
      detail: safety.stop_loss_standard?.status,
      icon: Target,
    },
    {
      label: "V4.7 Safety Gate",
      status: safety.v47_safety_gate?.compliant,
      detail: "sig<=3.0: PF>1.7 + DD<15%",
      icon: Layers,
    },
    {
      label: "Stability Scoring",
      status: safety.v471_stability_scoring?.compliant,
      detail: "val_PF*(1-|train-val|)",
      icon: Activity,
    },
    {
      label: "Regime Layer",
      status: safety.v471_regime_layer?.compliant,
      detail: "T=norm|R=+1.5|HV=0.5x",
      icon: BarChart3,
    },
    {
      label: "ATR Sizing",
      status: safety.v471_atr_adaptive_sizing?.compliant,
      detail: "ATR>3%:0.7x|2-3%:0.85x",
      icon: TrendingDown,
    },
    {
      label: "ML Filter",
      status: safety.v471_ml_confidence_filter?.compliant,
      detail: safety.v471_ml_confidence_filter?.status || "STANDBY",
      icon: Zap,
    },
  ];

  return (
    <div className="p-4 bg-[#0a0a0a] border border-[#1c1c1e] rounded-lg" data-testid="safety-verification-panel">
      <h3 className="text-[10px] font-mono text-[#A1A1AA] uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
        <Gauge className="h-3 w-3" /> Safety Verification (P2)
      </h3>
      <div className="space-y-2">
        {checks.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="flex items-center gap-2 text-[10px] font-mono">
              {c.status ? (
                <CircleCheck className="h-3.5 w-3.5 text-[#00FF94] flex-shrink-0" />
              ) : (
                <CircleAlert className="h-3.5 w-3.5 text-[#FF0055] flex-shrink-0" />
              )}
              <Icon className="h-3 w-3 text-[#555] flex-shrink-0" />
              <span className="text-[#A1A1AA]">{c.label}</span>
              <span className="text-[#555] ml-auto text-[8px] max-w-[120px] truncate">{c.detail}</span>
            </div>
          );
        })}
      </div>
      {safety.all_systems_compliant && (
        <div className="mt-2.5 pt-2 border-t border-[#1c1c1e] flex items-center gap-1.5 text-[9px] font-mono text-[#00FF94]">
          <ShieldCheck className="h-3 w-3" />
          <span className="font-bold uppercase">All Systems Compliant</span>
          {safety.code_freeze_ready && <span className="text-[#555] ml-auto">CODE FREEZE READY</span>}
        </div>
      )}
    </div>
  );
}

/* ── V4.7: Custom Dot for Equity Curve ────────────────────── */
function EquityDot({ cx, cy, payload }) {
  if (!cx || !cy || !payload) return null;
  const t = payload.event_type;
  if (t === "start") return null;
  const colors = { executed: "#00FF94", blocked: "#FF0055", overridden: "#FF8C00", baseline: "#00BFFF" };
  const c = colors[t] || "#555";
  const r = t === "blocked" ? 3 : t === "baseline" ? 2.5 : 4;
  return <circle cx={cx} cy={cy} r={r} fill={c} stroke={c} strokeWidth={1} opacity={t === "baseline" ? 0.6 : 0.9} />;
}

/* ── V4.7: Equity Curve Tooltip ───────────────────────────── */
function EquityCurveTooltip({ active, payload }) {
  if (!active || !payload?.[0]) return null;
  const d = payload[0].payload;
  const typeLabels = { executed: "EXECUTED", blocked: "BLOCKED", overridden: "OVERRIDDEN", start: "START", baseline: "BACKTEST BASELINE" };
  const typeColors = { executed: "#00FF94", blocked: "#FF0055", overridden: "#FF8C00", start: "#A1A1AA", baseline: "#00BFFF" };
  return (
    <div className="bg-[#111] border border-[#1c1c1e] rounded p-2 text-[9px] font-mono shadow-xl">
      <p className="text-[#555] mb-1">{d.timestamp ? new Date(d.timestamp).toLocaleString() : ""}</p>
      <p className="text-white font-bold">${d.balance?.toFixed(2)}</p>
      {d.symbol && <p className="text-[#A1A1AA]">{d.symbol.replace("USDT","")}</p>}
      <p style={{ color: typeColors[d.event_type] || "#555" }}>{typeLabels[d.event_type] || d.event_type}</p>
      {d.pnl !== 0 && (
        <p className={d.pnl >= 0 ? "text-[#00FF94]" : "text-[#FF0055]"}>
          {d.pnl >= 0 ? "+" : ""}${d.pnl?.toFixed(2)}
        </p>
      )}
    </div>
  );
}

/* ── V4.7: Equity Curve Chart ─────────────────────────────── */
function EquityCurveChart({ equityCurve }) {
  if (!equityCurve) return null;
  const pts = equityCurve.data_points || [];
  const isBaseline = equityCurve.is_baseline;
  const hasTrades = pts.some(p => p.event_type !== "start" && p.event_type !== "blocked");
  const hasAnyCurve = hasTrades || isBaseline;
  const startBal = equityCurve.starting_balance || 1000;
  const curBal = equityCurve.current_balance || startBal;
  const totalPnl = equityCurve.total_pnl || 0;
  const pnlColor = totalPnl >= 0 ? "#00FF94" : "#FF0055";
  const lineColor = isBaseline ? "#00BFFF" : (totalPnl >= 0 ? "#00FF94" : "#FF0055");
  const gradientId = isBaseline ? "eqGradBlue" : (totalPnl >= 0 ? "eqGradGreen" : "eqGradRed");

  // Count markers
  const executed = pts.filter(p => p.event_type === "executed").length;
  const blocked = pts.filter(p => p.event_type === "blocked").length;
  const overridden = pts.filter(p => p.event_type === "overridden").length;
  const baselinePts = pts.filter(p => p.event_type === "baseline").length;

  return (
    <div className="p-4 bg-[#0a0a0a] border border-[#1c1c1e] rounded-lg" data-testid="equity-curve-chart">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <LineChart className="h-4 w-4 text-[#A78BFA]" />
          <h3 className="text-xs font-mono font-bold text-white uppercase tracking-wider">Equity Curve</h3>
          {isBaseline && (
            <Badge className="bg-[#00BFFF]/10 text-[#00BFFF] border-[#00BFFF]/30 text-[8px]">
              BACKTEST BASELINE
            </Badge>
          )}
          <span className="text-[8px] text-[#555] font-mono">V4.7</span>
        </div>
        <div className="flex items-center gap-3 text-[9px] font-mono">
          <span style={{ color: pnlColor }} className="font-bold">${curBal.toFixed(2)}</span>
          <span style={{ color: pnlColor }}>({totalPnl >= 0 ? "+" : ""}{totalPnl.toFixed(2)}) <span className="font-bold">({(equityCurve.total_pnl_pct || 0) >= 0 ? "+" : ""}{(equityCurve.total_pnl_pct || 0).toFixed(2)}%)</span></span>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mb-2 text-[8px] font-mono">
        {executed > 0 && (
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-[#00FF94]" />
            <span className="text-[#555]">Executed ({executed})</span>
          </div>
        )}
        {blocked > 0 && (
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-[#FF0055]" />
            <span className="text-[#555]">Blocked ({blocked})</span>
          </div>
        )}
        {overridden > 0 && (
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-[#FF8C00]" />
            <span className="text-[#555]">Overridden ({overridden})</span>
          </div>
        )}
        {isBaseline && baselinePts > 0 && (
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-[#00BFFF]" />
            <span className="text-[#555]">Baseline ({baselinePts})</span>
          </div>
        )}
      </div>

      {isBaseline && equityCurve.baseline_source && (
        <div className="mb-2 px-2 py-1 bg-[#00BFFF]/5 border border-[#00BFFF]/15 rounded text-[8px] font-mono text-[#00BFFF]">
          Simulated from best backtest: {equityCurve.baseline_source.replace("USDT","")} | Live data replaces this after first trade
        </div>
      )}

      {!hasAnyCurve ? (
        <div className="text-center py-10 text-[#555]">
          <LineChart className="h-8 w-8 mx-auto mb-2 text-[#333]" />
          <p className="text-xs font-mono">No trades yet -- equity curve begins with first execution</p>
          <p className="text-[10px] font-mono text-[#333] mt-1">{blocked} blocked signals recorded</p>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={pts} margin={{ top: 5, right: 5, bottom: 5, left: 5 }}>
            <defs>
              <linearGradient id="eqGradGreen" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#00FF94" stopOpacity={0.15} />
                <stop offset="100%" stopColor="#00FF94" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="eqGradRed" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FF0055" stopOpacity={0.15} />
                <stop offset="100%" stopColor="#FF0055" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="eqGradBlue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#00BFFF" stopOpacity={0.12} />
                <stop offset="100%" stopColor="#00BFFF" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="timestamp" hide />
            <YAxis domain={["auto", "auto"]} hide />
            <Tooltip content={<EquityCurveTooltip />} />
            <Area
              type="monotone" dataKey="balance" stroke={lineColor} strokeWidth={2}
              fill={`url(#${gradientId})`} dot={<EquityDot />} isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}

/* ── V4.7.1: Daily Digest Panel ───────────────────────────── */
function DailyDigestPanel({ digest }) {
  if (!digest) return null;
  const pnlColor = digest.net_pnl >= 0 ? "#00FF94" : "#FF0055";
  return (
    <div className="p-4 bg-[#0a0a0a] border border-[#1c1c1e] rounded-lg" data-testid="daily-digest-panel">
      <h3 className="text-[10px] font-mono text-[#A1A1AA] uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
        <FileText className="h-3 w-3" /> Daily Digest (24h)
      </h3>

      {/* P&L Summary */}
      <div className="flex items-center justify-between mb-2 pb-2 border-b border-[#1c1c1e]">
        <span className="text-[10px] font-mono text-[#555]">NET P/L</span>
        <span className="text-sm font-mono font-bold" style={{ color: pnlColor }}>
          {digest.net_pnl >= 0 ? "+" : ""}${digest.net_pnl?.toFixed(2)}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-1.5 text-[9px] font-mono mb-2">
        <div className="flex items-center justify-between">
          <span className="text-[#555]">Executed</span>
          <span className="text-[#00FF94] font-bold">{digest.executed_trades}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[#555]">Win Rate</span>
          <span className="text-white font-bold">{digest.win_rate_24h}%</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[#555]">Evaluated</span>
          <span className="text-white">{digest.total_signals_evaluated}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[#555]">Blocked</span>
          <span className="text-[#FF8C00]">{digest.signals_blocked}</span>
        </div>
      </div>

      {/* Kill-switch status */}
      <div className="flex items-center justify-between mb-2 text-[9px] font-mono">
        <span className="text-[#555]">Kill-Switch</span>
        {digest.killswitch?.locked ? (
          <span className="text-[#FF0055] font-bold flex items-center gap-0.5"><Lock className="h-2.5 w-2.5" /> TRIGGERED</span>
        ) : (
          <span className="text-[#00FF94]">{digest.killswitch?.loss_pct?.toFixed(1)}% / {digest.killswitch?.threshold_pct}%</span>
        )}
      </div>

      {/* Best/Worst */}
      {digest.top_asset && (
        <div className="flex items-center justify-between text-[9px] font-mono">
          <span className="text-[#555]">Top Asset</span>
          <span className="text-[#00FF94] font-bold">{digest.top_asset.symbol} +${digest.top_asset.pnl?.toFixed(2)}</span>
        </div>
      )}
      {digest.worst_asset && digest.worst_asset.pnl < 0 && (
        <div className="flex items-center justify-between text-[9px] font-mono">
          <span className="text-[#555]">Worst Asset</span>
          <span className="text-[#FF0055]">{digest.worst_asset.symbol} ${digest.worst_asset.pnl?.toFixed(2)}</span>
        </div>
      )}

      {/* Regime Distribution */}
      {digest.regime_distribution && Object.keys(digest.regime_distribution).length > 0 && (
        <div className="mt-2 pt-2 border-t border-[#1c1c1e]">
          <p className="text-[8px] font-mono text-[#555] mb-1">REGIME DISTRIBUTION</p>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(digest.regime_distribution).map(([regime, count]) => {
              const colors = { TREND: "#00FF94", RANGE: "#FFD600", HIGH_VOLATILITY: "#FF8C00", LOW_VOLATILITY: "#00BFFF", UNKNOWN: "#555" };
              return (
                <span key={regime} className="px-1.5 py-0.5 rounded text-[8px] font-mono font-bold" style={{
                  backgroundColor: `${colors[regime] || "#555"}10`, color: colors[regime] || "#555",
                  border: `1px solid ${colors[regime] || "#555"}30`,
                }}>{regime}: {count}</span>
              );
            })}
          </div>
        </div>
      )}

      {/* Gate Block Breakdown */}
      {digest.gate_block_breakdown && Object.keys(digest.gate_block_breakdown).length > 0 && (
        <div className="mt-2 pt-2 border-t border-[#1c1c1e]">
          <p className="text-[8px] font-mono text-[#555] mb-1">BLOCK REASONS</p>
          {Object.entries(digest.gate_block_breakdown).slice(0, 5).map(([reason, count]) => (
            <div key={reason} className="flex items-center justify-between text-[8px] font-mono mb-0.5">
              <span className="text-[#FF8C00] truncate max-w-[130px]">{reason}</span>
              <span className="text-[#555]">{count}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── V4.7.1: Decision Log Panel ───────────────────────────── */
function DecisionLogPanel({ decisionLog }) {
  if (!decisionLog) return null;
  const stats = decisionLog.stats || {};
  const logs = (decisionLog.logs || []).slice(0, 8);
  return (
    <div className="p-4 bg-[#0a0a0a] border border-[#1c1c1e] rounded-lg" data-testid="decision-log-panel">
      <h3 className="text-[10px] font-mono text-[#A1A1AA] uppercase tracking-wider mb-2 flex items-center gap-1.5">
        <Activity className="h-3 w-3" /> Decision Log
        <span className="text-[#555] ml-auto">{stats.total_evaluations || 0} total</span>
      </h3>

      {/* Stats bar */}
      <div className="flex items-center gap-3 mb-2 text-[9px] font-mono">
        <span className="text-[#00FF94]">{stats.executed || 0} exec</span>
        <span className="text-[#FF0055]">{stats.blocked || 0} blocked</span>
        <span className="text-[#555]">{stats.execution_rate || 0}% rate</span>
      </div>

      {/* Recent entries */}
      <div className="space-y-1">
        {logs.map((log, i) => (
          <div key={i} className="flex items-center gap-1.5 text-[8px] font-mono p-1 bg-[#111] rounded">
            <span className={cn("w-1.5 h-1.5 rounded-full flex-shrink-0",
              log.trade_action === "executed" ? "bg-[#00FF94]" : "bg-[#FF0055]"
            )} />
            <span className="text-white font-bold w-8">{(log.asset || "").replace("USDT","")}</span>
            <span className="text-[#555] truncate flex-1">{log.block_reason || "passed"}</span>
            <span className={cn("px-1 py-0.5 rounded-[2px] text-[7px]", {
              "bg-[#00FF94]/10 text-[#00FF94]": log.detected_regime === "TREND",
              "bg-[#FFD600]/10 text-[#FFD600]": log.detected_regime === "RANGE",
              "bg-[#FF8C00]/10 text-[#FF8C00]": log.detected_regime === "HIGH_VOLATILITY",
              "bg-[#00BFFF]/10 text-[#00BFFF]": log.detected_regime === "LOW_VOLATILITY",
              "bg-[#555]/10 text-[#555]": !["TREND","RANGE","HIGH_VOLATILITY","LOW_VOLATILITY"].includes(log.detected_regime),
            })}>{log.detected_regime?.slice(0, 5) || "?"}</span>
            <span className="text-[#333]">{log.timestamp ? new Date(log.timestamp).toLocaleTimeString() : ""}</span>
          </div>
        ))}
      </div>

      {/* Regime distribution */}
      {decisionLog.regime_distribution?.length > 0 && (
        <div className="mt-2 pt-1.5 border-t border-[#1c1c1e] flex flex-wrap gap-1.5">
          {decisionLog.regime_distribution.map(r => {
            const colors = { TREND: "#00FF94", RANGE: "#FFD600", HIGH_VOLATILITY: "#FF8C00", LOW_VOLATILITY: "#00BFFF" };
            return (
              <span key={r.regime} className="text-[8px] font-mono" style={{ color: colors[r.regime] || "#555" }}>
                {r.regime}: {r.count}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ── MAIN WAR ROOM COMPONENT ────────────────────────────── */
export default function WarRoom() {
  const [data, setData] = useState(null);
  const [equityCurve, setEquityCurve] = useState(null);
  const [safety, setSafety] = useState(null);
  const [dailyDigest, setDailyDigest] = useState(null);
  const [decisionLog, setDecisionLog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [wsConnected, setWsConnected] = useState(false);
  const [liveSignals, setLiveSignals] = useState([]);
  const [soundEnabled, setSoundEnabled] = useState(() => localStorage.getItem("smi-sound-enabled") === "true");
  const [selectedOverride, setSelectedOverride] = useState(null);
  const wsRef = useRef(null);
  const audioRef = useRef(null);

  const fetchWarRoom = useCallback(async () => {
    const warP = axios.get(`${API}/war-room`).then(r => setData(r.data)).catch(() => {});
    const eqP = axios.get(`${API}/war-room/equity-curve`).then(r => setEquityCurve(r.data)).catch(() => {});
    const safeP = axios.get(`${API}/war-room/safety-verification`).then(r => setSafety(r.data)).catch(() => {});
    const digestP = axios.get(`${API}/war-room/daily-digest`).then(r => setDailyDigest(r.data)).catch(() => {});
    const logP = axios.get(`${API}/war-room/decision-log?limit=20`).then(r => setDecisionLog(r.data)).catch(() => {});
    await Promise.allSettled([warP, eqP, safeP, digestP, logP]);
    setLoading(false);
  }, []);

  const playChime = useCallback(() => {
    try {
      if (!audioRef.current) audioRef.current = new (window.AudioContext || window.webkitAudioContext)();
      const ctx = audioRef.current; const now = ctx.currentTime;
      [880, 1108.73, 1318.51].forEach((freq, i) => {
        const osc = ctx.createOscillator(); const gain = ctx.createGain();
        osc.type = "sine"; osc.frequency.value = freq;
        gain.gain.setValueAtTime(0, now + i * 0.12);
        gain.gain.linearRampToValueAtTime(0.25, now + i * 0.12 + 0.04);
        gain.gain.linearRampToValueAtTime(0, now + i * 0.12 + 0.3);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(now + i * 0.12); osc.stop(now + i * 0.12 + 0.4);
      });
    } catch (e) { /* audio */ }
  }, []);

  const executeOverride = useCallback(async (symbol) => {
    const res = await axios.post(`${API}/war-room/override`, { symbol, confirmation: "CONFIRM_OVERRIDE" });
    fetchWarRoom();
    return res.data;
  }, [fetchWarRoom]);

  useEffect(() => {
    if (!WS_URL) return;
    let reconnectTimeout;
    const connect = () => {
      try {
        const ws = new WebSocket(`${WS_URL}/ws/signals`);
        wsRef.current = ws;
        ws.onopen = () => { setWsConnected(true); const p = setInterval(() => { if (ws.readyState === WebSocket.OPEN) ws.send("ping"); }, 15000); ws._p = p; };
        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data);
            if (msg.type === "new_signal") {
              setLiveSignals(prev => [msg.data, ...prev].slice(0, 10));
              if (soundEnabled) { playChime(); toast(`SNIPER: ${msg.data.direction} ${(msg.data.symbol||"").replace("USDT","")}`, { duration: 8000 }); }
            }
            if (msg.type === "trade_opened" || msg.type === "trade_closed") setLiveSignals(prev => [{ ...msg.data, _event: msg.type }, ...prev].slice(0, 10));
            if (msg.type === "signal_history" && Array.isArray(msg.data)) setLiveSignals(msg.data.slice(0, 10));
          } catch (e) { /* parse */ }
        };
        ws.onclose = () => { setWsConnected(false); if (ws._p) clearInterval(ws._p); reconnectTimeout = setTimeout(connect, 5000); };
        ws.onerror = () => ws.close();
      } catch (e) { /* conn */ }
    };
    connect();
    return () => { clearTimeout(reconnectTimeout); if (wsRef.current) { if (wsRef.current._p) clearInterval(wsRef.current._p); wsRef.current.close(); } };
  }, [soundEnabled, playChime]);

  useEffect(() => { fetchWarRoom(); const i = setInterval(fetchWarRoom, 15000); return () => clearInterval(i); }, [fetchWarRoom]);

  const elite = data?.elite_assets || [];
  const monitoring = data?.monitoring_assets || [];
  const account = data?.account || {};
  const pending = data?.pending_overrides || [];
  const ks = data?.killswitch || {};
  const riskCfg = data?.risk_config || {};

  return (
    <div className="space-y-4" data-testid="war-room-page">
      <style>{`
        @keyframes fadeSlideIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes signalSlideIn { from { opacity: 0; transform: translateX(-12px); } to { opacity: 1; transform: translateX(0); } }
      `}</style>

      {/* Override Modal */}
      {selectedOverride && <OverrideModal override={selectedOverride} onConfirm={executeOverride} onClose={() => setSelectedOverride(null)} />}

      {/* Header */}
      <div className="smi-card p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#FF6B00]/10 rounded"><Crosshair className="h-5 w-5 text-[#FF6B00]" /></div>
            <div>
              <h1 className="font-mono text-base font-bold text-white uppercase tracking-wider flex items-center gap-2" data-testid="war-room-title">
                War Room <span className="text-[10px] text-[#FF6B00] font-normal">V4.7</span>
                <span className="text-[8px] text-[#555] font-normal ml-1">Scale &amp; Shield</span>
              </h1>
              <p className="text-[10px] text-[#555] font-mono">ROBUST 3/3 + Stability Score | ATR-Adaptive | Regime Layer | ML Filter | Decision Log</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-[9px] font-mono text-[#555]">ACCOUNT</p>
              <p className="text-sm font-mono font-bold text-white" data-testid="account-balance">${account.balance?.toLocaleString() || "0"}</p>
              <p className={cn("text-[9px] font-mono", (account.total_pnl || 0) >= 0 ? "text-[#00FF94]" : "text-[#FF0055]")} data-testid="account-pnl">
                {(account.total_pnl || 0) >= 0 ? "+" : ""}${(account.total_pnl || 0).toFixed(2)} | WR: {account.win_rate || 0}%
              </p>
            </div>
            <Button variant="ghost" size="icon" onClick={() => { const n = !soundEnabled; setSoundEnabled(n); localStorage.setItem("smi-sound-enabled", String(n)); }}
              className={cn("h-8 w-8", soundEnabled ? "text-[#00FF94]" : "text-[#555]")} data-testid="war-room-sound-toggle">
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </Button>
            <Button variant="ghost" size="icon" onClick={fetchWarRoom}
              className="h-8 w-8 text-[#A1A1AA] hover:text-[#00FF94]" data-testid="war-room-refresh">
              <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
            </Button>
          </div>
        </div>
      </div>

      {/* Risk Config Bar */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 bg-[#0a0a0a] border border-[#1c1c1e] rounded text-[9px] font-mono text-[#555]" data-testid="risk-bar">
        <span>Risk: <span className="text-white">{riskCfg.risk_per_trade || 1}%</span></span>
        <span>Override: <span className="text-[#FF8C00]">{riskCfg.override_risk || 0.5}%</span></span>
        <span>Daily Max: <span className="text-white">{riskCfg.max_daily_loss || 3}%</span></span>
        <span>Max Open: <span className="text-white">{riskCfg.max_open_trades || 3}</span></span>
        <span>F&G: <span style={{ color: (data?.sentiment_gate?.fear_greed_value || 50) < 20 ? "#FF0055" : "#FFD600" }}>
          {data?.sentiment_gate?.fear_greed_value || "-"}</span></span>
        <span>SL: <span className="text-white">ATR(14) x2.0</span></span>
        <span className="ml-auto" data-testid="gates-status-indicator">
          {ks.locked ? (
            <span className="text-[#FF0055] flex items-center gap-1"><Lock className="h-3 w-3" /> KILL-SWITCH</span>
          ) : data?.sentiment_gate?.block ? (
            <span className="text-[#FF0055] flex items-center gap-1"><Lock className="h-3 w-3" /> GATES LOCKED</span>
          ) : data?.btc_regime?.block_altcoin_longs ? (
            <span className="text-[#FF8C00] flex items-center gap-1"><AlertTriangle className="h-3 w-3" /> ALT LONGS BLOCKED</span>
          ) : (
            <span className="text-[#00FF94] flex items-center gap-1"><Unlock className="h-3 w-3" /> GATES CLEAR</span>
          )}
        </span>
      </div>

      {/* V4.7: Edge Audit Panel */}
      <EdgeAuditPanel audit={data?.edge_audit} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left: Elite + Overrides + Monitoring */}
        <div className="lg:col-span-2 space-y-4">
          {/* V4.7: Equity Curve */}
          <EquityCurveChart equityCurve={equityCurve} />
          {/* Pending Overrides V4.6 */}
          {pending.filter(o => o.eligible).length > 0 && (
            <div className="smi-card p-4" data-testid="pending-overrides-section">
              <div className="flex items-center gap-2 mb-3">
                <ShieldAlert className="h-4 w-4 text-[#FF8C00]" />
                <h2 className="text-xs font-mono font-bold text-[#FF8C00] uppercase tracking-wider">
                  Smart Overrides Available ({pending.filter(o => o.eligible).length})
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {pending.filter(o => o.eligible).map(o => (
                  <PendingOverrideCard key={o.symbol} override={o} onOverrideClick={setSelectedOverride} />
                ))}
              </div>
            </div>
          )}

          {/* Elite Setups */}
          <div className="smi-card p-4">
            <div className="flex items-center gap-2 mb-3">
              <Target className="h-4 w-4 text-[#00FF94]" />
              <h2 className="text-xs font-mono font-bold text-white uppercase tracking-wider">Elite Setups ({elite.length})</h2>
              <span className="text-[8px] text-[#555] font-mono">ROBUST 3/3 + PF &gt; 1.7</span>
            </div>
            {elite.length === 0 ? (
              <div className="text-center py-8 text-[#555]" data-testid="no-elite-assets">
                <Crosshair className="h-8 w-8 mx-auto mb-2 text-[#333]" />
                <p className="text-xs font-mono">No assets meet elite criteria yet</p>
                <p className="text-[10px] font-mono text-[#333] mt-1">Optimizer scanning {data?.edge_audit?.total_configs_tested?.toLocaleString() || "1000+"}  configurations...</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3" data-testid="elite-assets-grid">
                {elite.map(a => <EliteAssetCard key={a.symbol} asset={a} />)}
              </div>
            )}
          </div>

          {/* Monitoring */}
          {monitoring.length > 0 && (
            <div className="smi-card p-4">
              <div className="flex items-center gap-2 mb-3">
                <Activity className="h-4 w-4 text-[#FFD600]" />
                <h2 className="text-xs font-mono font-bold text-white uppercase tracking-wider">Monitoring ({monitoring.length})</h2>
              </div>
              <table className="w-full text-[10px] font-mono">
                <thead><tr className="border-b border-[#1c1c1e] text-[#555]">
                  <th className="py-1.5 text-left">Asset</th><th className="py-1.5 text-center">Status</th>
                  <th className="py-1.5 text-right">WR%</th><th className="py-1.5 text-right">PF</th>
                  <th className="py-1.5 text-right">P/L</th><th className="py-1.5 text-right">Reliability</th>
                </tr></thead>
                <tbody>
                  {monitoring.map(a => (
                    <tr key={a.symbol} className="border-b border-[#1c1c1e]/50 hover:bg-[#111]" data-testid={`monitoring-row-${a.symbol}`}>
                      <td className="py-1.5 font-bold text-white">{a.symbol.replace("USDT","")}/USD</td>
                      <td className="py-1.5 text-center"><span className={cn("px-1.5 py-0.5 rounded-[2px] text-[8px]",
                        a.is_robust ? "bg-[#00FF94]/10 text-[#00FF94]" : "bg-[#FFD600]/10 text-[#FFD600]")}>{a.status}</span></td>
                      <td className="py-1.5 text-right">{a.win_rate}%</td>
                      <td className={cn("py-1.5 text-right", a.profit_factor >= 1.5 ? "text-[#00FF94]" : "text-[#FFD600]")}>{a.profit_factor?.toFixed(2)}</td>
                      <td className={cn("py-1.5 text-right", a.total_pl >= 0 ? "text-[#00FF94]" : "text-[#FF0055]")}>${a.total_pl?.toFixed(0)}</td>
                      <td className="py-1.5 text-right">{a.reliability_score}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right Sidebar */}
        <div className="space-y-4">
          <DailyDigestPanel digest={dailyDigest} />
          <GateStatusPanel btcRegime={data?.btc_regime} sentimentGate={data?.sentiment_gate} killswitch={data?.killswitch} />
          <SafetyVerificationPanel safety={safety} />
          <DecisionLogPanel decisionLog={decisionLog} />
          <JournalPanel stats={data?.journal_stats} />
          <LiveSignalFeed signals={liveSignals} wsConnected={wsConnected} />
        </div>
      </div>
    </div>
  );
}
