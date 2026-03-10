import { cn } from "@/lib/utils";

export const ScoreGauge = ({ 
  bullishScore = 50, 
  bearishScore = 50, 
  sentiment = "NEUTRAL",
  confidence = 0 
}) => {
  const getSentimentColor = () => {
    switch (sentiment) {
      case "BULLISH": return "#00FF94";
      case "BEARISH": return "#FF0055";
      default: return "#A1A1AA";
    }
  };

  return (
    <div className="smi-card p-5" data-testid="score-gauge">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-mono text-sm font-semibold text-white uppercase tracking-wider">
          Market Score
        </h3>
        <span 
          className="text-xs font-mono font-bold px-2 py-1"
          style={{ 
            backgroundColor: `${getSentimentColor()}20`,
            color: getSentimentColor()
          }}
        >
          {sentiment}
        </span>
      </div>

      {/* Score Bar */}
      <div className="relative h-3 bg-[#121212] rounded-none overflow-hidden mb-4">
        <div 
          className="absolute left-0 top-0 bottom-0 bg-[#00FF94] transition-all duration-500"
          style={{ width: `${bullishScore}%` }}
        />
        <div 
          className="absolute right-0 top-0 bottom-0 bg-[#FF0055] transition-all duration-500"
          style={{ width: `${bearishScore}%` }}
        />
        {/* Center marker */}
        <div className="absolute left-1/2 top-0 bottom-0 w-[2px] bg-white/50 -translate-x-1/2" />
      </div>

      {/* Score Labels */}
      <div className="flex justify-between text-xs font-mono">
        <div className="flex flex-col items-start">
          <span className="text-[#A1A1AA] uppercase tracking-wider text-[10px]">Bullish</span>
          <span className="text-[#00FF94] text-lg font-bold">{bullishScore.toFixed(1)}%</span>
        </div>
        <div className="flex flex-col items-center">
          <span className="text-[#A1A1AA] uppercase tracking-wider text-[10px]">Confidence</span>
          <span className="text-white text-lg font-bold">{confidence.toFixed(0)}%</span>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-[#A1A1AA] uppercase tracking-wider text-[10px]">Bearish</span>
          <span className="text-[#FF0055] text-lg font-bold">{bearishScore.toFixed(1)}%</span>
        </div>
      </div>
    </div>
  );
};

export const ConfidenceMeter = ({ value = 0, label = "Confidence" }) => {
  const getColor = () => {
    if (value >= 7) return "#00FF94";
    if (value >= 4) return "#FFD600";
    return "#FF0055";
  };

  return (
    <div className="flex flex-col gap-2" data-testid="confidence-meter">
      <div className="flex items-center justify-between">
        <span className="text-xs text-[#A1A1AA] uppercase tracking-wider">{label}</span>
        <span className="text-sm font-mono font-bold" style={{ color: getColor() }}>
          {value}/10
        </span>
      </div>
      <div className="flex gap-1">
        {[...Array(10)].map((_, i) => (
          <div
            key={i}
            className={cn(
              "flex-1 h-2 transition-colors",
              i < value ? "" : "bg-[#121212]"
            )}
            style={{ backgroundColor: i < value ? getColor() : undefined }}
          />
        ))}
      </div>
    </div>
  );
};
