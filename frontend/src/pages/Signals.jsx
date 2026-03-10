import { useState, useEffect } from "react";
import axios from "axios";
import { SignalCard, SignalSummaryCard } from "@/components/SignalCard";
import { ScoreGauge } from "@/components/ScoreGauge";
import { cn, formatPrice } from "@/lib/utils";
import { RefreshCw, AlertCircle, Bell, BellOff, History, TrendingUp, TrendingDown, Award } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Signals() {
  const [selectedSymbol, setSelectedSymbol] = useState("BTCUSDT");
  const [signals, setSignals] = useState([]);
  const [signalHistory, setSignalHistory] = useState([]);
  const [signalStats, setSignalStats] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [alertsEnabled, setAlertsEnabled] = useState(false);

  const symbols = [
    { value: "BTCUSDT", label: "BTC/USDT" },
    { value: "ETHUSDT", label: "ETH/USDT" },
  ];

  const fetchSignals = async () => {
    setLoading(true);
    try {
      const [signalsRes, analysisRes, historyRes, statsRes] = await Promise.allSettled([
        axios.get(`${API}/analysis/signals/${selectedSymbol}`),
        axios.get(`${API}/analysis/full/${selectedSymbol}`),
        axios.get(`${API}/signals/history`, { params: { symbol: selectedSymbol, limit: 20 } }),
        axios.get(`${API}/signals/stats`)
      ]);
      
      // Defensive: ensure arrays are arrays, objects are objects
      const sigData = signalsRes.status === "fulfilled" && Array.isArray(signalsRes.value?.data) ? signalsRes.value.data : [];
      const analysisData = analysisRes.status === "fulfilled" && analysisRes.value?.data ? analysisRes.value.data : null;
      const histData = historyRes.status === "fulfilled" && Array.isArray(historyRes.value?.data) ? historyRes.value.data : [];
      const statsData = statsRes.status === "fulfilled" && statsRes.value?.data ? statsRes.value.data : null;
      
      setSignals(sigData);
      setAnalysis(analysisData);
      setSignalHistory(histData);
      setSignalStats(statsData);

      // Show notification for new signals
      if (alertsEnabled && sigData.length > 0) {
        toast.success(`${sigData.length} signal(s) detected for ${selectedSymbol}`, {
          description: `Direction: ${sigData[0].direction}`,
        });
      }
    } catch (error) {
      console.error("Failed to fetch signals:", error);
      toast.error("Failed to fetch signals");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSignals();
    const interval = setInterval(fetchSignals, 60000); // Refresh every minute
    return () => clearInterval(interval);
  }, [selectedSymbol]);

  const handleAlertsToggle = (enabled) => {
    setAlertsEnabled(enabled);
    if (enabled) {
      toast.success("Signal alerts enabled", {
        description: "You'll be notified when new signals appear"
      });
    } else {
      toast.info("Signal alerts disabled");
    }
  };

  return (
    <div className="space-y-6 animate-fade-in" data-testid="signals-page">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-mono font-bold text-white tracking-tight">
            TRADING SIGNALS
          </h1>
          <p className="text-sm text-[#A1A1AA] mt-1">
            AI-powered trading signals with entry, stop-loss, and take-profit levels
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Alerts Toggle */}
          <div className="flex items-center gap-2 px-3 py-2 bg-[#121212] border border-[#27272a]">
            {alertsEnabled ? (
              <Bell className="h-4 w-4 text-[#00FF94]" />
            ) : (
              <BellOff className="h-4 w-4 text-[#A1A1AA]" />
            )}
            <span className="text-xs text-[#A1A1AA] font-mono">Alerts</span>
            <Switch 
              checked={alertsEnabled} 
              onCheckedChange={handleAlertsToggle}
              data-testid="alerts-toggle"
            />
          </div>

          <Select value={selectedSymbol} onValueChange={setSelectedSymbol}>
            <SelectTrigger className="w-[140px] bg-[#121212] border-[#27272a] text-white" data-testid="signals-symbol-selector">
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

          <Button
            variant="ghost"
            size="icon"
            onClick={fetchSignals}
            disabled={loading}
            className="text-[#A1A1AA] hover:text-[#00FF94]"
            data-testid="signals-refresh-btn"
          >
            <RefreshCw className={cn("h-5 w-5", loading && "animate-spin")} />
          </Button>
        </div>
      </div>

      {/* Market Score Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {analysis?.score && (
          <div className="md:col-span-2">
            <ScoreGauge
              bullishScore={analysis.score.bullish_score}
              bearishScore={analysis.score.bearish_score}
              sentiment={analysis.score.overall_sentiment}
              confidence={analysis.score.confidence}
            />
          </div>
        )}
        
        {/* Current Price Info */}
        <div className="smi-card p-5">
          <h3 className="font-mono text-sm font-semibold text-white mb-4 uppercase tracking-wider">
            Current Price
          </h3>
          {analysis?.price && (
            <div>
              <div className="text-3xl font-mono font-bold text-white mb-2">
                ${formatPrice(analysis.price.price)}
              </div>
              <div className={cn(
                "text-sm font-mono",
                analysis.price.change_percentage_24h > 0 ? "text-[#00FF94]" : "text-[#FF0055]"
              )}>
                {analysis.price.change_percentage_24h > 0 ? "+" : ""}
                {analysis.price.change_percentage_24h.toFixed(2)}% (24h)
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Signal Cards */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-mono text-lg font-bold text-white">Active Signals</h2>
          <span className="text-xs text-[#A1A1AA] font-mono">
            {(signals || []).length} signal{(signals || []).length !== 1 ? 's' : ''} found
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2].map((i) => (
              <div key={i} className="smi-card p-4 animate-pulse">
                <div className="h-6 bg-[#121212] w-1/3 mb-4" />
                <div className="space-y-3">
                  <div className="h-4 bg-[#121212] w-full" />
                  <div className="h-4 bg-[#121212] w-2/3" />
                  <div className="h-4 bg-[#121212] w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : signals.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {signals.map((signal) => (
              <SignalCard key={signal.id || Math.random()} signal={signal} />
            ))}
          </div>
        ) : (
          <div className="smi-card p-8 text-center">
            <AlertCircle className="h-12 w-12 text-[#A1A1AA] mx-auto mb-4" />
            <h3 className="text-lg font-mono font-bold text-white mb-2">No Active Signals</h3>
            <p className="text-sm text-[#A1A1AA] max-w-md mx-auto">
              Trading signals are generated when multiple technical indicators align. 
              Check back later or try a different trading pair.
            </p>
          </div>
        )}
      </div>

      {/* Signal History & Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Signal Stats */}
        <div className="smi-card p-5">
          <h3 className="font-mono text-sm font-semibold text-white mb-4 uppercase tracking-wider flex items-center gap-2">
            <Award className="h-4 w-4 text-[#00FF94]" />
            Signal Statistics
          </h3>
          {signalStats ? (
            <div className="space-y-3">
              <div className="flex justify-between items-center p-2 bg-[#121212]">
                <span className="text-sm text-[#A1A1AA]">Total Signals</span>
                <span className="font-mono text-white font-bold">{signalStats.total_signals}</span>
              </div>
              <div className="flex justify-between items-center p-2 bg-[#121212]">
                <span className="text-sm text-[#A1A1AA]">Active</span>
                <span className="font-mono text-[#00FF94] font-bold">{signalStats.active}</span>
              </div>
              <div className="flex justify-between items-center p-2 bg-[#121212]">
                <span className="text-sm text-[#A1A1AA]">Triggered</span>
                <span className="font-mono text-white font-bold">{signalStats.triggered}</span>
              </div>
              <div className="flex justify-between items-center p-2 bg-[#121212]">
                <span className="text-sm text-[#A1A1AA]">Win Rate</span>
                <span className={cn(
                  "font-mono font-bold",
                  signalStats.win_rate >= 50 ? "text-[#00FF94]" : "text-[#FF0055]"
                )}>
                  {signalStats.win_rate}%
                </span>
              </div>
            </div>
          ) : (
            <p className="text-sm text-[#A1A1AA]">No stats available yet</p>
          )}
        </div>

        {/* Signal History */}
        <div className="lg:col-span-2 smi-card p-5">
          <h3 className="font-mono text-sm font-semibold text-white mb-4 uppercase tracking-wider flex items-center gap-2">
            <History className="h-4 w-4 text-[#007AFF]" />
            Recent Signal History
          </h3>
          {(signalHistory || []).length > 0 ? (
            <ScrollArea className="h-[300px]">
              <div className="space-y-2">
                {(signalHistory || []).map((signal, index) => (
                  <div 
                    key={signal.id || index}
                    className={cn(
                      "flex items-center justify-between p-3 bg-[#121212] border-l-2",
                      signal.direction === "LONG" ? "border-l-[#00FF94]" : "border-l-[#FF0055]"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      {signal.direction === "LONG" ? (
                        <TrendingUp className="h-4 w-4 text-[#00FF94]" />
                      ) : (
                        <TrendingDown className="h-4 w-4 text-[#FF0055]" />
                      )}
                      <div>
                        <span className="font-mono text-sm text-white">{signal.symbol}</span>
                        <span className={cn(
                          "ml-2 text-xs font-mono px-2 py-0.5",
                          signal.direction === "LONG" ? "bg-[#00FF94]/20 text-[#00FF94]" : "bg-[#FF0055]/20 text-[#FF0055]"
                        )}>
                          {signal.direction}
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-mono text-white">${formatPrice(signal.entry_price)}</p>
                      <p className="text-[10px] text-[#A1A1AA]">
                        {new Date(signal.timestamp).toLocaleDateString()} {new Date(signal.timestamp).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          ) : (
            <p className="text-sm text-[#A1A1AA] text-center py-8">No signal history yet. Signals will be recorded automatically.</p>
          )}
        </div>
      </div>

      {/* Signal Criteria Info */}
      <div className="smi-card p-5">
        <h3 className="font-mono text-sm font-semibold text-white mb-4 uppercase tracking-wider">
          Signal Generation Criteria
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
          <div className="p-3 bg-[#121212]">
            <span className="text-[#00FF94] font-mono text-xs">RSI</span>
            <p className="text-[#A1A1AA] mt-1">Oversold (&lt;35) or Overbought (&gt;65) conditions</p>
          </div>
          <div className="p-3 bg-[#121212]">
            <span className="text-[#00FF94] font-mono text-xs">MACD</span>
            <p className="text-[#A1A1AA] mt-1">Bullish/Bearish crossovers and momentum shifts</p>
          </div>
          <div className="p-3 bg-[#121212]">
            <span className="text-[#00FF94] font-mono text-xs">Bollinger Bands</span>
            <p className="text-[#A1A1AA] mt-1">Price touching upper/lower bands</p>
          </div>
          <div className="p-3 bg-[#121212]">
            <span className="text-[#00FF94] font-mono text-xs">EMA Trend</span>
            <p className="text-[#A1A1AA] mt-1">EMA 20/50 crossovers for trend confirmation</p>
          </div>
        </div>
      </div>
    </div>
  );
}
