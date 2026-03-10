import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { cn } from "@/lib/utils";
import {
  RefreshCw, Target, TrendingUp, BarChart3, Zap, CheckCircle,
  Clock, AlertTriangle, Activity, ChevronDown, ChevronUp, ShieldCheck,
  Download
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const WR_TARGET = 65;
const PF_TARGET = 1.7;
const DD_MAX    = 20;

function MetricRow({ label, value, target, suffix = "%", good = true, invert = false }) {
  const hitTarget = invert ? value <= target : value >= target;
  const color = !good ? "text-[#FF0055]" : hitTarget ? "text-[#00FF94]" : value >= target * 0.85 ? "text-[#FFD600]" : "text-[#A1A1AA]";
  return (
    <div className="flex justify-between items-center py-1.5 border-b border-[#1c1c1e] last:border-0">
      <span className="text-xs text-[#A1A1AA]">{label}</span>
      <div className="flex items-center gap-2">
        <span className={cn("text-sm font-mono font-semibold", color)}>
          {typeof value === "number" ? value.toFixed(value >= 100 ? 1 : 2) : value ?? "—"}{suffix}
        </span>
        {target !== undefined && (
          <span className="text-[10px] text-[#555]">/ {invert ? "max" : "≥"}{target}{suffix}</span>
        )}
      </div>
    </div>
  );
}

function WindowsTable({ windows }) {
  if (!windows || windows.length === 0) return null;
  return (
    <div className="mb-3">
      <p className="text-[10px] text-[#555] mb-1.5 font-mono">ROLLING WINDOWS (V4.2 — 3×60d)</p>
      <div className="space-y-0.5">
        {windows.map((w) => {
          const wrOk = w.wr > 50;
          const pfOk = w.pf > 1.5;
          const passed = wrOk && pfOk;
          return (
            <div key={w.window} className={cn(
              "flex items-center justify-between px-2 py-1 border text-[10px] font-mono",
              passed ? "border-[#00FF94]/30 bg-[#00FF94]/5" : "border-[#FF0055]/30 bg-[#FF0055]/5"
            )}>
              <div className="flex items-center gap-2">
                <span className={cn("font-bold", passed ? "text-[#00FF94]" : "text-[#FF0055]")}>
                  W{w.window}
                </span>
                <span className="text-[#555]">{w.trades}T</span>
              </div>
              <div className="flex items-center gap-3">
                <span className={wrOk ? "text-[#00FF94]" : "text-[#FF0055]"}>WR {w.wr?.toFixed(1)}%</span>
                <span className={pfOk ? "text-[#00FF94]" : "text-[#FF0055]"}>PF {w.pf?.toFixed(2)}</span>
                <span className={(w.pl ?? 0) >= 0 ? "text-[#00FF94]" : "text-[#FF0055]"}>
                  {(w.pl ?? 0) >= 0 ? "+" : ""}${Math.abs(w.pl ?? 0).toFixed(0)}
                </span>
                <span className={cn("text-[9px] px-1 border", passed ? "text-[#00FF94] border-[#00FF94]/40" : "text-[#FF0055] border-[#FF0055]/40")}>
                  {passed ? "PASS" : "FAIL"}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SymbolCard({ sym, data, loading }) {
  const [expanded, setExpanded] = useState(false);
  if (!data) return null;

  const wr  = data.win_rate  ?? 0;
  const pf  = data.profit_factor ?? 0;
  const dd  = data.max_drawdown  ?? 0;
  const ev  = data.ev_per_trade  ?? 0;
  const pl  = data.total_pl ?? 0;
  const val = data.validation ?? {};
  const targetReached = data.target_reached;
  const isRobust = data.is_robust;

  const wrColor  = wr >= WR_TARGET ? "#00FF94" : wr >= 50 ? "#FFD600" : "#FF0055";
  const pfColor  = pf >= PF_TARGET ? "#00FF94" : pf >= 1.3 ? "#FFD600" : "#FF0055";
  const ddColor  = dd <= DD_MAX   ? "#00FF94" : dd <= 25  ? "#FFD600" : "#FF0055";
  const valWrColor = val.win_rate != null
    ? (val.win_rate >= WR_TARGET ? "#00FF94" : val.win_rate >= 50 ? "#FFD600" : "#FF0055")
    : "#555";

  return (
    <div className={cn(
      "p-4 border rounded-none transition-all",
      targetReached ? "border-[#00FF94]/50 bg-[#00FF94]/5" : isRobust ? "border-[#007AFF]/40 bg-[#007AFF]/3" : "border-[#27272a] bg-[#0a0a0a]"
    )}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="font-mono text-sm font-bold text-white">{sym.replace("USDT","")}/USDT</span>
          {targetReached && (
            <Badge className="bg-[#00FF94]/20 text-[#00FF94] border-[#00FF94]/40 text-[10px]">TARGET</Badge>
          )}
          {isRobust && !targetReached && (
            <Badge className="bg-[#007AFF]/20 text-[#007AFF] border-[#007AFF]/40 text-[10px] flex items-center gap-1">
              <ShieldCheck className="h-2.5 w-2.5" /> ROBUST 3/3
            </Badge>
          )}
          {!isRobust && data.source === "cache" && (
            <Badge className="bg-[#FF0055]/15 text-[#FF0055] border-[#FF0055]/40 text-[10px] flex items-center gap-1" data-testid={`robust-badge-${sym}`}>
              <AlertTriangle className="h-2.5 w-2.5" /> {data.windows_passed ?? 0}/3
            </Badge>
          )}
          {/* V4.3: Concise failure analysis reason */}
          {!isRobust && data.failure_analysis_reason && (
            <span className="text-[9px] text-[#FF0055]/80 font-mono ml-1 truncate max-w-[200px]" title={data.failure_analysis_reason} data-testid={`failure-reason-${sym}`}>
              {data.failure_analysis_reason}
            </span>
          )}
          {data.filter_type && (
            <Badge className="text-[9px] px-1 py-0" style={{
              backgroundColor: data.filter_type === "mtf_strict" ? "#FFD60020" : data.filter_type === "strict" ? "#00FF9420" : "#007AFF20",
              color: data.filter_type === "mtf_strict" ? "#FFD600" : data.filter_type === "strict" ? "#00FF94" : "#007AFF",
              borderColor: data.filter_type === "mtf_strict" ? "#FFD60040" : data.filter_type === "strict" ? "#00FF9440" : "#007AFF40",
            }}>
              {(data.filter_type || "").toUpperCase().replace("_", " ")}
            </Badge>
          )}
        </div>
        <button onClick={() => setExpanded(!expanded)} className="text-[#555] hover:text-white">
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
      </div>

      {/* V4.2: Rolling Windows Table */}
      <WindowsTable windows={data.window_results} />

      {/* Aggregated metrics (avg across all 3 windows) */}
      <p className="text-[10px] text-[#555] mb-1.5 font-mono">AVG METRICS (3-WINDOW)</p>
      <div className="grid grid-cols-5 gap-2 mb-3">
        <div>
          <p className="text-[10px] text-[#A1A1AA] mb-0.5">WIN RATE</p>
          <p className="text-xl font-mono font-bold" style={{ color: wrColor }}>{wr.toFixed(1)}%</p>
        </div>
        <div>
          <p className="text-[10px] text-[#A1A1AA] mb-0.5">PROF.FACTOR</p>
          <p className="text-xl font-mono font-bold" style={{ color: pfColor }}>{pf.toFixed(2)}</p>
        </div>
        <div>
          <p className="text-[10px] text-[#A1A1AA] mb-0.5">MAX DD</p>
          <p className="text-xl font-mono font-bold" style={{ color: ddColor }}>{dd.toFixed(1)}%</p>
        </div>
        <div>
          <p className="text-[10px] text-[#A1A1AA] mb-0.5">EV/TRADE</p>
          <p className={cn("text-xl font-mono font-bold", ev >= 0 ? "text-[#00FF94]" : "text-[#FF0055]")}>
            ${ev.toFixed(2)}
          </p>
        </div>
        <div>
          <p className="text-[10px] text-[#A1A1AA] mb-0.5">TOTAL P/L</p>
          <p className={cn("text-xl font-mono font-bold", pl >= 0 ? "text-[#00FF94]" : "text-[#FF0055]")}>
            {pl >= 0 ? "+" : ""}${Math.abs(pl).toFixed(0)}
          </p>
        </div>
      </div>

      {/* W3 (most recent) = Validation */}
      {val.win_rate != null && (
        <>
          <p className="text-[10px] text-[#555] mb-1.5 font-mono">WINDOW 3 — MOST RECENT (OUT-OF-SAMPLE)</p>
          <div className="grid grid-cols-5 gap-2 mb-3 opacity-90">
            <div>
              <p className="text-[10px] text-[#A1A1AA] mb-0.5">WIN RATE</p>
              <p className="text-lg font-mono font-bold" style={{ color: valWrColor }}>
                {val.win_rate?.toFixed(1) ?? "—"}%
              </p>
            </div>
            <div>
              <p className="text-[10px] text-[#A1A1AA] mb-0.5">PROF.FACTOR</p>
              <p className={cn("text-lg font-mono font-bold", (val.profit_factor ?? 0) >= PF_TARGET ? "text-[#00FF94]" : "text-[#FFD600]")}>
                {val.profit_factor?.toFixed(2) ?? "—"}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-[#A1A1AA] mb-0.5">MAX DD</p>
              <p className={cn("text-lg font-mono font-bold", (val.max_drawdown ?? 100) <= DD_MAX ? "text-[#00FF94]" : "text-[#FFD600]")}>
                {val.max_drawdown?.toFixed(1) ?? "—"}%
              </p>
            </div>
            <div>
              <p className="text-[10px] text-[#A1A1AA] mb-0.5">TRADES</p>
              <p className="text-lg font-mono font-bold text-[#A1A1AA]">{val.total_trades ?? "—"}</p>
            </div>
            <div>
              <p className="text-[10px] text-[#A1A1AA] mb-0.5">TOTAL P/L</p>
              <p className={cn("text-lg font-mono font-bold", (val.total_pl ?? 0) >= 0 ? "text-[#00FF94]" : "text-[#FF0055]")}>
                {(val.total_pl ?? 0) >= 0 ? "+" : ""}${Math.abs(val.total_pl ?? 0).toFixed(0)}
              </p>
            </div>
          </div>
        </>
      )}

      {/* Win rate progress bar */}
      <div className="mb-3">
        <div className="flex justify-between text-[10px] text-[#A1A1AA] mb-1">
          <span>Avg WR → {WR_TARGET}% target</span>
          <span style={{ color: wrColor }}>{Math.min(100, (wr / WR_TARGET * 100)).toFixed(0)}%</span>
        </div>
        <div className="w-full h-2 bg-[#1c1c1e] rounded-none overflow-hidden">
          <div
            className="h-full transition-all duration-700"
            style={{ width: `${Math.min(100, wr / WR_TARGET * 100)}%`, backgroundColor: wrColor }}
          />
        </div>
      </div>

      {/* Best config */}
      {data.best_config_name && (
        <div className="p-2 bg-[#121212] border border-[#27272a] mb-2">
          <p className="text-[10px] text-[#A1A1AA] mb-1">BEST CONFIG</p>
          <p className="text-xs font-mono text-white truncate">{data.best_config_name}</p>
          <div className="flex flex-wrap gap-2 mt-1 text-[10px] text-[#A1A1AA]">
            <span>SL: {data.sl_mult ?? "-"} ATR</span>
            <span>TP2: {data.tp_mult ?? "-"} ATR</span>
            <span>Sig: {data.sig_threshold ?? "-"}</span>
            {data.adx_min && <span>ADX≥{data.adx_min}</span>}
            {data.vol_mult && <span>Vol≥{data.vol_mult}×</span>}
            <span className={cn("font-semibold", data.mode === "partial" ? "text-[#007AFF]" : "text-[#FFD600]")}>
              {data.mode?.toUpperCase() ?? "-"}
            </span>
            {data.pullback && <span className="text-[#FFD600]">+PB</span>}
          </div>
        </div>
      )}

      {/* Filter Tier Best Configs */}
      {data.group_bests && Object.values(data.group_bests).some(Boolean) && (
        <div className="mb-3">
          <p className="text-[10px] text-[#555] mb-1.5 font-mono">BEST PER FILTER TIER (by P/L)</p>
          <div className="space-y-1">
            {[
              { key: "relaxed",  label: "RELAXED",    color: "#007AFF" },
              { key: "strict",   label: "STRICT",     color: "#00FF94" },
              { key: "mtf",      label: "MTF STRICT", color: "#FFD600" },
            ].map(({ key, label, color }) => {
              const g = data.group_bests?.[key];
              if (!g) return null;
              const gWR = g.val_win_rate ?? 0;
              const gPL = g.total_pl ?? 0;
              const gColor = gWR >= WR_TARGET ? "#00FF94" : gWR >= 50 ? "#FFD600" : "#FF0055";
              const plColor = gPL >= 0 ? "#00FF94" : "#FF0055";
              return (
                <div key={key} className="flex items-center justify-between px-2 py-1 bg-[#121212] border border-[#1c1c1e]">
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] font-mono px-1 py-0.5 border" style={{ color, borderColor: color }}>
                      {label}
                    </span>
                    <span className="text-[10px] text-[#555] truncate max-w-[100px]" title={g.config_name}>
                      {g.config_name}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-[10px] font-mono shrink-0">
                    <span className="text-[#555]">T{g.total_trades}</span>
                    <span style={{ color: gColor }}>V:{gWR.toFixed(1)}%</span>
                    <span style={{ color: plColor }} className="font-bold">
                      {gPL >= 0 ? "+" : ""}${Math.abs(gPL).toFixed(0)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {expanded && (
        <div className="mt-2 space-y-0">
          <MetricRow label="Total Trades (all windows)" value={data.total_trades} suffix="" />
          <MetricRow label="W3 Trades" value={val.total_trades} suffix="" />
          <MetricRow label="W3 EV/Trade" value={val.ev_per_trade} suffix="" />
          <MetricRow label="Total Return (6mo)" value={data.total_return_pct} suffix="%" />
          <MetricRow label="Total P/L (6mo)" value={data.total_pl} suffix="" />
          <MetricRow label="W3 P/L" value={val.total_pl} suffix="" />
          <MetricRow label="Strong Configs Found" value={data.strong_configs_count} suffix="" />
          {/* Failure log */}
          {data.failure_log?.length > 0 && (
            <div className="mt-2 pt-2 border-t border-[#1c1c1e]">
              <p className="text-[10px] text-[#A1A1AA] mb-2">FAILURE LOG (W2+W3 losses)</p>
              {data.failure_log.slice(0, 5).map((f, i) => (
                <div key={i} className="text-[9px] py-1 border-b border-[#1c1c1e] last:border-0 font-mono">
                  <span className="text-[#FF0055]">{f.dir}</span>
                  <span className="text-[#555] mx-1">entry:{f.entry} exit:{f.exit}</span>
                  <span className="text-[#FF0055]">${f.pnl?.toFixed(2)}</span>
                  <span className="text-[#FFD600] ml-1">→ {f.reason}</span>
                </div>
              ))}
            </div>
          )}
          {data.top_3_configs?.length > 0 && (
            <div className="mt-2 pt-2 border-t border-[#1c1c1e]">
              <p className="text-[10px] text-[#A1A1AA] mb-2">TOP STRONG CONFIGS</p>
              {data.top_3_configs.map((c, i) => (
                <div key={i} className="flex justify-between text-[10px] py-1 border-b border-[#1c1c1e] last:border-0">
                  <span className="text-[#A1A1AA] truncate max-w-[140px]">{c.config_name}</span>
                  <span className="text-[#00FF94] font-mono">
                    WR {c.win_rate?.toFixed(0)}% | PF {c.profit_factor?.toFixed(2)} | P/L ${(c.total_pl ?? 0).toFixed(0)}
                  </span>
                </div>
              ))}
            </div>
          )}
          {/* V4.2: Non-robust candidates for diagnostic display */}
          {data.non_robust_candidates?.length > 0 && (
            <div className="mt-2 pt-2 border-t border-[#1c1c1e]">
              <p className="text-[10px] text-[#FF0055] mb-2 font-mono">NON-ROBUST CANDIDATES (PARTIAL PASS)</p>
              <div className="space-y-1">
                {data.non_robust_candidates.slice(0, 5).map((c, i) => (
                  <div key={i} className="p-1.5 bg-[#121212] border border-[#FF0055]/15">
                    <div className="flex justify-between text-[10px] font-mono">
                      <span className="text-[#A1A1AA] truncate max-w-[140px]">{c.config_name}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-[#FFD600]">{c.windows_passed}/3</span>
                        <span className={c.win_rate >= 50 ? "text-[#FFD600]" : "text-[#FF0055]"}>
                          WR {c.win_rate?.toFixed(1)}%
                        </span>
                        <span className={c.profit_factor >= 1.5 ? "text-[#FFD600]" : "text-[#FF0055]"}>
                          PF {c.profit_factor?.toFixed(2)}
                        </span>
                        <span className={(c.total_pl ?? 0) >= 0 ? "text-[#00FF94]" : "text-[#FF0055]"}>
                          {(c.total_pl ?? 0) >= 0 ? "+" : ""}${Math.abs(c.total_pl ?? 0).toFixed(0)}
                        </span>
                      </div>
                    </div>
                    {/* V4.3: Failure analysis reason */}
                    {c.failure_analysis_reason && (
                      <p className="text-[9px] text-[#FF0055]/70 font-mono mt-0.5" data-testid={`nr-failure-reason-${i}`}>
                        {c.failure_analysis_reason}
                      </p>
                    )}
                    {/* Per-window mini breakdown */}
                    <div className="flex gap-2 mt-0.5">
                      {(c.window_results || []).map((w) => {
                        const p = w.wr > 50 && w.pf > 1.5;
                        return (
                          <span key={w.window} className={`text-[9px] font-mono ${p ? "text-[#00FF94]" : "text-[#FF0055]"}`}>
                            W{w.window}:{w.wr?.toFixed(0)}%/{w.pf?.toFixed(1)}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Trades count */}
      <div className="flex justify-between mt-2 text-[10px] text-[#555]">
        <span>{data.total_trades} trades across 3×60d windows | Risk 1.5% | VPVR+Liquidity</span>
        {data.source === "cache" && <span className="text-[#007AFF]">from optimizer</span>}
      </div>
    </div>
  );
}

export default function OptimizationReport({ compact = false }) {
  const [report, setReport]         = useState(null);
  const [loading, setLoading]       = useState(false);
  const [triggering, setTriggering] = useState(false);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/analytics/optimization-report`);
      setReport(res.data);
    } catch (e) {
      console.error("Optimization report error:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReport();
    const iv = setInterval(fetchReport, 60000);
    return () => clearInterval(iv);
  }, [fetchReport]);

  const triggerOptimization = async () => {
    setTriggering(true);
    try {
      const res = await axios.post(`${API}/analytics/run-optimization-now`);
      if (res.data.status === "started") {
        toast.success("V4.3 Walk-Forward Optimizer started for all symbols");
        setTimeout(fetchReport, 3000);
      } else {
        toast.info(res.data.message || "Already running");
      }
    } catch {
      toast.error("Failed to trigger optimization");
    } finally {
      setTriggering(false);
    }
  };

  const phase = report?.optimization_phase;
  const isRunning = report?.is_running;

  const exportDiagnostics = async (format = "json") => {
    try {
      if (format === "csv") {
        const res = await axios.get(`${API}/analytics/export-diagnostics?format=csv`, { responseType: "blob" });
        const url = window.URL.createObjectURL(new Blob([res.data]));
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", "smi_diagnostics.csv");
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
        toast.success("CSV exported");
      } else {
        const res = await axios.get(`${API}/analytics/export-diagnostics?format=json`);
        const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: "application/json" });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", "smi_diagnostics.json");
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
        toast.success("JSON exported");
      }
    } catch {
      toast.error("Export failed");
    }
  };

  const phaseColor = {
    TARGET_REACHED: "text-[#00FF94]",
    OPTIMIZING:     "text-[#FFD600]",
    PENDING:        "text-[#A1A1AA]",
    MONITORING:     "text-[#007AFF]",
  }[phase] || "text-[#A1A1AA]";

  return (
    <div className="smi-card p-5" data-testid="optimization-report">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Target className="h-4 w-4 text-[#007AFF]" />
          <h3 className="font-mono text-sm font-semibold text-white uppercase tracking-wider">
            Walk-Forward Optimizer V4.3
          </h3>
          {isRunning && (
            <span className="flex items-center gap-1 text-[10px] text-[#FFD600]">
              <Activity className="h-3 w-3 animate-pulse" /> RUNNING
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => exportDiagnostics("csv")} className="text-[#555] hover:text-[#FFD600] transition-colors" title="Export CSV" data-testid="export-csv-btn">
            <Download className="h-4 w-4" />
          </button>
          <button onClick={() => exportDiagnostics("json")} className="text-[#555] hover:text-[#007AFF] transition-colors" title="Export JSON" data-testid="export-json-btn">
            <Download className="h-4 w-4" />
          </button>
          <button onClick={fetchReport} className="text-[#555] hover:text-white" data-testid="refresh-opt-report">
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          </button>
          <Button
            onClick={triggerOptimization}
            disabled={triggering || isRunning}
            size="sm"
            className="bg-[#007AFF] hover:bg-[#007AFF]/80 text-white font-mono text-xs h-7 px-3"
            data-testid="run-optimization-btn"
          >
            {triggering || isRunning ? (
              <><RefreshCw className="h-3 w-3 mr-1 animate-spin" />Running...</>
            ) : (
              <><ShieldCheck className="h-3 w-3 mr-1" />Run Walk-Forward</>
            )}
          </Button>
        </div>
      </div>

      {/* Phase + meta */}
      {report && (
        <div className="flex flex-wrap gap-3 mb-4 p-2 bg-[#0a0a0a] border border-[#1c1c1e]">
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-[#555]">Phase:</span>
            <span className={cn("font-mono font-semibold", phaseColor)}>{phase ?? "—"}</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-[#555]">
            <Clock className="h-3 w-3" />
            <span>Last run: {report.last_run ? new Date(report.last_run).toLocaleTimeString() : "Pending (~60s)"}</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-[#555]">
            <BarChart3 className="h-3 w-3" />
            <span>{report.configs_tested_per_symbol} configs × {report.optimization_symbols?.length} symbols</span>
          </div>
          {report.data_months && (
            <div className="flex items-center gap-1.5 text-xs text-[#007AFF]">
              <ShieldCheck className="h-3 w-3" />
              <span>{report.data_months}mo | {report.validation_split} | Risk 1.5% | VPVR+Liquidity</span>
            </div>
          )}
          {report.run_count > 0 && (
            <div className="flex items-center gap-1.5 text-xs text-[#555]">
              <span>Runs: {report.run_count}</span>
            </div>
          )}
        </div>
      )}

      {/* TP Structure info */}
      {!compact && report && (
        <div className="mb-4 p-2 bg-[#121212] border border-[#27272a] text-[10px] text-[#A1A1AA]">
          <span className="text-white font-semibold">Trade Structure: </span>
          {report.tp_structure} | ADX: {report.adx_threshold} | Vol: {report.vol_filter} | EMA200 hard filter
        </div>
      )}

      {/* Symbol cards — V4.3: supports 5 symbols */}
      {report ? (
        <div className={cn("gap-4", compact ? "space-y-3" : "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4")}>
          {(report.optimization_symbols || ["BTCUSDT", "ETHUSDT"]).map((sym) => (
            <SymbolCard key={sym} sym={sym} data={report.symbols?.[sym]} loading={loading} />
          ))}
        </div>
      ) : loading ? (
        <div className="flex items-center justify-center h-40 text-[#555] text-sm">
          <RefreshCw className="h-5 w-5 animate-spin mr-2" /> Loading report...
        </div>
      ) : (
        <div className="flex items-center justify-center h-40 text-[#555] text-sm">
          <AlertTriangle className="h-4 w-4 mr-2" /> No data yet. Optimizer runs 60s after startup.
        </div>
      )}

      {/* Overall target status — V4.3: All symbols */}
      {report && (
        <div className={cn(
          "mt-4 p-3 border text-center",
          report.overall_target_reached
            ? "border-[#00FF94]/50 bg-[#00FF94]/5"
            : "border-[#27272a] bg-[#0a0a0a]"
        )}>
          {report.overall_target_reached ? (
            <div className="flex items-center justify-center gap-2 text-[#00FF94] font-mono font-bold text-sm">
              <CheckCircle className="h-5 w-5" />
              TARGET REACHED — ROBUST configs found
            </div>
          ) : (
            <div className="text-[#A1A1AA] text-xs font-mono">
              {(report.optimization_symbols || []).map((sym) => {
                const s = report.symbols?.[sym];
                const wr = s?.win_rate ?? 0;
                const ticker = sym.replace("USDT", "");
                return (
                  <span key={sym} className="mr-3">
                    {ticker}: <span className="text-white">{wr.toFixed(1)}%</span>
                  </span>
                );
              })}
              {" | Target: "}
              <span className="text-[#007AFF]">≥{WR_TARGET}% WR + PF≥{PF_TARGET} + DD&lt;{DD_MAX}% in ALL 3 windows</span>
              <span className="text-[#555] ml-2">| 24h walk-forward</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

