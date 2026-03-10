import { useState, useEffect } from "react";
import axios from "axios";
import { cn } from "../lib/utils";
import { Badge } from "./ui/badge";
import { BarChart3, RefreshCw, TrendingUp, AlertCircle } from "lucide-react";

const API = process.env.REACT_APP_BACKEND_URL;

const FILTER_COLORS = {
  relaxed:    { bg: "#1A2840", border: "#007AFF", label: "#007AFF" },
  strict:     { bg: "#1A2A1A", border: "#00FF94", label: "#00FF94" },
  mtf_strict: { bg: "#2A1A2A", border: "#FFD600", label: "#FFD600" },
  standard:   { bg: "#1c1c1e", border: "#555",    label: "#A1A1AA" },
};

function MiniBar({ value, max, color = "#00FF94", label }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="flex items-center gap-2">
      <span className="text-[10px] text-[#A1A1AA] w-16 text-right shrink-0">{label}</span>
      <div className="flex-1 h-4 bg-[#1c1c1e] relative overflow-hidden">
        <div
          className="h-full transition-all duration-500"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
        <span className="absolute inset-0 flex items-center justify-end pr-1.5 text-[10px] font-mono font-bold text-white">
          {typeof value === "number" ? value.toFixed(1) : value}%
        </span>
      </div>
    </div>
  );
}

function GroupCard({ title, data, colorKey = "standard" }) {
  if (!data) return null;
  const col = FILTER_COLORS[colorKey] || FILTER_COLORS.standard;
  const wrColor = data.avg_val_wr >= 55 ? "#00FF94" : data.avg_val_wr >= 48 ? "#FFD600" : "#FF0055";

  return (
    <div
      className="p-3 border"
      style={{ borderColor: col.border, backgroundColor: col.bg }}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-mono font-bold" style={{ color: col.label }}>{title}</span>
        <span className="text-[10px] text-[#555]">{data.count} configs</span>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px]">
        <div>
          <span className="text-[#555]">Train WR </span>
          <span className="font-mono font-bold text-[#A1A1AA]">{data.avg_train_wr}%</span>
        </div>
        <div>
          <span className="text-[#555]">Val WR </span>
          <span className="font-mono font-bold" style={{ color: wrColor }}>{data.avg_val_wr}%</span>
        </div>
        <div>
          <span className="text-[#555]">Avg PF </span>
          <span className={cn("font-mono font-bold", data.avg_pf >= 1.7 ? "text-[#00FF94]" : data.avg_pf >= 1.0 ? "text-[#FFD600]" : "text-[#FF0055]")}>
            {data.avg_pf}
          </span>
        </div>
        <div>
          <span className="text-[#555]">Avg T </span>
          <span className="font-mono font-bold text-[#A1A1AA]">{data.avg_trades}</span>
        </div>
        {data.avg_total_pl != null && (
          <div className="col-span-2">
            <span className="text-[#555]">Avg P/L </span>
            <span className={cn("font-mono font-bold", (data.avg_total_pl ?? 0) >= 0 ? "text-[#00FF94]" : "text-[#FF0055]")}>
              {(data.avg_total_pl ?? 0) >= 0 ? "+" : ""}${(data.avg_total_pl ?? 0).toFixed(0)}
            </span>
          </div>
        )}
      </div>
      {data.best_config && (
        <div className="mt-2 pt-2 border-t border-[#27272a]">
          <p className="text-[10px] text-[#555] mb-0.5">Best config (val)</p>
          <p className="text-[10px] text-white truncate font-mono">{data.best_config}</p>
          <span className="text-[10px]" style={{ color: wrColor }}>Val WR: {data.best_val_wr}%</span>
        </div>
      )}
    </div>
  );
}

function BreakdownTable({ title, data, sortKey = "avg_val_wr" }) {
  if (!data || Object.keys(data).length === 0) return null;
  const rows = Object.entries(data)
    .filter(([, v]) => v)
    .sort((a, b) => (b[1][sortKey] || 0) - (a[1][sortKey] || 0));
  const maxWR = Math.max(...rows.map(([, v]) => v?.avg_val_wr || 0));

  return (
    <div className="border border-[#27272a] bg-[#0a0a0a]">
      <div className="px-3 py-2 border-b border-[#27272a]">
        <span className="text-[11px] font-mono font-bold text-[#A1A1AA]">{title}</span>
      </div>
      <div className="p-3 space-y-1.5">
        {rows.map(([key, stats]) => (
          <MiniBar
            key={key}
            label={key}
            value={stats.avg_val_wr}
            max={maxWR || 100}
            color={stats.avg_val_wr >= 55 ? "#00FF94" : stats.avg_val_wr >= 48 ? "#FFD600" : "#FF0055"}
          />
        ))}
      </div>
    </div>
  );
}

export function SignalQualityAnalyzer({ compact = false }) {
  const [symbol, setSymbol] = useState("BTCUSDT");
  const [data, setData]     = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState(null);

  const fetchData = async (sym) => {
    setLoading(true);
    setError(null);
    try {
      const res = await axios.get(`${API}/api/analytics/signal-quality/${sym}`);
      if (res.data.error) {
        setError(res.data.error);
        setData(null);
      } else {
        setData(res.data);
      }
    } catch (e) {
      setError("Failed to fetch signal quality data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(symbol); }, [symbol]);

  const symbolLabel = (s) => s.replace("USDT", "/USDT");

  return (
    <div data-testid="signal-quality-analyzer" className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-[#007AFF]" />
          <span className="font-mono text-sm font-bold text-white">Signal Quality Analyzer</span>
          {data && (
            <Badge className="bg-[#007AFF]/20 text-[#007AFF] border-[#007AFF]/40 text-[10px]">
              {data.total_qualified_configs} qualified
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2">
          {["BTCUSDT", "ETHUSDT"].map(s => (
            <button
              key={s}
              data-testid={`sqa-symbol-${s}`}
              onClick={() => setSymbol(s)}
              className={cn(
                "px-2 py-0.5 text-[11px] font-mono border transition-all",
                symbol === s
                  ? "border-[#007AFF] text-[#007AFF] bg-[#007AFF]/10"
                  : "border-[#27272a] text-[#555] hover:border-[#555]"
              )}
            >
              {symbolLabel(s)}
            </button>
          ))}
          <button
            data-testid="sqa-refresh"
            onClick={() => fetchData(symbol)}
            disabled={loading}
            className="p-1 text-[#555] hover:text-white transition-colors"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 bg-[#FF0055]/10 border border-[#FF0055]/30 text-[#FF0055] text-xs">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading && (
        <div className="text-center py-8 text-[#555] text-xs">Loading signal quality data…</div>
      )}

      {data && !loading && (
        <>
          {/* Filter Tier Comparison */}
          <div>
            <p className="text-[10px] text-[#555] mb-2 font-mono uppercase tracking-widest">Filter Tier Comparison</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <GroupCard
                title="RELAXED (ADX≥20, vol≥1.0×)"
                data={data.by_filter_type?.relaxed}
                colorKey="relaxed"
              />
              <GroupCard
                title="STRICT (ADX≥25, vol≥1.2×)"
                data={data.by_filter_type?.strict}
                colorKey="strict"
              />
              <GroupCard
                title="MTF STRICT (+4h alignment)"
                data={data.by_filter_type?.mtf_strict}
                colorKey="mtf_strict"
              />
            </div>
          </div>

          {/* Breakdown charts */}
          {!compact && (
            <div className="grid grid-cols-2 gap-3">
              <BreakdownTable
                title="Avg Validation WR by Signal Threshold"
                data={data.by_signal_threshold}
              />
              <BreakdownTable
                title="Avg Validation WR by Mode"
                data={data.by_mode}
              />
              <BreakdownTable
                title="Avg Validation WR by SL Multiplier"
                data={data.by_sl_mult}
              />
              <BreakdownTable
                title="Avg Validation WR by ADX Min"
                data={data.by_adx}
              />
            </div>
          )}

          {/* Top 10 configs */}
          <div className="border border-[#27272a] bg-[#0a0a0a]">
            <div className="flex items-center justify-between px-3 py-2 border-b border-[#27272a]">
              <span className="text-[11px] font-mono font-bold text-[#A1A1AA]">
                Top 10 Configs by Validation WR (P/L shown)
              </span>
              <TrendingUp className="h-3 w-3 text-[#555]" />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-[10px] font-mono">
                <thead>
                  <tr className="border-b border-[#1c1c1e]">
                    {["#", "Config", "Filter", "Tr.WR", "Val.WR", "PF", "P/L", "T", "Mode"].map(h => (
                      <th key={h} className="px-2 py-1.5 text-left text-[#555] font-normal">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.top10_by_val_wr.map((r, i) => {
                    const col = FILTER_COLORS[r.filter_type] || FILTER_COLORS.standard;
                    const vWR = r.val_win_rate ?? 0;
                    const tPL = r.total_pl ?? 0;
                    const vWRColor = vWR >= 55 ? "#00FF94" : vWR >= 48 ? "#FFD600" : "#FF0055";
                    const plColor = tPL >= 0 ? "#00FF94" : "#FF0055";
                    return (
                      <tr
                        key={i}
                        data-testid={`sqa-top-row-${i}`}
                        className="border-b border-[#1c1c1e] hover:bg-[#111]"
                      >
                        <td className="px-2 py-1.5 text-[#555]">{i + 1}</td>
                        <td className="px-2 py-1.5 text-white max-w-[140px] truncate" title={r.config_name}>
                          {r.config_name}
                        </td>
                        <td className="px-2 py-1.5">
                          <span className="text-[9px] px-1 py-0.5" style={{ color: col.label, borderColor: col.border, border: "1px solid" }}>
                            {r.filter_type}
                          </span>
                        </td>
                        <td className="px-2 py-1.5 text-[#A1A1AA]">{(r.win_rate ?? 0).toFixed(1)}%</td>
                        <td className="px-2 py-1.5 font-bold" style={{ color: vWRColor }}>
                          {vWR.toFixed(1)}%
                        </td>
                        <td className={cn("px-2 py-1.5", (r.profit_factor ?? 0) >= 1.7 ? "text-[#00FF94]" : (r.profit_factor ?? 0) >= 1.0 ? "text-[#FFD600]" : "text-[#FF0055]")}>
                          {(r.profit_factor ?? 0).toFixed(2)}
                        </td>
                        <td className="px-2 py-1.5 font-bold" style={{ color: plColor }}>
                          {tPL >= 0 ? "+" : ""}${Math.abs(tPL).toFixed(0)}
                        </td>
                        <td className="px-2 py-1.5 text-[#A1A1AA]">{r.total_trades}</td>
                        <td className="px-2 py-1.5">
                          <span className={r.mode === "partial" ? "text-[#007AFF]" : "text-[#FFD600]"}>
                            {r.mode?.toUpperCase()}
                          </span>
                          {r.mtf && <span className="ml-1 text-[#FFD600]">4H</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <p className="text-[10px] text-[#555] text-right">
            Updated: {data.timestamp ? new Date(data.timestamp).toLocaleTimeString() : "—"}
          </p>
        </>
      )}
    </div>
  );
}
