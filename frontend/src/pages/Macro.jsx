import { useState, useEffect } from "react";
import axios from "axios";
import { cn, formatPrice, formatPercentage, getPriceChangeClass } from "@/lib/utils";
import { 
  RefreshCw, TrendingUp, TrendingDown, DollarSign, Newspaper, 
  AlertTriangle, CheckCircle2, MinusCircle, Globe, BarChart3,
  ExternalLink, Zap
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Macro() {
  const [macroData, setMacroData] = useState(null);
  const [supremeVerdict, setSupremeVerdict] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [macroRes, verdictRes] = await Promise.all([
        axios.get(`${API}/macro/data`),
        axios.get(`${API}/macro/supreme-verdict/BTCUSDT`)
      ]);
      setMacroData(macroRes.data);
      setSupremeVerdict(verdictRes.data);
    } catch (error) {
      console.error("Failed to fetch macro data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 60000); // Refresh every minute
    return () => clearInterval(interval);
  }, []);

  const getVerdictStyle = (verdict) => {
    switch (verdict) {
      case "STRONG BUY": return { bg: "bg-[#00FF94]", text: "text-black", border: "border-[#00FF94]" };
      case "BUY": return { bg: "bg-[#00FF94]/80", text: "text-black", border: "border-[#00FF94]" };
      case "STRONG SELL": return { bg: "bg-[#FF0055]", text: "text-white", border: "border-[#FF0055]" };
      case "SELL": return { bg: "bg-[#FF0055]/80", text: "text-white", border: "border-[#FF0055]" };
      default: return { bg: "bg-[#FFD600]", text: "text-black", border: "border-[#FFD600]" };
    }
  };

  const getImpactColor = (impact) => {
    switch (impact) {
      case "high": return "bg-[#FF0055]/20 text-[#FF0055] border-[#FF0055]/50";
      case "medium": return "bg-[#FFD600]/20 text-[#FFD600] border-[#FFD600]/50";
      default: return "bg-[#A1A1AA]/20 text-[#A1A1AA] border-[#A1A1AA]/50";
    }
  };

  const getSentimentIcon = (sentiment) => {
    switch (sentiment) {
      case "bullish": return <TrendingUp className="h-4 w-4 text-[#00FF94]" />;
      case "bearish": return <TrendingDown className="h-4 w-4 text-[#FF0055]" />;
      default: return <MinusCircle className="h-4 w-4 text-[#A1A1AA]" />;
    }
  };

  const indices = macroData?.indices || {};
  const indicators = macroData?.economic_indicators || {};
  const news = macroData?.news || [];

  return (
    <div className="space-y-6 animate-fade-in" data-testid="macro-page">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-mono font-bold text-white tracking-tight">
            MACRO & FUNDAMENTALS
          </h1>
          <p className="text-sm text-[#A1A1AA] mt-1">
            Global market indices, economic indicators & market-moving news
          </p>
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={fetchData}
          disabled={loading}
          className="text-[#A1A1AA] hover:text-[#00FF94]"
          data-testid="macro-refresh-btn"
        >
          <RefreshCw className={cn("h-5 w-5", loading && "animate-spin")} />
        </Button>
      </div>

      {/* Supreme Verdict Card */}
      {supremeVerdict?.macro_impact && (
        <div className="smi-card p-6 border-2" style={{ borderColor: getVerdictStyle(supremeVerdict.macro_impact.supreme_verdict).border.replace('border-', '') }}>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className={cn(
                "px-6 py-3 font-mono text-xl font-black tracking-wider",
                getVerdictStyle(supremeVerdict.macro_impact.supreme_verdict).bg,
                getVerdictStyle(supremeVerdict.macro_impact.supreme_verdict).text
              )}>
                <Zap className="inline h-5 w-5 mr-2" />
                {supremeVerdict.macro_impact.supreme_verdict}
              </div>
              <div>
                <p className="text-sm text-[#A1A1AA]">SUPREME VERDICT</p>
                <p className="text-2xl font-mono font-bold text-white">
                  BTC ${formatPrice(supremeVerdict.price)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-[10px] text-[#A1A1AA] uppercase">Technical</p>
                <p className={cn(
                  "text-lg font-mono font-bold",
                  supremeVerdict.macro_impact.original_score.bullish > 50 ? "text-[#00FF94]" : "text-[#FF0055]"
                )}>
                  {supremeVerdict.macro_impact.original_score.bullish.toFixed(1)}%
                </p>
              </div>
              <div>
                <p className="text-[10px] text-[#A1A1AA] uppercase">Macro Adj.</p>
                <p className={cn(
                  "text-lg font-mono font-bold",
                  supremeVerdict.macro_impact.macro_adjustment > 0 ? "text-[#00FF94]" : 
                  supremeVerdict.macro_impact.macro_adjustment < 0 ? "text-[#FF0055]" : "text-white"
                )}>
                  {supremeVerdict.macro_impact.macro_adjustment > 0 ? "+" : ""}
                  {supremeVerdict.macro_impact.macro_adjustment}%
                </p>
              </div>
              <div>
                <p className="text-[10px] text-[#A1A1AA] uppercase">Confidence</p>
                <p className="text-lg font-mono font-bold text-white">
                  {supremeVerdict.macro_impact.confidence.toFixed(0)}%
                </p>
              </div>
            </div>
          </div>

          {/* Factors */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 pt-4 border-t border-[#27272a]">
            <div>
              <p className="text-xs text-[#00FF94] font-mono mb-2 flex items-center gap-2">
                <TrendingUp className="h-3 w-3" /> BULLISH FACTORS
              </p>
              {supremeVerdict.macro_impact.bullish_factors.length > 0 ? (
                <ul className="space-y-1">
                  {supremeVerdict.macro_impact.bullish_factors.map((f, i) => (
                    <li key={i} className="text-sm text-[#A1A1AA] flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#00FF94] mt-0.5 flex-shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[#A1A1AA]">No significant bullish factors</p>
              )}
            </div>
            <div>
              <p className="text-xs text-[#FF0055] font-mono mb-2 flex items-center gap-2">
                <TrendingDown className="h-3 w-3" /> BEARISH FACTORS
              </p>
              {supremeVerdict.macro_impact.bearish_factors.length > 0 ? (
                <ul className="space-y-1">
                  {supremeVerdict.macro_impact.bearish_factors.map((f, i) => (
                    <li key={i} className="text-sm text-[#A1A1AA] flex items-start gap-2">
                      <AlertTriangle className="h-4 w-4 text-[#FF0055] mt-0.5 flex-shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-[#A1A1AA]">No significant bearish factors</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Market Indices */}
      <div className="smi-card p-5">
        <h3 className="font-mono text-sm font-semibold text-white mb-4 uppercase tracking-wider flex items-center gap-2">
          <Globe className="h-4 w-4 text-[#007AFF]" />
          Market Indices & Correlated Assets
        </h3>
        
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {Object.entries(indices).map(([key, data]) => (
            <div key={key} className="p-3 bg-[#121212] border border-[#27272a]">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-[#A1A1AA] font-mono">{key}</span>
                {data.change_percent > 0 ? (
                  <TrendingUp className="h-4 w-4 text-[#00FF94]" />
                ) : data.change_percent < 0 ? (
                  <TrendingDown className="h-4 w-4 text-[#FF0055]" />
                ) : (
                  <MinusCircle className="h-4 w-4 text-[#A1A1AA]" />
                )}
              </div>
              <p className="text-lg font-mono font-bold text-white">
                {key === "DXY" || key === "VIX" ? data.price?.toFixed(2) : formatPrice(data.price)}
              </p>
              <p className={cn(
                "text-sm font-mono",
                getPriceChangeClass(data.change_percent)
              )}>
                {formatPercentage(data.change_percent)}
              </p>
            </div>
          ))}
        </div>

        {/* Index correlation hints */}
        <div className="mt-4 pt-4 border-t border-[#27272a] grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-[#A1A1AA]">
          <div className="flex items-start gap-2">
            <DollarSign className="h-4 w-4 text-[#FFD600] flex-shrink-0" />
            <span><strong className="text-white">DXY</strong>: Dollar strength = crypto weakness (inverse)</span>
          </div>
          <div className="flex items-start gap-2">
            <BarChart3 className="h-4 w-4 text-[#007AFF] flex-shrink-0" />
            <span><strong className="text-white">S&P/Nasdaq</strong>: Risk-on assets correlate with crypto</span>
          </div>
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-[#FF0055] flex-shrink-0" />
            <span><strong className="text-white">VIX &gt; 25</strong>: High fear = risk-off environment</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Economic Indicators */}
        <div className="smi-card p-5">
          <h3 className="font-mono text-sm font-semibold text-white mb-4 uppercase tracking-wider flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#00FF94]" />
            US Economic Indicators
          </h3>
          
          <div className="space-y-3">
            {Object.entries(indicators).map(([key, data]) => (
              <div key={key} className="flex items-center justify-between p-3 bg-[#121212]">
                <div>
                  <span className="text-sm font-mono text-white">
                    {key.replace("_", " ")}
                  </span>
                  <p className="text-[10px] text-[#A1A1AA]">
                    {data.date || "Latest"}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-lg font-mono font-bold text-white">
                    {key === "NFP" 
                      ? `${(data.value / 1000).toFixed(0)}K`
                      : key === "UNEMPLOYMENT" || key === "FED_RATE" || key === "GDP_GROWTH" || key === "CPI" || key === "CORE_CPI" || key === "RETAIL_SALES" || key === "CONSUMER_CONFIDENCE"
                        ? `${data.value?.toFixed(1)}${key !== "CONSUMER_CONFIDENCE" && key !== "ISM_PMI" ? "%" : ""}`
                        : data.value?.toFixed(1)}
                  </span>
                  {data.source === "BLS API" && (
                    <Badge variant="outline" className="ml-2 text-[10px] border-[#00FF94]/30 text-[#00FF94]">LIVE</Badge>
                  )}
                  {data.source === "estimate" && (
                    <Badge variant="outline" className="ml-2 text-[10px] border-[#A1A1AA]/30">EST</Badge>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 p-3 bg-[#121212] border border-dashed border-[#27272a]">
            <p className="text-xs text-[#A1A1AA]">
              <strong className="text-white">Impact on Crypto:</strong> High inflation & low rates tend to be bullish for BTC. 
              Rate hikes and tightening are bearish. Watch NFP for market volatility.
            </p>
          </div>
        </div>

        {/* Market News */}
        <div className="smi-card p-5">
          <h3 className="font-mono text-sm font-semibold text-white mb-4 uppercase tracking-wider flex items-center gap-2">
            <Newspaper className="h-4 w-4 text-[#FF0055]" />
            Market-Moving News
          </h3>
          
          <ScrollArea className="h-[350px]">
            <div className="space-y-3 pr-2">
              {news.length > 0 ? news.map((item, i) => (
                <a 
                  key={i}
                  href={item.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block p-3 bg-[#121212] hover:bg-[#1a1a1a] transition-colors border border-[#27272a] hover:border-[#3f3f46]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 flex-1">
                      {getSentimentIcon(item.sentiment)}
                      <div>
                        <p className="text-sm text-white line-clamp-2">{item.title}</p>
                        <div className="flex items-center gap-2 mt-2">
                          <span className="text-[10px] text-[#A1A1AA]">{item.source}</span>
                          <Badge variant="outline" className={cn("text-[10px] border", getImpactColor(item.impact))}>
                            {(item.impact || "").toUpperCase()}
                          </Badge>
                        </div>
                      </div>
                    </div>
                    <ExternalLink className="h-4 w-4 text-[#A1A1AA] flex-shrink-0" />
                  </div>
                </a>
              )) : (
                <p className="text-sm text-[#A1A1AA] text-center py-8">Loading news...</p>
              )}
            </div>
          </ScrollArea>
        </div>
      </div>
    </div>
  );
}
