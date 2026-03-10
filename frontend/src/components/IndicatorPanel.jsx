import { cn, formatPrice, getIndicatorStatus } from "@/lib/utils";
import { TrendingUp, TrendingDown, Minus, Activity } from "lucide-react";

export const IndicatorBadge = ({ name, value, status }) => {
  const getStatusColor = () => {
    switch (status) {
      case "bullish":
      case "oversold":
        return { bg: "bg-[#00FF94]/15", text: "text-[#00FF94]", border: "border-[#00FF94]/30" };
      case "bearish":
      case "overbought":
        return { bg: "bg-[#FF0055]/15", text: "text-[#FF0055]", border: "border-[#FF0055]/30" };
      default:
        return { bg: "bg-[#A1A1AA]/15", text: "text-[#A1A1AA]", border: "border-[#A1A1AA]/30" };
    }
  };

  const colors = getStatusColor();

  return (
    <div 
      className={cn(
        "flex items-center justify-between px-3 py-2 border",
        colors.bg,
        colors.border
      )}
      data-testid={`indicator-badge-${name}`}
    >
      <span className="text-xs font-mono uppercase tracking-wider text-[#A1A1AA]">
        {name}
      </span>
      <span className={cn("font-mono text-sm font-bold", colors.text)}>
        {typeof value === "number" ? value.toFixed(2) : value}
      </span>
    </div>
  );
};

export const IndicatorPanel = ({ indicators }) => {
  if (!indicators) {
    return (
      <div className="smi-card p-4" data-testid="indicators-loading">
        <h3 className="font-mono text-sm font-semibold text-white mb-4 uppercase tracking-wider">
          Technical Indicators
        </h3>
        <div className="animate-pulse space-y-2">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-10 bg-[#121212] rounded-none" />
          ))}
        </div>
      </div>
    );
  }

  const rsiStatus = getIndicatorStatus("rsi", indicators.rsi);
  const macdStatus = getIndicatorStatus("macd", indicators.macd);

  return (
    <div className="smi-card p-4" data-testid="indicator-panel">
      <h3 className="font-mono text-sm font-semibold text-white mb-4 uppercase tracking-wider">
        Technical Indicators
      </h3>
      
      <div className="space-y-3">
        {/* RSI */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-[#A1A1AA] uppercase tracking-wider">RSI (14)</span>
            <span className={cn(
              "text-[10px] font-mono px-2 py-0.5",
              rsiStatus.sentiment === "bullish" ? "bg-[#00FF94]/20 text-[#00FF94]" :
              rsiStatus.sentiment === "bearish" ? "bg-[#FF0055]/20 text-[#FF0055]" :
              "bg-[#A1A1AA]/20 text-[#A1A1AA]"
            )}>
              {(rsiStatus.status || rsiStatus.label || "N/A").toUpperCase()}
            </span>
          </div>
          <div className="relative h-2 bg-[#121212] rounded-none overflow-hidden">
            <div 
              className="absolute left-0 top-0 bottom-0 bg-gradient-to-r from-[#FF0055] via-[#FFD600] to-[#00FF94]"
              style={{ width: '100%' }}
            />
            <div 
              className="absolute top-0 bottom-0 w-1 bg-white border border-[#0a0a0a]"
              style={{ left: `${indicators.rsi || 50}%`, transform: 'translateX(-50%)' }}
            />
          </div>
          <div className="flex justify-between mt-1 text-[10px] text-[#A1A1AA] font-mono">
            <span>0</span>
            <span className="font-bold text-white">{indicators.rsi?.toFixed(1) || "—"}</span>
            <span>100</span>
          </div>
        </div>

        {/* MACD */}
        <div className="border-t border-[#27272a] pt-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-[#A1A1AA] uppercase tracking-wider">MACD</span>
            <span className={cn(
              "text-[10px] font-mono px-2 py-0.5",
              indicators.macd?.histogram > 0 ? "bg-[#00FF94]/20 text-[#00FF94]" :
              "bg-[#FF0055]/20 text-[#FF0055]"
            )}>
              {indicators.macd?.histogram > 0 ? "BULLISH" : "BEARISH"}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-xs font-mono">
            <div>
              <span className="text-[#A1A1AA] text-[10px]">MACD</span>
              <p className="text-white">{indicators.macd?.macd?.toFixed(2) || "—"}</p>
            </div>
            <div>
              <span className="text-[#A1A1AA] text-[10px]">Signal</span>
              <p className="text-white">{indicators.macd?.signal?.toFixed(2) || "—"}</p>
            </div>
            <div>
              <span className="text-[#A1A1AA] text-[10px]">Histogram</span>
              <p className={cn(
                indicators.macd?.histogram > 0 ? "text-[#00FF94]" : "text-[#FF0055]"
              )}>
                {indicators.macd?.histogram?.toFixed(2) || "—"}
              </p>
            </div>
          </div>
        </div>

        {/* Bollinger Bands */}
        <div className="border-t border-[#27272a] pt-3">
          <span className="text-xs text-[#A1A1AA] uppercase tracking-wider">Bollinger Bands</span>
          <div className="grid grid-cols-3 gap-2 mt-2 text-xs font-mono">
            <div>
              <span className="text-[#A1A1AA] text-[10px]">Upper</span>
              <p className="text-[#FF0055]">{formatPrice(indicators.bollinger?.upper)}</p>
            </div>
            <div>
              <span className="text-[#A1A1AA] text-[10px]">Middle</span>
              <p className="text-white">{formatPrice(indicators.bollinger?.middle)}</p>
            </div>
            <div>
              <span className="text-[#A1A1AA] text-[10px]">Lower</span>
              <p className="text-[#00FF94]">{formatPrice(indicators.bollinger?.lower)}</p>
            </div>
          </div>
        </div>

        {/* Moving Averages */}
        <div className="border-t border-[#27272a] pt-3">
          <span className="text-xs text-[#A1A1AA] uppercase tracking-wider">Moving Averages</span>
          <div className="grid grid-cols-2 gap-2 mt-2">
            <div className="flex justify-between text-xs font-mono py-1 px-2 bg-[#121212]">
              <span className="text-[#A1A1AA]">MA 7</span>
              <span className="text-white">{formatPrice(indicators.ma_7)}</span>
            </div>
            <div className="flex justify-between text-xs font-mono py-1 px-2 bg-[#121212]">
              <span className="text-[#A1A1AA]">MA 25</span>
              <span className="text-white">{formatPrice(indicators.ma_25)}</span>
            </div>
            <div className="flex justify-between text-xs font-mono py-1 px-2 bg-[#121212]">
              <span className="text-[#A1A1AA]">EMA 20</span>
              <span className="text-white">{formatPrice(indicators.ema_20)}</span>
            </div>
            <div className="flex justify-between text-xs font-mono py-1 px-2 bg-[#121212]">
              <span className="text-[#A1A1AA]">EMA 50</span>
              <span className="text-white">{formatPrice(indicators.ema_50)}</span>
            </div>
            <div className="flex justify-between text-xs font-mono py-1 px-2 bg-[#121212]">
              <span className="text-[#A1A1AA]">EMA 200</span>
              <span className="text-white">{formatPrice(indicators.ema_200)}</span>
            </div>
            <div className="flex justify-between text-xs font-mono py-1 px-2 bg-[#121212]">
              <span className="text-[#A1A1AA]">ADX</span>
              <span className="text-white">{indicators.adx?.toFixed(2) || "—"}</span>
            </div>
          </div>
        </div>

        {/* Stochastic */}
        <div className="border-t border-[#27272a] pt-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-[#A1A1AA] uppercase tracking-wider">Stochastic</span>
            <span className={cn(
              "text-[10px] font-mono px-2 py-0.5",
              indicators.stochastic?.k < 20 ? "bg-[#00FF94]/20 text-[#00FF94]" :
              indicators.stochastic?.k > 80 ? "bg-[#FF0055]/20 text-[#FF0055]" :
              "bg-[#A1A1AA]/20 text-[#A1A1AA]"
            )}>
              {indicators.stochastic?.k < 20 ? "OVERSOLD" :
               indicators.stochastic?.k > 80 ? "OVERBOUGHT" : "NEUTRAL"}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs font-mono">
            <div>
              <span className="text-[#A1A1AA] text-[10px]">%K</span>
              <p className="text-white">{indicators.stochastic?.k?.toFixed(2) || "—"}</p>
            </div>
            <div>
              <span className="text-[#A1A1AA] text-[10px]">%D</span>
              <p className="text-white">{indicators.stochastic?.d?.toFixed(2) || "—"}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
