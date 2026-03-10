import { useState } from "react";
import axios from "axios";
import { cn, formatPrice } from "@/lib/utils";
import { 
  Play, RefreshCw, TrendingUp, TrendingDown, BarChart3,
  Calendar, Percent, DollarSign, Award, AlertTriangle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";
import OptimizationReport from "@/components/OptimizationReport";
import { SignalQualityAnalyzer } from "@/components/SignalQualityAnalyzer";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Backtest() {
  const [symbol, setSymbol] = useState("BTCUSDT");
  const [days, setDays] = useState(180);
  const [confidence, setConfidence] = useState(6);
  const [mode, setMode] = useState("partial");
  const [slMult, setSlMult] = useState(1.0);
  const [tpMult, setTpMult] = useState(2.5);
  const [sigThreshold, setSigThreshold] = useState(3.0);
  const [pullback, setPullback] = useState(false);
  const [loading, setLoading] = useState(false);
  const [optimizing, setOptimizing] = useState(false);
  const [results, setResults] = useState(null);
  const [optResults, setOptResults] = useState(null);

  const runBacktest = async () => {
    setLoading(true);
    setResults(null);
    try {
      const response = await axios.get(`${API}/backtest/${symbol}`, {
        params: { days, confidence, mode, sl_multiplier: slMult, tp_multiplier: tpMult,
                  signal_threshold: sigThreshold, use_pullback_entry: pullback,
                  tp1_mult: mode === "partial" ? 1.0 : undefined }
      });
      setResults(response.data);
      toast.success("Backtest completed");
    } catch (error) {
      console.error("Backtest error:", error);
      toast.error("Failed to run backtest");
    } finally {
      setLoading(false);
    }
  };

  const runOptimize = async () => {
    setOptimizing(true);
    setOptResults(null);
    try {
      const response = await axios.post(`${API}/analytics/backtest-optimize`, {
        symbols: [symbol], days
      });
      setOptResults(response.data?.results?.[symbol]);
      toast.success("Optimization completed");
    } catch (error) {
      toast.error("Optimization failed");
    } finally {
      setOptimizing(false);
    }
  };

  const symbols = [
    { value: "BTCUSDT",  label: "BTC/USDT" },
    { value: "ETHUSDT",  label: "ETH/USDT" },
    { value: "SOLUSDT",  label: "SOL/USDT" },
    { value: "BNBUSDT",  label: "BNB/USDT" },
    { value: "ARBUSDT",  label: "ARB/USDT" },
  ];

  return (
    <div className="space-y-6 animate-fade-in" data-testid="backtest-page">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-mono font-bold text-white tracking-tight">
            BACKTESTING ENGINE
          </h1>
          <p className="text-sm text-[#A1A1AA] mt-1">
            Test Supreme-50 strategy on historical data with realistic slippage
          </p>
        </div>
      </div>

      {/* Optimization Report – always visible at top */}
      <OptimizationReport />

      {/* Signal Quality Analyzer */}
      <div className="smi-card p-6" data-testid="signal-quality-section">
        <SignalQualityAnalyzer />
      </div>

      {/* Configuration Panel */}
      <div className="smi-card p-6">
        <h3 className="font-mono text-sm font-semibold text-white mb-6 uppercase tracking-wider flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-[#007AFF]" />
          Backtest Configuration
        </h3>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div>
            <label className="text-xs text-[#A1A1AA] uppercase mb-2 block">Symbol</label>
            <Select value={symbol} onValueChange={setSymbol}>
              <SelectTrigger className="w-full bg-[#121212] border-[#27272a] text-white">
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
          </div>

          <div>
            <label className="text-xs text-[#A1A1AA] uppercase mb-2 block">
              Period: {days} days
            </label>
            <Slider value={[days]} onValueChange={(v) => setDays(v[0])} min={7} max={90} step={1} className="mt-4" />
          </div>

          <div>
            <label className="text-xs text-[#A1A1AA] uppercase mb-2 block">Mode</label>
            <Select value={mode} onValueChange={setMode}>
              <SelectTrigger className="w-full bg-[#121212] border-[#27272a] text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-[#0a0a0a] border-[#27272a]">
                <SelectItem value="partial" className="text-white hover:bg-[#121212]">Partial TP (50%/50%)</SelectItem>
                <SelectItem value="full" className="text-white hover:bg-[#121212]">Full TP (100%)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-xs text-[#A1A1AA] uppercase mb-2 block">
              SL Width: {slMult} ATR
            </label>
            <Slider value={[slMult]} onValueChange={(v) => setSlMult(v[0])} min={0.5} max={2.0} step={0.1} className="mt-4" />
          </div>

          <div>
            <label className="text-xs text-[#A1A1AA] uppercase mb-2 block">
              TP Mult: {tpMult} ATR
            </label>
            <Slider value={[tpMult]} onValueChange={(v) => setTpMult(v[0])} min={0.5} max={5.0} step={0.1} className="mt-4" />
          </div>

          <div>
            <label className="text-xs text-[#A1A1AA] uppercase mb-2 block">
              Signal Threshold: {sigThreshold}
            </label>
            <Slider value={[sigThreshold]} onValueChange={(v) => setSigThreshold(v[0])} min={2.0} max={6.0} step={0.1} className="mt-4" />
          </div>

          <div className="flex items-center gap-3">
            <label className="text-xs text-[#A1A1AA] uppercase">Pullback Entry</label>
            <button onClick={() => setPullback(!pullback)}
              className={cn("px-3 py-1 text-xs font-mono border",
                pullback ? "bg-[#00FF94]/10 border-[#00FF94]/30 text-[#00FF94]"
                         : "bg-[#121212] border-[#27272a] text-[#A1A1AA]")}>
              {pullback ? "ON" : "OFF"}
            </button>
          </div>

          <div className="flex items-end gap-2">
            <Button onClick={runBacktest} disabled={loading}
              className="flex-1 bg-[#00FF94] text-black hover:bg-[#00FF94]/80 font-mono font-bold"
              data-testid="run-backtest-btn">
              {loading ? <><RefreshCw className="h-4 w-4 mr-2 animate-spin" />Running...</> :
                         <><Play className="h-4 w-4 mr-2" />Run</>}
            </Button>
            <Button onClick={runOptimize} disabled={optimizing} variant="outline"
              className="flex-1 border-[#007AFF]/50 text-[#007AFF] hover:bg-[#007AFF]/10 font-mono"
              data-testid="run-optimize-btn">
              {optimizing ? <><RefreshCw className="h-4 w-4 mr-1 animate-spin" />Opt...</> :
                            <>Optimize</>}
            </Button>
          </div>
        </div>

        {/* Optimization Results */}
        {optResults && (
          <div className="mt-4 p-3 bg-[#121212] border border-[#27272a]">
            <p className="text-xs text-white font-semibold mb-2">Optimization Result ({symbol})</p>
            {optResults.best_config ? (
              <div className="text-xs text-[#A1A1AA] space-y-1">
                <p>Best: <span className="text-white">{optResults.best_config.config_name}</span></p>
                <p>
                  WR: <span className={optResults.best_config.win_rate >= 60 ? "text-[#00FF94]" : "text-[#FFD600]"}>
                    {optResults.best_config.win_rate}%</span>
                  {" | "}PF: <span className={optResults.best_config.profit_factor >= 1.7 ? "text-[#00FF94]" : "text-[#FFD600]"}>
                    {optResults.best_config.profit_factor?.toFixed(2)}</span>
                  {" | "}EV: ${optResults.best_config.ev_per_trade?.toFixed(2)}
                  {" | "}{optResults.best_config.total_trades} trades
                  {" | "}DD: {optResults.best_config.max_drawdown?.toFixed(1)}%
                </p>
                {optResults.target_reached && (
                  <p className="text-[#00FF94] font-semibold">TARGET REACHED</p>
                )}
                <p className="text-[10px]">{optResults.configs_tested} configs tested | {(optResults.strong_configs || []).length} strong configs found</p>
              </div>
            ) : <p className="text-xs text-[#FF0055]">No valid results</p>}
          </div>
        )}

        <div className="mt-4 p-3 bg-[#121212] border border-[#27272a]">
          <p className="text-xs text-[#A1A1AA]">
            <strong className="text-white">Note:</strong> Backtest simulates realistic execution with slippage (0.02% - 0.1%). 
            Initial balance: $1,000 | Risk per trade: 1% | Position sizing based on ATR stop-loss distance.
          </p>
        </div>
      </div>

      {/* Results */}
      {results && (
        <>
          {results.error ? (
            <div className="smi-card p-6 text-center">
              <AlertTriangle className="h-12 w-12 text-[#FF0055] mx-auto mb-4" />
              <h3 className="text-lg font-mono text-white mb-2">Backtest Error</h3>
              <p className="text-sm text-[#A1A1AA]">{results.error}</p>
            </div>
          ) : (
            <>
              {/* Key Metrics */}
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
                <div className="smi-card p-4">
                  <p className="text-[10px] text-[#A1A1AA] uppercase">Total Return</p>
                  <p className={cn(
                    "text-xl font-mono font-bold",
                    results.total_return_pct >= 0 ? "text-[#00FF94]" : "text-[#FF0055]"
                  )}>
                    {results.total_return_pct >= 0 ? "+" : ""}{results.total_return_pct?.toFixed(2)}%
                  </p>
                </div>
                <div className="smi-card p-4">
                  <p className="text-[10px] text-[#A1A1AA] uppercase">Total P/L</p>
                  <p className={cn(
                    "text-xl font-mono font-bold",
                    results.total_pnl >= 0 ? "text-[#00FF94]" : "text-[#FF0055]"
                  )}>
                    ${results.total_pnl?.toFixed(2)}
                  </p>
                  <p className={cn(
                    "text-[10px] font-mono",
                    results.total_return_pct >= 0 ? "text-[#00FF94]/70" : "text-[#FF0055]/70"
                  )}>
                    {results.total_return_pct >= 0 ? "+" : ""}{results.total_return_pct?.toFixed(2)}% ROI
                  </p>
                </div>
                <div className="smi-card p-4">
                  <p className="text-[10px] text-[#A1A1AA] uppercase">Win Rate</p>
                  <p className={cn(
                    "text-xl font-mono font-bold",
                    results.win_rate >= 50 ? "text-[#00FF94]" : "text-[#FF0055]"
                  )}>
                    {results.win_rate?.toFixed(1)}%
                  </p>
                </div>
                <div className="smi-card p-4">
                  <p className="text-[10px] text-[#A1A1AA] uppercase">Total Trades</p>
                  <p className="text-xl font-mono font-bold text-white">
                    {results.total_trades}
                  </p>
                </div>
                <div className="smi-card p-4">
                  <p className="text-[10px] text-[#A1A1AA] uppercase">Max Drawdown</p>
                  <p className={cn(
                    "text-xl font-mono font-bold",
                    results.max_drawdown > 15 ? "text-[#FF0055]" : results.max_drawdown > 10 ? "text-[#FFD600]" : "text-white"
                  )}>
                    {results.max_drawdown?.toFixed(2)}%
                  </p>
                </div>
                <div className="smi-card p-4">
                  <p className="text-[10px] text-[#A1A1AA] uppercase">Profit Factor</p>
                  <p className={cn(
                    "text-xl font-mono font-bold",
                    results.profit_factor >= 1.5 ? "text-[#00FF94]" : results.profit_factor >= 1 ? "text-[#FFD600]" : "text-[#FF0055]"
                  )}>
                    {results.profit_factor?.toFixed(2)}
                  </p>
                </div>
                <div className="smi-card p-4">
                  <p className="text-[10px] text-[#A1A1AA] uppercase">Sharpe Ratio</p>
                  <p className={cn(
                    "text-xl font-mono font-bold",
                    results.sharpe_ratio >= 1 ? "text-[#00FF94]" : results.sharpe_ratio >= 0 ? "text-[#FFD600]" : "text-[#FF0055]"
                  )}>
                    {results.sharpe_ratio?.toFixed(2)}
                  </p>
                </div>
                <div className="smi-card p-4">
                  <p className="text-[10px] text-[#A1A1AA] uppercase">Final Balance</p>
                  <p className="text-xl font-mono font-bold text-white">
                    ${results.final_balance?.toFixed(0)}
                  </p>
                </div>
                {results.ev_per_trade !== undefined && (
                  <div className="smi-card p-4">
                    <p className="text-[10px] text-[#A1A1AA] uppercase">EV / Trade</p>
                    <p className={cn(
                      "text-xl font-mono font-bold",
                      results.ev_per_trade >= 0 ? "text-[#00FF94]" : "text-[#FF0055]"
                    )}>
                      ${results.ev_per_trade?.toFixed(2)}
                    </p>
                  </div>
                )}
                {results.mode && (
                  <div className="smi-card p-4">
                    <p className="text-[10px] text-[#A1A1AA] uppercase">Mode</p>
                    <p className="text-xl font-mono font-bold text-[#007AFF]">
                      {results.mode === "partial" ? "PARTIAL" : "FULL"}
                    </p>
                  </div>
                )}
                {results.tp1_hit_count !== undefined && (
                  <div className="smi-card p-4">
                    <p className="text-[10px] text-[#A1A1AA] uppercase">TP1 Hits</p>
                    <p className="text-xl font-mono font-bold text-[#FFD600]">
                      {results.tp1_hit_count}/{results.total_trades}
                    </p>
                  </div>
                )}
              </div>

              {/* Detailed Results */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Win/Loss Summary */}
                <div className="smi-card p-5">
                  <h3 className="font-mono text-sm font-semibold text-white mb-4 uppercase tracking-wider flex items-center gap-2">
                    <Award className="h-4 w-4 text-[#00FF94]" />
                    Trade Summary
                  </h3>

                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="p-4 bg-[#00FF94]/10 border border-[#00FF94]/30">
                      <div className="flex items-center gap-2 mb-2">
                        <TrendingUp className="h-5 w-5 text-[#00FF94]" />
                        <span className="text-sm text-[#00FF94]">Winning Trades</span>
                      </div>
                      <p className="text-3xl font-mono font-bold text-[#00FF94]">{results.winning_trades}</p>
                    </div>
                    <div className="p-4 bg-[#FF0055]/10 border border-[#FF0055]/30">
                      <div className="flex items-center gap-2 mb-2">
                        <TrendingDown className="h-5 w-5 text-[#FF0055]" />
                        <span className="text-sm text-[#FF0055]">Losing Trades</span>
                      </div>
                      <p className="text-3xl font-mono font-bold text-[#FF0055]">{results.losing_trades}</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between text-sm mb-2">
                        <span className="text-[#A1A1AA]">Win Rate</span>
                        <span className="font-mono text-white">{results.win_rate?.toFixed(1)}%</span>
                      </div>
                      <Progress 
                        value={results.win_rate} 
                        className="h-3 bg-[#27272a]"
                      />
                    </div>

                    <div className="p-3 bg-[#121212]">
                      <span className="text-xs text-[#A1A1AA]">Average Trade P/L</span>
                      <p className={cn(
                        "text-lg font-mono font-bold",
                        results.avg_trade_pnl >= 0 ? "text-[#00FF94]" : "text-[#FF0055]"
                      )}>
                        ${results.avg_trade_pnl?.toFixed(2)}
                      </p>
                    </div>

                    {results.best_trade && (
                      <div className="p-3 bg-[#00FF94]/10 border border-[#00FF94]/30">
                        <span className="text-xs text-[#00FF94]">Best Trade</span>
                        <div className="flex justify-between items-center">
                          <span className="font-mono text-white">{results.best_trade.direction}</span>
                          <span className="font-mono font-bold text-[#00FF94]">
                            +${results.best_trade.pnl?.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    )}

                    {results.worst_trade && (
                      <div className="p-3 bg-[#FF0055]/10 border border-[#FF0055]/30">
                        <span className="text-xs text-[#FF0055]">Worst Trade</span>
                        <div className="flex justify-between items-center">
                          <span className="font-mono text-white">{results.worst_trade.direction}</span>
                          <span className="font-mono font-bold text-[#FF0055]">
                            ${results.worst_trade.pnl?.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Trade History */}
                <div className="smi-card p-5">
                  <h3 className="font-mono text-sm font-semibold text-white mb-4 uppercase tracking-wider flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-[#007AFF]" />
                    Recent Trades (Last 20)
                  </h3>

                  <ScrollArea className="h-[400px]">
                    {results.trades?.length > 0 ? (
                      <div className="space-y-2">
                        {results.trades.map((trade, i) => (
                          <div 
                            key={i}
                            className={cn(
                              "p-3 bg-[#121212] border-l-2",
                              trade.pnl >= 0 ? "border-l-[#00FF94]" : "border-l-[#FF0055]"
                            )}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <Badge 
                                  variant="outline"
                                  className={cn(
                                    "text-xs",
                                    trade.direction === "LONG" ? "border-[#00FF94] text-[#00FF94]" : "border-[#FF0055] text-[#FF0055]"
                                  )}
                                >
                                  {trade.direction}
                                </Badge>
                                <Badge 
                                  variant="outline"
                                  className={cn(
                                    "text-xs",
                                    trade.result === "take_profit" ? "border-[#00FF94] text-[#00FF94]" :
                                    trade.result === "stop_loss" ? "border-[#FF0055] text-[#FF0055]" :
                                    "border-[#A1A1AA] text-[#A1A1AA]"
                                  )}
                                >
                                  {trade.result?.toUpperCase()}
                                </Badge>
                              </div>
                              <span className={cn(
                                "font-mono font-bold",
                                trade.pnl >= 0 ? "text-[#00FF94]" : "text-[#FF0055]"
                              )}>
                                {trade.pnl >= 0 ? "+" : ""}${trade.pnl?.toFixed(2)}
                              </span>
                            </div>
                            <div className="flex items-center gap-4 mt-2 text-xs text-[#A1A1AA]">
                              <span>Entry: ${formatPrice(trade.entry)}</span>
                              <span>Exit: ${formatPrice(trade.exit)}</span>
                              <span>{new Date(trade.time * 1000).toLocaleDateString()}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-[#A1A1AA] text-center py-8">No trades in this period</p>
                    )}
                  </ScrollArea>
                </div>
              </div>

              {/* Strategy Insights */}
              <div className="smi-card p-5">
                <h3 className="font-mono text-sm font-semibold text-white mb-4 uppercase tracking-wider">
                  Strategy Insights
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 bg-[#121212]">
                    <p className="text-xs text-[#A1A1AA] mb-2">Profit Factor Analysis</p>
                    <p className="text-sm text-white">
                      {results.profit_factor >= 2 
                        ? "Excellent strategy performance. Gross profit is significantly higher than losses."
                        : results.profit_factor >= 1.5
                        ? "Good strategy. Consider optimizing entry timing for better results."
                        : results.profit_factor >= 1
                        ? "Marginal edge. Risk management is crucial to stay profitable."
                        : "Strategy needs improvement. Review signal criteria and risk parameters."
                      }
                    </p>
                  </div>
                  <div className="p-4 bg-[#121212]">
                    <p className="text-xs text-[#A1A1AA] mb-2">Drawdown Assessment</p>
                    <p className="text-sm text-white">
                      {results.max_drawdown <= 10
                        ? "Excellent risk control. Drawdown well within acceptable limits."
                        : results.max_drawdown <= 15
                        ? "Acceptable drawdown. Consider reducing position size during losing streaks."
                        : "High drawdown detected. Review risk management parameters."
                      }
                    </p>
                  </div>
                  <div className="p-4 bg-[#121212]">
                    <p className="text-xs text-[#A1A1AA] mb-2">Recommendation</p>
                    <p className="text-sm text-white">
                      {results.win_rate >= 50 && results.profit_factor >= 1.5
                        ? "Strategy shows positive edge. Can be used for live paper trading with proper risk management."
                        : "Consider adjusting confidence threshold or timeframe alignment criteria."
                      }
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}
        </>
      )}

      {/* No Results Yet */}
      {!results && !loading && (
        <div className="smi-card p-12 text-center">
          <BarChart3 className="h-16 w-16 text-[#A1A1AA] mx-auto mb-4" />
          <h3 className="text-xl font-mono text-white mb-2">Ready to Backtest</h3>
          <p className="text-sm text-[#A1A1AA] max-w-md mx-auto">
            Configure your parameters above and click "Run Backtest" to test the Supreme-50 strategy on historical data.
          </p>
        </div>
      )}
    </div>
  );
}
