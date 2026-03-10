import { useState, useEffect } from "react";
import axios from "axios";
import { cn } from "@/lib/utils";
import { CalendarDays, TrendingUp, TrendingDown, BarChart3 } from "lucide-react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function buildWeeks(heatmap) {
  const weeks = [];
  let currentWeek = [];
  if (heatmap.length > 0) {
    const firstDow = heatmap[0].day_of_week;
    for (let i = 0; i < firstDow; i++) currentWeek.push(null);
  }
  for (const day of heatmap) {
    currentWeek.push(day);
    if (currentWeek.length === 7) { weeks.push(currentWeek); currentWeek = []; }
  }
  if (currentWeek.length > 0) {
    while (currentWeek.length < 7) currentWeek.push(null);
    weeks.push(currentWeek);
  }
  return weeks;
}

function getColor(pnl, trades) {
  if (trades === 0) return "bg-[#1a1a1a]";
  if (pnl > 100) return "bg-[#00FF94]";
  if (pnl > 50)  return "bg-[#00FF94]/80";
  if (pnl > 10)  return "bg-[#00FF94]/50";
  if (pnl > 0)   return "bg-[#00FF94]/25";
  if (pnl > -10) return "bg-[#FF0055]/25";
  if (pnl > -50) return "bg-[#FF0055]/50";
  if (pnl > -100)return "bg-[#FF0055]/80";
  return "bg-[#FF0055]";
}

const dayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function HeatmapGrid({ heatmap, hoveredDay, setHoveredDay }) {
  const weeks = buildWeeks(heatmap);
  return (
    <div className="overflow-x-auto">
      <div className="flex gap-0.5 min-w-[600px]">
        <div className="flex flex-col gap-0.5 mr-1">
          {dayLabels.map((label, i) => (
            <div key={i} className="h-4 flex items-center">
              <span className="text-[9px] text-[#A1A1AA] font-mono w-6">{label}</span>
            </div>
          ))}
        </div>
        {weeks.map((week, wi) => (
          <div key={wi} className="flex flex-col gap-0.5">
            {week.map((day, di) => (
              <div
                key={di}
                className={cn(
                  "w-4 h-4 transition-all cursor-pointer",
                  day ? getColor(day.pnl, day.trades) : "bg-transparent",
                  hoveredDay?.date === day?.date && "ring-1 ring-white"
                )}
                onMouseEnter={() => day && setHoveredDay(day)}
                onMouseLeave={() => setHoveredDay(null)}
                data-testid={day ? `heatmap-cell-${day.date}` : undefined}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function PortfolioHeatmap() {
  const [heatmapData, setHeatmapData] = useState(null);
  const [hoveredDay, setHoveredDay] = useState(null);
  const [activeSymbol, setActiveSymbol] = useState("ALL");

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await axios.get(`${API}/analytics/portfolio-heatmap`);
        setHeatmapData(res.data);
      } catch (e) { /* silent */ }
    };
    fetchData();
    const interval = setInterval(fetchData, 60000);
    return () => clearInterval(interval);
  }, []);

  if (!heatmapData) {
    return (
      <div className="smi-card p-5" data-testid="portfolio-heatmap">
        <h3 className="font-mono text-sm font-semibold text-white mb-4 uppercase tracking-wider flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-[#007AFF]" />
          Portfolio Heatmap
        </h3>
        <div className="flex items-center justify-center py-12">
          <div className="animate-pulse text-[#A1A1AA] text-sm font-mono">Loading heatmap...</div>
        </div>
      </div>
    );
  }

  const { heatmap, summary, heatmap_by_symbol = {}, symbols = [], symbol_summary = {} } = heatmapData;
  const allSymbols = ["ALL", ...symbols];
  const activeHeatmap = activeSymbol === "ALL" ? heatmap : (heatmap_by_symbol[activeSymbol] || heatmap);
  const activeSummary = activeSymbol === "ALL" ? summary : (() => {
    const rows = activeHeatmap;
    const tradingDays = rows.filter(d => d.trades > 0).length;
    const totalPnl   = rows.reduce((s, d) => s + d.pnl, 0);
    const winDays    = rows.filter(d => d.pnl > 0).length;
    const lossDays   = rows.filter(d => d.pnl < 0).length;
    return {
      total_trading_days: tradingDays,
      total_pnl:   totalPnl,
      win_days:    winDays,
      loss_days:   lossDays,
      avg_daily_pnl: tradingDays > 0 ? totalPnl / tradingDays : 0,
    };
  })();

  return (
    <div className="smi-card p-5" data-testid="portfolio-heatmap">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-mono text-sm font-semibold text-white uppercase tracking-wider flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-[#007AFF]" />
          Portfolio Heatmap (90 Days)
        </h3>
        {/* Multi-symbol tabs */}
        <div className="flex items-center gap-1">
          {allSymbols.map(sym => (
            <button
              key={sym}
              onClick={() => setActiveSymbol(sym)}
              data-testid={`heatmap-tab-${sym}`}
              className={cn(
                "text-[10px] font-mono px-2 py-0.5 transition-colors",
                activeSymbol === sym
                  ? "bg-[#007AFF] text-white"
                  : "bg-[#121212] text-[#A1A1AA] hover:text-white"
              )}
            >
              {sym}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <div className="p-2 bg-[#121212] text-center">
          <p className="text-[10px] text-[#A1A1AA] uppercase">Trading Days</p>
          <p className="text-lg font-mono font-bold text-white">{activeSummary.total_trading_days}</p>
        </div>
        <div className="p-2 bg-[#121212] text-center">
          <p className="text-[10px] text-[#A1A1AA] uppercase">Total P/L</p>
          <p className={cn("text-lg font-mono font-bold", activeSummary.total_pnl >= 0 ? "text-[#00FF94]" : "text-[#FF0055]")}>
            {activeSummary.total_pnl >= 0 ? "+" : ""}${activeSummary.total_pnl?.toFixed(2)}
          </p>
        </div>
        <div className="p-2 bg-[#121212] text-center">
          <p className="text-[10px] text-[#A1A1AA] uppercase">Win / Loss Days</p>
          <p className="text-lg font-mono font-bold text-white">
            <span className="text-[#00FF94]">{activeSummary.win_days}</span>
            <span className="text-[#A1A1AA]"> / </span>
            <span className="text-[#FF0055]">{activeSummary.loss_days}</span>
          </p>
        </div>
        <div className="p-2 bg-[#121212] text-center">
          <p className="text-[10px] text-[#A1A1AA] uppercase">Avg Daily P/L</p>
          <p className={cn("text-lg font-mono font-bold", activeSummary.avg_daily_pnl >= 0 ? "text-[#00FF94]" : "text-[#FF0055]")}>
            {activeSummary.avg_daily_pnl >= 0 ? "+" : ""}${activeSummary.avg_daily_pnl?.toFixed(2)}
          </p>
        </div>
      </div>

      {/* Symbol stats bar (when >1 symbol exists) */}
      {symbols.length > 1 && activeSymbol === "ALL" && (
        <div className="grid grid-cols-2 gap-2 mb-3">
          {Object.entries(symbol_summary).map(([sym, ss]) => (
            <div key={sym} className="flex items-center justify-between p-2 bg-[#0a0a0a] border border-[#27272a]">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-3 w-3 text-[#A1A1AA]" />
                <span className="text-xs font-mono text-white">{sym}</span>
                <span className="text-[10px] text-[#A1A1AA]">{ss.total_trades} trades</span>
              </div>
              <div className="flex items-center gap-3 text-xs font-mono">
                <span className="text-[#A1A1AA]">WR: {ss.win_rate}%</span>
                <span className={cn(ss.total_pnl >= 0 ? "text-[#00FF94]" : "text-[#FF0055]")}>
                  {ss.total_pnl >= 0 ? "+" : ""}${ss.total_pnl.toFixed(2)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Heatmap Grid */}
      <HeatmapGrid heatmap={activeHeatmap} hoveredDay={hoveredDay} setHoveredDay={setHoveredDay} />

      {/* Hover tooltip */}
      {hoveredDay && (
        <div className="mt-3 p-3 bg-[#0a0a0a] border border-[#27272a] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-white">{hoveredDay.date}</span>
            {hoveredDay.trades > 0 && (
              hoveredDay.pnl >= 0
                ? <TrendingUp  className="h-4 w-4 text-[#00FF94]" />
                : <TrendingDown className="h-4 w-4 text-[#FF0055]" />
            )}
          </div>
          <div className="flex items-center gap-4 text-xs font-mono">
            <span className={cn(hoveredDay.pnl >= 0 ? "text-[#00FF94]" : "text-[#FF0055]")}>
              {hoveredDay.pnl >= 0 ? "+" : ""}${hoveredDay.pnl.toFixed(2)}
            </span>
            <span className="text-[#A1A1AA]">
              {hoveredDay.trades} trade{hoveredDay.trades !== 1 ? "s" : ""} (W:{hoveredDay.wins} L:{hoveredDay.losses})
            </span>
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="flex items-center justify-center gap-1 mt-3">
        <span className="text-[9px] text-[#A1A1AA] mr-1">Loss</span>
        <div className="w-3 h-3 bg-[#FF0055]" />
        <div className="w-3 h-3 bg-[#FF0055]/50" />
        <div className="w-3 h-3 bg-[#FF0055]/25" />
        <div className="w-3 h-3 bg-[#1a1a1a]" />
        <div className="w-3 h-3 bg-[#00FF94]/25" />
        <div className="w-3 h-3 bg-[#00FF94]/50" />
        <div className="w-3 h-3 bg-[#00FF94]" />
        <span className="text-[9px] text-[#A1A1AA] ml-1">Profit</span>
      </div>
    </div>
  );
}
