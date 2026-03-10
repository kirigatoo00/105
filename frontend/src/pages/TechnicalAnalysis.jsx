import { useState } from "react";
import { useFullAnalysis, useCandles } from "@/hooks/useMarketData";
import { PriceChart } from "@/components/charts/PriceChart";
import { IndicatorPanel } from "@/components/IndicatorPanel";
import { ScoreGauge } from "@/components/ScoreGauge";
import { cn, formatPrice } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function TechnicalAnalysis() {
  const [selectedSymbol, setSelectedSymbol] = useState("BTCUSDT");
  const [selectedInterval, setSelectedInterval] = useState("1h");
  const { analysis, loading, error } = useFullAnalysis(selectedSymbol);

  const symbols = [
    { value: "BTCUSDT", label: "BTC/USDT" },
    { value: "ETHUSDT", label: "ETH/USDT" },
  ];

  const intervals = [
    { value: "1m", label: "1 Minute" },
    { value: "5m", label: "5 Minutes" },
    { value: "15m", label: "15 Minutes" },
    { value: "1h", label: "1 Hour" },
    { value: "4h", label: "4 Hours" },
    { value: "1d", label: "1 Day" },
  ];

  return (
    <div className="space-y-6 animate-fade-in" data-testid="technical-analysis-page">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-mono font-bold text-white tracking-tight">
            TECHNICAL ANALYSIS
          </h1>
          <p className="text-sm text-[#A1A1AA] mt-1">
            Supreme-50 indicators and market structure
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Select value={selectedSymbol} onValueChange={setSelectedSymbol}>
            <SelectTrigger className="w-[140px] bg-[#121212] border-[#27272a] text-white" data-testid="ta-symbol-selector">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-[#0a0a0a] border-[#27272a]">
              {symbols.map((s) => (
                <SelectItem key={s.value} value={s.value} className="text-white hover:bg-[#121212]">
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={selectedInterval} onValueChange={setSelectedInterval}>
            <SelectTrigger className="w-[140px] bg-[#121212] border-[#27272a] text-white" data-testid="ta-interval-selector">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-[#0a0a0a] border-[#27272a]">
              {intervals.map((i) => (
                <SelectItem key={i.value} value={i.value} className="text-white hover:bg-[#121212]">
                  {i.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Chart */}
        <div className="lg:col-span-8 smi-card p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-mono text-lg font-bold text-white">{selectedSymbol}</h2>
            {analysis?.price && (
              <span className="text-xl font-mono font-bold text-white">
                ${formatPrice(analysis.price.price)}
              </span>
            )}
          </div>
          <PriceChart symbol={selectedSymbol} height={500} />
        </div>

        {/* Right Panel */}
        <div className="lg:col-span-4 space-y-4">
          {/* Market Score */}
          {analysis?.score && (
            <ScoreGauge
              bullishScore={analysis.score.bullish_score}
              bearishScore={analysis.score.bearish_score}
              sentiment={analysis.score.overall_sentiment}
              confidence={analysis.score.confidence}
            />
          )}

          {/* Indicators */}
          <IndicatorPanel indicators={analysis?.indicators} />
        </div>
      </div>

      {/* Detailed Analysis Tabs */}
      <Tabs defaultValue="oscillators" className="w-full">
        <TabsList className="bg-[#0a0a0a] border border-[#27272a] p-1 rounded-none">
          <TabsTrigger 
            value="oscillators" 
            className="data-[state=active]:bg-[#00FF94] data-[state=active]:text-black rounded-none"
          >
            Oscillators
          </TabsTrigger>
          <TabsTrigger 
            value="moving-averages"
            className="data-[state=active]:bg-[#00FF94] data-[state=active]:text-black rounded-none"
          >
            Moving Averages
          </TabsTrigger>
          <TabsTrigger 
            value="volatility"
            className="data-[state=active]:bg-[#00FF94] data-[state=active]:text-black rounded-none"
          >
            Volatility
          </TabsTrigger>
        </TabsList>

        <TabsContent value="oscillators" className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* RSI Card */}
            <div className="smi-card p-4">
              <h4 className="font-mono text-sm font-semibold text-white mb-3">RSI (14)</h4>
              <div className="text-3xl font-mono font-bold text-white mb-2">
                {analysis?.indicators?.rsi?.toFixed(2) || "—"}
              </div>
              <div className={cn(
                "text-sm font-mono px-2 py-1 inline-block",
                analysis?.indicators?.rsi < 30 ? "bg-[#00FF94]/20 text-[#00FF94]" :
                analysis?.indicators?.rsi > 70 ? "bg-[#FF0055]/20 text-[#FF0055]" :
                "bg-[#A1A1AA]/20 text-[#A1A1AA]"
              )}>
                {analysis?.indicators?.rsi < 30 ? "OVERSOLD" :
                 analysis?.indicators?.rsi > 70 ? "OVERBOUGHT" : "NEUTRAL"}
              </div>
            </div>

            {/* Stochastic Card */}
            <div className="smi-card p-4">
              <h4 className="font-mono text-sm font-semibold text-white mb-3">Stochastic</h4>
              <div className="flex items-baseline gap-2 mb-2">
                <span className="text-3xl font-mono font-bold text-white">
                  {analysis?.indicators?.stochastic?.k?.toFixed(2) || "—"}
                </span>
                <span className="text-sm text-[#A1A1AA] font-mono">%K</span>
              </div>
              <div className={cn(
                "text-sm font-mono px-2 py-1 inline-block",
                analysis?.indicators?.stochastic?.k < 20 ? "bg-[#00FF94]/20 text-[#00FF94]" :
                analysis?.indicators?.stochastic?.k > 80 ? "bg-[#FF0055]/20 text-[#FF0055]" :
                "bg-[#A1A1AA]/20 text-[#A1A1AA]"
              )}>
                {analysis?.indicators?.stochastic?.k < 20 ? "OVERSOLD" :
                 analysis?.indicators?.stochastic?.k > 80 ? "OVERBOUGHT" : "NEUTRAL"}
              </div>
            </div>

            {/* MACD Card */}
            <div className="smi-card p-4">
              <h4 className="font-mono text-sm font-semibold text-white mb-3">MACD</h4>
              <div className="text-3xl font-mono font-bold text-white mb-2">
                {analysis?.indicators?.macd?.histogram?.toFixed(2) || "—"}
              </div>
              <div className={cn(
                "text-sm font-mono px-2 py-1 inline-block",
                analysis?.indicators?.macd?.histogram > 0 ? "bg-[#00FF94]/20 text-[#00FF94]" :
                "bg-[#FF0055]/20 text-[#FF0055]"
              )}>
                {analysis?.indicators?.macd?.histogram > 0 ? "BULLISH" : "BEARISH"}
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="moving-averages" className="mt-4">
          <div className="smi-card p-4">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {[
                { label: "MA 7", value: analysis?.indicators?.ma_7 },
                { label: "MA 25", value: analysis?.indicators?.ma_25 },
                { label: "MA 99", value: analysis?.indicators?.ma_99 },
                { label: "EMA 20", value: analysis?.indicators?.ema_20 },
                { label: "EMA 50", value: analysis?.indicators?.ema_50 },
                { label: "EMA 200", value: analysis?.indicators?.ema_200 },
              ].map((ma) => (
                <div key={ma.label} className="text-center p-3 bg-[#121212]">
                  <span className="text-[10px] text-[#A1A1AA] uppercase tracking-wider block mb-2">
                    {ma.label}
                  </span>
                  <span className="text-lg font-mono font-bold text-white">
                    {ma.value ? formatPrice(ma.value) : "—"}
                  </span>
                  {ma.value && analysis?.price?.price && (
                    <span className={cn(
                      "text-xs font-mono block mt-1",
                      analysis.price.price > ma.value ? "text-[#00FF94]" : "text-[#FF0055]"
                    )}>
                      {analysis.price.price > ma.value ? "Above" : "Below"}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="volatility" className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Bollinger Bands */}
            <div className="smi-card p-4">
              <h4 className="font-mono text-sm font-semibold text-white mb-4">Bollinger Bands</h4>
              <div className="space-y-3">
                <div className="flex justify-between items-center p-2 bg-[#121212]">
                  <span className="text-sm text-[#A1A1AA]">Upper Band</span>
                  <span className="font-mono text-[#FF0055]">
                    {formatPrice(analysis?.indicators?.bollinger?.upper)}
                  </span>
                </div>
                <div className="flex justify-between items-center p-2 bg-[#121212]">
                  <span className="text-sm text-[#A1A1AA]">Middle (SMA 20)</span>
                  <span className="font-mono text-white">
                    {formatPrice(analysis?.indicators?.bollinger?.middle)}
                  </span>
                </div>
                <div className="flex justify-between items-center p-2 bg-[#121212]">
                  <span className="text-sm text-[#A1A1AA]">Lower Band</span>
                  <span className="font-mono text-[#00FF94]">
                    {formatPrice(analysis?.indicators?.bollinger?.lower)}
                  </span>
                </div>
                <div className="flex justify-between items-center p-2 bg-[#121212]">
                  <span className="text-sm text-[#A1A1AA]">Bandwidth</span>
                  <span className="font-mono text-white">
                    {analysis?.indicators?.bollinger?.bandwidth?.toFixed(2)}%
                  </span>
                </div>
              </div>
            </div>

            {/* ADX */}
            <div className="smi-card p-4">
              <h4 className="font-mono text-sm font-semibold text-white mb-4">ADX (Trend Strength)</h4>
              <div className="text-4xl font-mono font-bold text-white mb-3">
                {analysis?.indicators?.adx?.toFixed(2) || "—"}
              </div>
              <div className={cn(
                "text-sm font-mono px-3 py-1 inline-block",
                analysis?.indicators?.adx > 25 ? "bg-[#00FF94]/20 text-[#00FF94]" :
                "bg-[#A1A1AA]/20 text-[#A1A1AA]"
              )}>
                {analysis?.indicators?.adx > 50 ? "STRONG TREND" :
                 analysis?.indicators?.adx > 25 ? "TRENDING" : "WEAK/NO TREND"}
              </div>
              <p className="text-xs text-[#A1A1AA] mt-3">
                ADX measures trend strength. Values above 25 indicate a trending market.
              </p>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
