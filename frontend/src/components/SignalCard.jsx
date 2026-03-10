import { cn, formatPrice } from "@/lib/utils";
import { ConfidenceMeter } from "./ScoreGauge";
import { ArrowUp, ArrowDown, Target, Shield, Award } from "lucide-react";

export const SignalCard = ({ signal }) => {
  const isLong = signal.direction === "LONG";
  const DirectionIcon = isLong ? ArrowUp : ArrowDown;

  return (
    <div 
      className={cn(
        "smi-card p-4",
        isLong ? "border-l-2 border-l-[#00FF94]" : "border-l-2 border-l-[#FF0055]"
      )}
      data-testid={`signal-${signal.id}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div 
            className={cn(
              "flex items-center justify-center w-8 h-8",
              isLong ? "bg-[#00FF94]/20" : "bg-[#FF0055]/20"
            )}
          >
            <DirectionIcon 
              className={cn("h-5 w-5", isLong ? "text-[#00FF94]" : "text-[#FF0055]")} 
            />
          </div>
          <div>
            <span className="font-mono text-base font-bold text-white">{signal.symbol}</span>
            <span 
              className={cn(
                "ml-2 text-xs font-mono font-bold px-2 py-0.5",
                isLong ? "bg-[#00FF94]/20 text-[#00FF94]" : "bg-[#FF0055]/20 text-[#FF0055]"
              )}
            >
              {signal.direction}
            </span>
          </div>
        </div>
        <span className="text-[10px] text-[#A1A1AA] font-mono">
          {new Date(signal.timestamp).toLocaleTimeString()}
        </span>
      </div>

      {/* Price Levels */}
      <div className="grid grid-cols-3 gap-4 mb-4">
        <div className="flex flex-col">
          <div className="flex items-center gap-1 text-[10px] text-[#A1A1AA] uppercase tracking-wider mb-1">
            <Target className="h-3 w-3" />
            <span>Entry</span>
          </div>
          <span className="font-mono text-sm text-white">${formatPrice(signal.entry_price)}</span>
        </div>
        <div className="flex flex-col">
          <div className="flex items-center gap-1 text-[10px] text-[#A1A1AA] uppercase tracking-wider mb-1">
            <Shield className="h-3 w-3 text-[#FF0055]" />
            <span>Stop Loss</span>
          </div>
          <span className="font-mono text-sm text-[#FF0055]">${formatPrice(signal.stop_loss)}</span>
        </div>
        <div className="flex flex-col">
          <div className="flex items-center gap-1 text-[10px] text-[#A1A1AA] uppercase tracking-wider mb-1">
            <Award className="h-3 w-3 text-[#00FF94]" />
            <span>Take Profit</span>
          </div>
          <span className="font-mono text-sm text-[#00FF94]">${formatPrice(signal.take_profit)}</span>
        </div>
      </div>

      {/* Risk/Reward and Confidence */}
      <div className="flex items-center justify-between mb-4 py-2 border-y border-[#27272a]">
        <div>
          <span className="text-[10px] text-[#A1A1AA] uppercase tracking-wider">R:R</span>
          <span className="ml-2 font-mono text-sm text-white font-bold">1:{signal.risk_reward || "N/A"}</span>
        </div>
        <ConfidenceMeter value={signal.confidence} />
      </div>

      {/* Reasons */}
      {(signal.reasons || []).length > 0 && (
        <div>
          <span className="text-[10px] text-[#A1A1AA] uppercase tracking-wider">Reasons</span>
          <ul className="mt-2 space-y-1">
            {(signal.reasons || []).map((reason, i) => (
              <li key={i} className="flex items-start gap-2 text-xs text-[#A1A1AA]">
                <span className="text-[#00FF94] mt-0.5">•</span>
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Signal Type & Regime (V4.7.1) */}
      {(signal.type || signal.regime) && (
        <div className="mt-2 flex items-center gap-2 text-[10px] font-mono text-[#555]">
          {signal.type && <span className="px-1.5 py-0.5 bg-[#121212] rounded text-[#A1A1AA]">{signal.type}</span>}
          {signal.regime && <span className="px-1.5 py-0.5 bg-[#121212] rounded text-[#A1A1AA]">{signal.regime}</span>}
        </div>
      )}
    </div>
  );
};

export const SignalSummaryCard = ({ signal }) => {
  const isLong = signal.direction === "LONG";
  
  return (
    <div 
      className={cn(
        "smi-card p-3 flex items-center justify-between",
        isLong ? "border-l-2 border-l-[#00FF94]" : "border-l-2 border-l-[#FF0055]"
      )}
      data-testid={`signal-summary-${signal.id}`}
    >
      <div className="flex items-center gap-3">
        <span className="font-mono text-sm font-bold text-white">{signal.symbol}</span>
        <span 
          className={cn(
            "text-xs font-mono font-bold px-2 py-0.5",
            isLong ? "bg-[#00FF94]/20 text-[#00FF94]" : "bg-[#FF0055]/20 text-[#FF0055]"
          )}
        >
          {signal.direction}
        </span>
      </div>
      <div className="flex items-center gap-4">
        <span className="text-xs text-[#A1A1AA] font-mono">
          Entry: ${formatPrice(signal.entry_price)}
        </span>
        <span className="text-xs font-mono text-white font-bold">
          {signal.confidence}/10
        </span>
      </div>
    </div>
  );
};
