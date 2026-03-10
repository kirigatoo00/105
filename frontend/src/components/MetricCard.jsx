import { cn, formatPrice, formatLargeNumber, formatPercentage, getPriceChangeClass } from "@/lib/utils";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

export const MetricCard = ({ 
  label, 
  value, 
  change, 
  prefix = "",
  suffix = "",
  decimals = 2,
  isLargeNumber = false,
  showChange = true,
  flash = null, // 'up' | 'down' | null
  className 
}) => {
  const formattedValue = isLargeNumber 
    ? formatLargeNumber(value) 
    : formatPrice(value, decimals);

  const TrendIcon = change > 0 ? TrendingUp : change < 0 ? TrendingDown : Minus;
  
  const getFlashClass = () => {
    if (flash === 'up') return 'animate-pulse bg-[#00FF94]/10 border-[#00FF94]/50';
    if (flash === 'down') return 'animate-pulse bg-[#FF0055]/10 border-[#FF0055]/50';
    return '';
  };
  
  return (
    <div 
      className={cn(
        "smi-card p-4 flex flex-col justify-between min-h-[100px] transition-all duration-300",
        getFlashClass(),
        className
      )}
      data-testid={`metric-${label?.toLowerCase().replace(/\s+/g, '-')}`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs text-[#A1A1AA] uppercase tracking-wider font-mono">
          {label}
        </span>
        {flash && (
          <span className={cn(
            "w-2 h-2 rounded-full animate-ping",
            flash === 'up' ? 'bg-[#00FF94]' : 'bg-[#FF0055]'
          )} />
        )}
      </div>
      
      <div className="mt-2">
        <div className="flex items-baseline gap-1">
          <span className={cn(
            "text-2xl font-mono font-bold transition-colors duration-300",
            flash === 'up' ? 'text-[#00FF94]' : flash === 'down' ? 'text-[#FF0055]' : 'text-white'
          )}>
            {prefix}{formattedValue}{suffix}
          </span>
        </div>
        
        {showChange && change !== undefined && (
          <div className={cn("flex items-center gap-1 mt-1", getPriceChangeClass(change))}>
            <TrendIcon className="h-3 w-3" />
            <span className="text-sm font-mono">
              {formatPercentage(change)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export const SmallMetricCard = ({ label, value, suffix = "", className }) => {
  return (
    <div className={cn("flex flex-col", className)} data-testid={`small-metric-${label?.toLowerCase().replace(/\s+/g, '-')}`}>
      <span className="text-[10px] text-[#A1A1AA] uppercase tracking-wider">
        {label}
      </span>
      <span className="text-sm font-mono text-white">
        {value}{suffix}
      </span>
    </div>
  );
};
