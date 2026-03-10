import { cn } from "@/lib/utils";

export const FearGreedGauge = ({ value = 50, classification = "Neutral" }) => {
  const getColor = () => {
    if (value <= 25) return "#FF0055"; // Extreme Fear
    if (value <= 45) return "#FF6B35"; // Fear
    if (value <= 55) return "#FFD600"; // Neutral
    if (value <= 75) return "#7ED321"; // Greed
    return "#00FF94"; // Extreme Greed
  };

  const rotation = (value / 100) * 180 - 90; // Convert 0-100 to -90 to 90 degrees

  return (
    <div className="smi-card p-5" data-testid="fear-greed-gauge">
      <h3 className="font-mono text-sm font-semibold text-white mb-4 uppercase tracking-wider">
        Fear & Greed Index
      </h3>

      {/* Gauge */}
      <div className="relative w-full aspect-[2/1] overflow-hidden mb-4">
        {/* Background arc */}
        <div className="absolute inset-0 flex items-end justify-center">
          <div 
            className="w-full h-full rounded-t-full"
            style={{
              background: `conic-gradient(from 180deg at 50% 100%, 
                #FF0055 0deg, 
                #FF6B35 45deg, 
                #FFD600 90deg, 
                #7ED321 135deg, 
                #00FF94 180deg)`
            }}
          />
        </div>
        
        {/* Inner cutout */}
        <div 
          className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[70%] h-[70%] bg-[#0a0a0a] rounded-t-full"
        />

        {/* Needle */}
        <div 
          className="absolute bottom-0 left-1/2 origin-bottom transition-transform duration-1000"
          style={{ transform: `translateX(-50%) rotate(${rotation}deg)` }}
        >
          <div className="w-1 h-16 bg-white rounded-full" />
          <div className="w-3 h-3 bg-white rounded-full -mt-1 -ml-1" />
        </div>
      </div>

      {/* Value Display */}
      <div className="text-center">
        <div 
          className="text-4xl font-mono font-bold"
          style={{ color: getColor() }}
        >
          {value}
        </div>
        <div 
          className="text-sm font-mono uppercase tracking-wider mt-1 px-3 py-1 inline-block"
          style={{ 
            backgroundColor: `${getColor()}20`,
            color: getColor()
          }}
        >
          {classification}
        </div>
      </div>

      {/* Scale Labels */}
      <div className="flex justify-between mt-4 text-[10px] font-mono text-[#A1A1AA]">
        <span>EXTREME FEAR</span>
        <span>NEUTRAL</span>
        <span>EXTREME GREED</span>
      </div>
    </div>
  );
};

export const SentimentBar = ({ label, value, maxValue = 100 }) => {
  const percentage = (value / maxValue) * 100;
  const isPositive = value > maxValue / 2;

  return (
    <div className="flex flex-col gap-1" data-testid={`sentiment-bar-${label.toLowerCase()}`}>
      <div className="flex justify-between text-xs">
        <span className="text-[#A1A1AA] uppercase tracking-wider">{label}</span>
        <span className={cn(
          "font-mono font-bold",
          isPositive ? "text-[#00FF94]" : "text-[#FF0055]"
        )}>
          {value.toFixed(1)}%
        </span>
      </div>
      <div className="h-2 bg-[#121212] rounded-none overflow-hidden">
        <div 
          className={cn(
            "h-full transition-all duration-500",
            isPositive ? "bg-[#00FF94]" : "bg-[#FF0055]"
          )}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};
