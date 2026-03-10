import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { useMarketData, useOrderBook } from "@/hooks/useMarketData";
import { PriceChart } from "@/components/charts/PriceChart";
import { MetricCard, SmallMetricCard } from "@/components/MetricCard";
import { OrderBook } from "@/components/OrderBook";
import { ScoreGauge } from "@/components/ScoreGauge";
import { SignalSummaryCard } from "@/components/SignalCard";
import { IndicatorPanel } from "@/components/IndicatorPanel";
import { FearGreedGauge } from "@/components/FearGreedGauge";
import { PortfolioHeatmap } from "@/components/PortfolioHeatmap";
import OptimizationReport from "@/components/OptimizationReport";
import StrategyLeaderboard from "@/components/StrategyLeaderboard";
import { cn, formatPrice, formatLargeNumber, formatPercentage, getPriceChangeClass } from "@/lib/utils";
import { 
  RefreshCw, Wifi, WifiOff, Activity, Target, TrendingUp, TrendingDown, 
  Shield, AlertTriangle, DollarSign, Zap, BarChart3, Clock, Award,
  Layers, Crosshair, Power, Brain
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Dashboard() {
  const [selectedSymbol, setSelectedSymbol] = useState("BTCUSDT");
  const { data, loading, error, lastUpdated, refetch } = useMarketData(10000);
  const [priceFlash, setPriceFlash] = useState({ btc: null, eth: null });
  const prevPrices = useRef({ btc: null, eth: null });
  const [autoTradingEnabled, setAutoTradingEnabled] = useState(true);
  const [confidenceThreshold, setConfidenceThreshold] = useState(6.0);
  const [togglingAutoTrade, setTogglingAutoTrade] = useState(false);
  const [filtersStatus, setFiltersStatus] = useState(null);
  const [mlStatus, setMlStatus] = useState(null);
  const [compositeScores, setCompositeScores] = useState({});
  const [strategyPerf, setStrategyPerf] = useState(null);
  const [backtestWinRates, setBacktestWinRates] = useState(null);
  const [optProgress, setOptProgress] = useState(null);

  // Fetch filters status
  useEffect(() => {
    const fetchFilters = async () => {
      try {
        const res = await axios.get(`${API}/analytics/filters-status`);
        setFiltersStatus(res.data);
      } catch (e) { /* silent */ }
    };
    fetchFilters();
    const interval = setInterval(fetchFilters, 15000);
    return () => clearInterval(interval);
  }, []);

  // Fetch ML status
  useEffect(() => {
    const fetchMlStatus = async () => {
      try {
        const res = await axios.get(`${API}/bot/ml/status`);
        setMlStatus(res.data);
      } catch (e) { /* silent */ }
    };
    fetchMlStatus();
    const interval = setInterval(fetchMlStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  // Fetch composite scores for all open positions
  useEffect(() => {
    const fetchComposite = async () => {
      try {
        const res = await axios.get(`${API}/analytics/composite-score-all`);
        const map = {};
        (res.data.positions || []).forEach(p => { map[p.position_id] = p; });
        setCompositeScores(map);
      } catch (e) { /* silent */ }
    };
    fetchComposite();
    const interval = setInterval(fetchComposite, 20000);
    return () => clearInterval(interval);
  }, []);

  // Fetch strategy performance
  useEffect(() => {
    const fetchPerf = async () => {
      try {
        const res = await axios.get(`${API}/analytics/strategy-performance`);
        setStrategyPerf(res.data);
      } catch (e) { /* silent */ }
    };
    fetchPerf();
    const interval = setInterval(fetchPerf, 60000);
    return () => clearInterval(interval);
  }, []);

  // Fetch backtest win rates (cached – updates only on backtest run)
  useEffect(() => {
    const fetchBtWinRates = async () => {
      try {
        const res = await axios.get(`${API}/analytics/optimization-status`);
        setBacktestWinRates(res.data);
      } catch (e) { /* silent */ }
    };
    fetchBtWinRates();
    const interval = setInterval(fetchBtWinRates, 120000);
    return () => clearInterval(interval);
  }, []);

  // V4.4: WebSocket for optimization progress (zero latency) with polling fallback
  useEffect(() => {
    const wsUrl = process.env.REACT_APP_BACKEND_URL?.replace("https://", "wss://").replace("http://", "ws://");
    let ws = null;
    let pollInterval = null;
    let reconnectTimeout = null;

    const connectWs = () => {
      if (!wsUrl) return startPolling();
      try {
        ws = new WebSocket(`${wsUrl}/ws/optimization`);
        ws.onopen = () => {
          // WS connected — stop polling
          if (pollInterval) { clearInterval(pollInterval); pollInterval = null; }
          const ping = setInterval(() => {
            if (ws?.readyState === WebSocket.OPEN) ws.send("ping");
          }, 15000);
          ws._ping = ping;
        };
        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data);
            if (msg.type === "opt_progress") setOptProgress(msg.data);
          } catch (e) { /* parse error */ }
        };
        ws.onclose = () => {
          if (ws?._ping) clearInterval(ws._ping);
          startPolling();
          reconnectTimeout = setTimeout(connectWs, 10000);
        };
        ws.onerror = () => ws?.close();
      } catch (e) { startPolling(); }
    };

    const startPolling = () => {
      if (pollInterval) return;
      const fetchProgress = async () => {
        try {
          const res = await axios.get(`${API}/analytics/optimization-progress`);
          setOptProgress(res.data);
        } catch (e) { /* silent */ }
      };
      fetchProgress();
      pollInterval = setInterval(fetchProgress, 8000);
    };

    connectWs();
    return () => {
      if (ws) { if (ws._ping) clearInterval(ws._ping); ws.close(); }
      if (pollInterval) clearInterval(pollInterval);
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
    };
  }, []);

  // Sync settings from backend
  useEffect(() => {
    if (data?.paper_trading?.settings) {
      setAutoTradingEnabled(data.paper_trading.settings.auto_trading_enabled ?? true);
      setConfidenceThreshold(data.paper_trading.settings.min_confidence_threshold ?? 6.0);
    }
  }, [data?.paper_trading?.settings]);

  const handleToggleAutoTrading = async () => {
    setTogglingAutoTrade(true);
    try {
      const newState = !autoTradingEnabled;
      await axios.post(`${API}/paper-trading/toggle-auto-trading`, { enabled: newState });
      setAutoTradingEnabled(newState);
      toast.success(`Auto-trading ${newState ? 'ENABLED' : 'DISABLED'}`);
    } catch (error) {
      toast.error("Failed to toggle auto-trading");
    } finally {
      setTogglingAutoTrade(false);
    }
  };

  const handleConfidenceChange = async (value) => {
    setConfidenceThreshold(value[0]);
    try {
      await axios.post(`${API}/paper-trading/set-confidence-threshold`, { threshold: value[0] });
    } catch (error) {
      console.error("Failed to update confidence threshold");
    }
  };

  useEffect(() => {
    if (data?.prices?.BTCUSDT?.price && prevPrices.current.btc !== null) {
      const diff = data.prices.BTCUSDT.price - prevPrices.current.btc;
      if (diff !== 0) {
        setPriceFlash(prev => ({ ...prev, btc: diff > 0 ? 'up' : 'down' }));
        setTimeout(() => setPriceFlash(prev => ({ ...prev, btc: null })), 500);
      }
    }
    if (data?.prices?.ETHUSDT?.price && prevPrices.current.eth !== null) {
      const diff = data.prices.ETHUSDT.price - prevPrices.current.eth;
      if (diff !== 0) {
        setPriceFlash(prev => ({ ...prev, eth: diff > 0 ? 'up' : 'down' }));
        setTimeout(() => setPriceFlash(prev => ({ ...prev, eth: null })), 500);
      }
    }
    prevPrices.current = {
      btc: data?.prices?.BTCUSDT?.price || prevPrices.current.btc,
      eth: data?.prices?.ETHUSDT?.price || prevPrices.current.eth
    };
  }, [data?.prices?.BTCUSDT?.price, data?.prices?.ETHUSDT?.price]);

  const symbols = [
    { value: "BTCUSDT", label: "BTC/USDT" },
    { value: "ETHUSDT", label: "ETH/USDT" },
    { value: "SOLUSDT", label: "SOL/USDT" },
    { value: "BNBUSDT", label: "BNB/USDT" },
    { value: "ARBUSDT", label: "ARB/USDT" },
  ];

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4" data-testid="dashboard-error">
        <WifiOff className="h-12 w-12 text-[#FF0055]" />
        <h2 className="text-xl font-mono text-white">Connection Error</h2>
        <p className="text-[#A1A1AA]">Failed to fetch market data</p>
        <Button onClick={refetch} className="smi-btn-primary" data-testid="retry-btn">
          Retry Connection
        </Button>
      </div>
    );
  }

  const btcPrice = data?.prices?.BTCUSDT;
  const ethPrice = data?.prices?.ETHUSDT;
  const score = data?.score;
  const fearGreed = data?.fear_greed;
  const indicators = data?.indicators;
  const supremeVerdict = data?.supreme_verdict;
  const paperTrading = data?.paper_trading;
  const marketRegime = data?.market_regime;
  const multiTimeframe = data?.multi_timeframe;
  const liquidity = data?.liquidity;

  const getVerdictStyle = (verdict) => {
    if (!verdict) return { bg: "bg-[#27272a]", text: "text-white" };
    if (verdict.includes("BUY")) return { bg: "bg-[#00FF94]", text: "text-black" };
    if (verdict.includes("SELL")) return { bg: "bg-[#FF0055]", text: "text-white" };
    return { bg: "bg-[#FFD600]", text: "text-black" };
  };

  const getRegimeColor = (regime) => {
    switch (regime) {
      case "TREND": return "text-[#00FF94]";
      case "RANGE": return "text-[#FFD600]";
      case "HIGH_VOLATILITY": return "text-[#FF0055]";
      case "LOW_VOLATILITY": return "text-[#007AFF]";
      default: return "text-[#A1A1AA]";
    }
  };

  return (
    <div className="space-y-6 animate-fade-in" data-testid="dashboard">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-mono font-bold text-white tracking-tight">
            SUPREME MARKET INTELLIGENCE
          </h1>
          <p className="text-sm text-[#A1A1AA] mt-1">
            Real-time quantitative trading platform
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <Select value={selectedSymbol} onValueChange={setSelectedSymbol}>
            <SelectTrigger className="w-[140px] bg-[#121212] border-[#27272a] text-white" data-testid="symbol-selector">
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
            onClick={refetch}
            disabled={loading}
            className="text-[#A1A1AA] hover:text-[#00FF94]"
            data-testid="refresh-btn"
          >
            <RefreshCw className={cn("h-5 w-5", loading && "animate-spin")} />
          </Button>

          <div className="flex items-center gap-2 px-3 py-1.5 bg-[#121212] border border-[#27272a]">
            <Activity className="h-3 w-3 text-[#00FF94]" />
            <div className={cn(
              "w-2 h-2 rounded-full",
              loading ? "bg-[#FFD600] animate-pulse" : "bg-[#00FF94] animate-pulse"
            )} />
            <span className="text-xs text-[#00FF94] font-mono font-bold">LIVE</span>
            <span className="text-xs text-[#A1A1AA] font-mono hidden sm:inline">
              {lastUpdated ? lastUpdated.toLocaleTimeString() : "..."}
            </span>
          </div>
        </div>
      </div>

      {/* Top Metrics Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <MetricCard
          label="Bitcoin"
          value={btcPrice?.price}
          change={btcPrice?.change_percentage_24h}
          prefix="$"
          decimals={2}
          flash={priceFlash.btc}
        />
        <MetricCard
          label="Ethereum"
          value={ethPrice?.price}
          change={ethPrice?.change_percentage_24h}
          prefix="$"
          decimals={2}
          flash={priceFlash.eth}
        />
        <MetricCard
          label="24h Volume"
          value={btcPrice?.volume_24h}
          isLargeNumber={true}
          showChange={false}
        />
        <MetricCard
          label="Virtual Balance"
          value={paperTrading?.account?.balance}
          prefix="$"
          decimals={2}
          change={paperTrading?.account?.total_pnl_pct}
          showChange={true}
        />
      </div>

      {/* V4.3: Optimization Progress Indicator */}
      {optProgress?.is_running && (
        <div className="smi-card p-4 border border-[#007AFF]/30 bg-[#007AFF]/5" data-testid="optimization-progress">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-[#007AFF] animate-pulse" />
              <span className="text-xs font-mono font-semibold text-[#007AFF] uppercase tracking-wider">
                Walk-Forward Optimizer V4.3 Running
              </span>
            </div>
            <span className="text-xs font-mono text-[#A1A1AA]">
              {optProgress.progress_pct?.toFixed(0)}% complete
              {optProgress.elapsed_seconds > 0 && (
                <> &middot; {Math.floor(optProgress.elapsed_seconds / 60)}m elapsed</>
              )}
            </span>
          </div>
          <div className="w-full bg-[#121212] h-2 mb-2 overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-[#007AFF] to-[#00FF94] transition-all duration-1000"
              style={{ width: `${optProgress.progress_pct || 0}%` }}
            />
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-mono text-white">
                Scanning {optProgress.current_symbol?.replace("USDT", "/USD") || "..."}
              </span>
              <span className="text-[10px] font-mono text-[#A1A1AA]">
                &middot; Config {optProgress.configs_scanned}/{optProgress.total_configs}
              </span>
            </div>
            <div className="flex items-center gap-1">
              {(optProgress.symbols_total || []).map((sym) => {
                const done = (optProgress.symbols_completed || []).includes(sym);
                const active = optProgress.current_symbol === sym;
                return (
                  <span
                    key={sym}
                    className={cn(
                      "text-[9px] font-mono px-1.5 py-0.5",
                      done ? "bg-[#00FF94]/20 text-[#00FF94]" :
                      active ? "bg-[#007AFF]/20 text-[#007AFF] animate-pulse" :
                      "bg-[#27272a] text-[#A1A1AA]"
                    )}
                    data-testid={`opt-symbol-${sym}`}
                  >
                    {sym.replace("USDT", "")}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* V4.3: Strategy Leaderboard */}
      <StrategyLeaderboard />

      {/* SUPREME VERDICT CARD - ENHANCED */}
      {supremeVerdict && (
        <div 
          className="smi-card p-6 border-2" 
          data-testid="supreme-verdict-card"
          style={{ 
            borderColor: supremeVerdict.supreme_verdict?.includes("BUY") ? "#00FF94" :
                        supremeVerdict.supreme_verdict?.includes("SELL") ? "#FF0055" : "#FFD600"
          }}
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Side - Verdict & Confidence */}
            <div>
              <div className="flex items-center gap-4 mb-4">
                <div className={cn(
                  "px-6 py-3 font-mono text-xl font-black tracking-wider",
                  getVerdictStyle(supremeVerdict.supreme_verdict).bg,
                  getVerdictStyle(supremeVerdict.supreme_verdict).text
                )}>
                  <Zap className="inline h-5 w-5 mr-2" />
                  SUPREME VERDICT: {supremeVerdict.supreme_verdict}
                </div>
              </div>
              
              <div className="flex items-center gap-8 mb-4">
                <div>
                  <p className="text-[10px] text-[#A1A1AA] uppercase mb-1">Confidence</p>
                  <p className="text-3xl font-mono font-bold text-white">
                    {supremeVerdict.confidence?.toFixed(1)} <span className="text-lg text-[#A1A1AA]">/ 10</span>
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[#A1A1AA] uppercase mb-1">Market Regime</p>
                  <p className={cn("text-lg font-mono font-bold", getRegimeColor(supremeVerdict.market_regime))}>
                    {supremeVerdict.market_regime || "ANALYZING"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-[#A1A1AA] uppercase mb-1">MTF Alignment</p>
                  <p className={cn(
                    "text-lg font-mono font-bold",
                    supremeVerdict.mtf_alignment === "BULLISH" ? "text-[#00FF94]" :
                    supremeVerdict.mtf_alignment === "BEARISH" ? "text-[#FF0055]" : "text-[#FFD600]"
                  )}>
                    {supremeVerdict.mtf_alignment || "MIXED"}
                  </p>
                </div>
                {/* ML Confidence badge */}
                {mlStatus?.model_trained && (
                  <div>
                    <p className="text-[10px] text-[#A1A1AA] uppercase mb-1 flex items-center gap-1">
                      <Brain className="h-3 w-3 text-[#FFD600]" /> ML Confidence
                    </p>
                    <p className={cn(
                      "text-lg font-mono font-bold",
                      supremeVerdict.supreme_verdict?.includes("BUY") ? "text-[#00FF94]" : "text-[#FF0055]"
                    )}>
                      {mlStatus.model_trained
                        ? `${Math.round(mlStatus.accuracy || 50)}% ${supremeVerdict.supreme_verdict?.includes("BUY") ? "LONG" : "SHORT"}`
                        : "—"}
                    </p>
                  </div>
                )}
              </div>

              {/* Factors */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-[#00FF94] font-mono mb-2 flex items-center gap-1">
                    <TrendingUp className="h-3 w-3" /> BULLISH FACTORS
                  </p>
                  {supremeVerdict.bullish_factors?.length > 0 ? (
                    <ul className="space-y-1">
                      {supremeVerdict.bullish_factors.slice(0, 3).map((f, i) => (
                        <li key={i} className="text-xs text-[#A1A1AA]">• {f}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-[#A1A1AA]">None</p>
                  )}
                </div>
                <div>
                  <p className="text-xs text-[#FF0055] font-mono mb-2 flex items-center gap-1">
                    <TrendingDown className="h-3 w-3" /> BEARISH FACTORS
                  </p>
                  {supremeVerdict.bearish_factors?.length > 0 ? (
                    <ul className="space-y-1">
                      {supremeVerdict.bearish_factors.slice(0, 3).map((f, i) => (
                        <li key={i} className="text-xs text-[#A1A1AA]">• {f}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-[#A1A1AA]">None</p>
                  )}
                </div>
              </div>
            </div>

            {/* Right Side - Trade Setup */}
            {supremeVerdict.trade_setup && (
              <div className="bg-[#0a0a0a] p-4 border border-[#27272a]">
                <div className="flex items-center gap-2 mb-4">
                  <Target className="h-5 w-5 text-[#007AFF]" />
                  <h3 className="font-mono text-sm font-bold text-white uppercase">Trade Setup</h3>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <div>
                      <p className="text-[10px] text-[#A1A1AA] uppercase">Entry Price</p>
                      <p className="text-xl font-mono font-bold text-white">
                        ${formatPrice(supremeVerdict.trade_setup.entry)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-[#FF0055] uppercase">Stop Loss</p>
                      <p className="text-lg font-mono font-bold text-[#FF0055]">
                        ${formatPrice(supremeVerdict.trade_setup.stop_loss)}
                      </p>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <div>
                      <p className="text-[10px] text-[#00FF94] uppercase">Take Profit 1</p>
                      <p className="text-lg font-mono font-bold text-[#00FF94]">
                        ${formatPrice(supremeVerdict.trade_setup.tp1)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-[#00FF94] uppercase">Take Profit 2</p>
                      <p className="text-lg font-mono font-bold text-[#00FF94]">
                        ${formatPrice(supremeVerdict.trade_setup.tp2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-[#00FF94] uppercase">Take Profit 3</p>
                      <p className="text-lg font-mono font-bold text-[#00FF94]">
                        ${formatPrice(supremeVerdict.trade_setup.tp3)}
                      </p>
                    </div>
                  </div>
                </div>
                
                <div className="mt-4 pt-4 border-t border-[#27272a] flex items-center justify-between">
                  <div>
                    <p className="text-[10px] text-[#A1A1AA] uppercase">Risk/Reward</p>
                    <p className="text-2xl font-mono font-bold text-[#007AFF]">
                      1:{supremeVerdict.trade_setup.risk_reward}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-[#A1A1AA] uppercase">Risk Amount</p>
                    <p className="text-lg font-mono text-white">
                      ${formatPrice(supremeVerdict.trade_setup.risk_amount)}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Price Chart - Large */}
        <div className="lg:col-span-8 xl:col-span-9 smi-card p-4 min-h-[400px]">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <h2 className="font-mono text-lg font-bold text-white">{selectedSymbol}</h2>
              {btcPrice && (
                <span className={cn(
                  "text-2xl font-mono font-bold",
                  getPriceChangeClass(btcPrice.change_percentage_24h)
                )}>
                  ${formatPrice(btcPrice.price)}
                </span>
              )}
            </div>
            {btcPrice && (
              <div className="flex items-center gap-4 text-sm">
                <SmallMetricCard label="24h High" value={`$${formatPrice(btcPrice.high_24h)}`} />
                <SmallMetricCard label="24h Low" value={`$${formatPrice(btcPrice.low_24h)}`} />
                <SmallMetricCard 
                  label="24h Change" 
                  value={formatPercentage(btcPrice.change_percentage_24h)} 
                  className={getPriceChangeClass(btcPrice.change_percentage_24h)}
                />
              </div>
            )}
          </div>
          <PriceChart symbol={selectedSymbol} height={340} />
        </div>

        {/* Order Book */}
        <div className="lg:col-span-4 xl:col-span-3 min-h-[400px]">
          <OrderBook symbol={selectedSymbol} />
        </div>

        {/* Paper Trading Status */}
        <div className="lg:col-span-6 smi-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-mono text-sm font-semibold text-white uppercase tracking-wider flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-[#00FF94]" />
              Paper Trading
            </h3>
            <div className="flex items-center gap-3">
              {/* Auto-Trading ON/OFF Toggle */}
              <div className="flex items-center gap-2 px-3 py-1.5 bg-[#121212] border border-[#27272a]" data-testid="auto-trading-toggle">
                <span className="text-xs text-[#A1A1AA]">Auto-Trade</span>
                <Switch
                  checked={autoTradingEnabled}
                  onCheckedChange={handleToggleAutoTrading}
                  disabled={togglingAutoTrade}
                  className={cn(
                    "data-[state=checked]:bg-[#00FF94]",
                    togglingAutoTrade && "opacity-50"
                  )}
                />
                <span className={cn(
                  "text-xs font-mono font-bold",
                  autoTradingEnabled ? "text-[#00FF94]" : "text-[#FF0055]"
                )}>
                  {autoTradingEnabled ? "ON" : "OFF"}
                </span>
              </div>
              {paperTrading?.risk_status?.can_trade ? (
                <Badge className="bg-[#00FF94]/20 text-[#00FF94] border-[#00FF94]/50">ACTIVE</Badge>
              ) : (
                <Badge className="bg-[#FF0055]/20 text-[#FF0055] border-[#FF0055]/50">PAUSED</Badge>
              )}
            </div>
          </div>

          {/* Confidence Threshold Slider */}
          <div className="mb-4 p-3 bg-[#121212] border border-[#27272a]">
            <div className="flex justify-between items-center mb-2">
              <span className="text-xs text-[#A1A1AA]">Min Confidence Threshold</span>
              <span className="text-sm font-mono font-bold text-[#007AFF]">{confidenceThreshold}/10</span>
            </div>
            <Slider
              value={[confidenceThreshold]}
              onValueChange={handleConfidenceChange}
              min={1}
              max={10}
              step={0.5}
              className="w-full"
            />
            <p className="text-[10px] text-[#A1A1AA] mt-2">
              Only signals with confidence ≥ {confidenceThreshold} will auto-trade
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <div>
              <p className="text-[10px] text-[#A1A1AA] uppercase">Balance</p>
              <p className="text-lg font-mono font-bold text-white">
                ${formatPrice(paperTrading?.account?.balance || 10000)}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-[#A1A1AA] uppercase">Total P/L</p>
              <p className={cn(
                "text-lg font-mono font-bold",
                (paperTrading?.account?.total_pnl || 0) >= 0 ? "text-[#00FF94]" : "text-[#FF0055]"
              )}>
                {(paperTrading?.account?.total_pnl || 0) >= 0 ? "+" : ""}
                ${formatPrice(paperTrading?.account?.total_pnl || 0)}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-[#A1A1AA] uppercase">Win Rate</p>
              <p className={cn(
                "text-lg font-mono font-bold",
                (paperTrading?.account?.win_rate || 0) >= 50 ? "text-[#00FF94]" : "text-[#FF0055]"
              )}>
                {paperTrading?.account?.win_rate || 0}%
              </p>
            </div>
            <div>
              <p className="text-[10px] text-[#A1A1AA] uppercase">Trades</p>
              <p className="text-lg font-mono font-bold text-white">
                {paperTrading?.account?.total_trades || 0}
              </p>
            </div>
          </div>

          {/* Risk Metrics */}
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[#A1A1AA]">Drawdown</span>
                <span className={cn(
                  "font-mono",
                  (paperTrading?.risk_status?.drawdown_pct || 0) > 10 ? "text-[#FF0055]" : "text-white"
                )}>
                  {paperTrading?.risk_status?.drawdown_pct || 0}% / {paperTrading?.risk_status?.max_drawdown_limit || 15}%
                </span>
              </div>
              <Progress 
                value={(paperTrading?.risk_status?.drawdown_pct || 0) / (paperTrading?.risk_status?.max_drawdown_limit || 15) * 100} 
                className="h-2 bg-[#27272a]"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-[#A1A1AA]">Daily Loss</span>
                <span className={cn(
                  "font-mono",
                  Math.abs(paperTrading?.risk_status?.daily_pnl_pct || 0) > 3 ? "text-[#FFD600]" : "text-white"
                )}>
                  {paperTrading?.risk_status?.daily_pnl_pct || 0}% / -{paperTrading?.risk_status?.max_daily_loss_limit || 5}%
                </span>
              </div>
              <Progress 
                value={Math.abs(paperTrading?.risk_status?.daily_pnl_pct || 0) / (paperTrading?.risk_status?.max_daily_loss_limit || 5) * 100} 
                className="h-2 bg-[#27272a]"
              />
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-[#A1A1AA]">Open Positions</span>
              <span className="font-mono text-white">
                {paperTrading?.risk_status?.open_positions || 0} / {paperTrading?.risk_status?.max_open_positions || 3}
              </span>
            </div>
          </div>

          {/* Risk Warnings */}
          {paperTrading?.risk_status?.risk_warnings?.length > 0 && (
            <div className="mt-4 p-3 bg-[#FF0055]/10 border border-[#FF0055]/30">
              {paperTrading.risk_status.risk_warnings.map((warning, i) => (
                <p key={i} className="text-xs text-[#FF0055] flex items-center gap-2">
                  <AlertTriangle className="h-3 w-3" />
                  {warning}
                </p>
              ))}
            </div>
          )}
        </div>

        {/* Open Positions */}
        <div className="lg:col-span-6 smi-card p-5">
          <h3 className="font-mono text-sm font-semibold text-white mb-4 uppercase tracking-wider flex items-center gap-2">
            <Crosshair className="h-4 w-4 text-[#007AFF]" />
            Open Positions
          </h3>
          
          {paperTrading?.open_positions?.length > 0 ? (
            <ScrollArea className="h-[240px]">
              <div className="space-y-3">
                {paperTrading.open_positions.map((pos) => {
                  const cs = compositeScores[pos.id];
                  const csScore = cs?.composite_score ?? pos.composite_score ?? null;
                  const csAction = cs?.composite_action ?? pos.composite_action ?? null;
                  const mlConf = pos.ml_confidence ?? null;
                  return (
                  <div 
                    key={pos.id}
                    data-testid={`position-card-${pos.id}`}
                    className={cn(
                      "p-3 bg-[#121212] border-l-2",
                      csAction === "CLOSE" ? "border-l-[#FF0055] ring-1 ring-[#FF0055]/30" :
                      csAction === "CAUTION" ? "border-l-[#FFD600]" :
                      pos.direction === "LONG" ? "border-l-[#00FF94]" : "border-l-[#FF0055]"
                    )}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono text-sm text-white">{pos.symbol}</span>
                        <Badge 
                          variant="outline" 
                          className={cn(
                            "text-[10px]",
                            pos.direction === "LONG" ? "border-[#00FF94] text-[#00FF94]" : "border-[#FF0055] text-[#FF0055]"
                          )}
                        >
                          {pos.direction}
                        </Badge>
                        {mlConf !== null && (
                          <Badge className="bg-[#7C3AED]/20 text-[#A78BFA] text-[10px] border border-[#7C3AED]/30">
                            <Brain className="h-2.5 w-2.5 mr-1" />ML {mlConf.toFixed(0)}%
                          </Badge>
                        )}
                        {/* Star Rating */}
                        {pos.star_rating && (
                          <span className="text-[11px] leading-none" data-testid={`star-rating-${pos.id}`}>
                            {"★".repeat(pos.star_rating)}{"☆".repeat(5 - pos.star_rating)}
                          </span>
                        )}
                        {csAction && (
                          <Badge className={cn(
                            "text-[10px]",
                            csAction === "HOLD"    ? "bg-[#00FF94]/15 text-[#00FF94]" :
                            csAction === "CAUTION" ? "bg-[#FFD600]/15 text-[#FFD600]" :
                                                     "bg-[#FF8800]/15 text-[#FF8800]"
                          )} data-testid={`cs-action-${pos.id}`}>
                            {csAction === "CLOSE" ? "CLOSE (advisory)" : csAction}
                          </Badge>
                        )}
                      </div>
                      <span className={cn(
                        "font-mono text-sm font-bold",
                        pos.unrealized_pnl >= 0 ? "text-[#00FF94]" : "text-[#FF0055]"
                      )}>
                        {pos.unrealized_pnl >= 0 ? "+" : ""}${pos.unrealized_pnl?.toFixed(2)}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-2 text-xs">
                      <div>
                        <span className="text-[#A1A1AA]">Entry</span>
                        <p className="font-mono text-white">${formatPrice(pos.entry_price)}</p>
                      </div>
                      <div>
                        <span className="text-[#A1A1AA]">Current</span>
                        <p className="font-mono text-white">${formatPrice(pos.current_price)}</p>
                      </div>
                      <div>
                        <span className="text-[#FF0055]">SL</span>
                        <p className="font-mono text-[#FF0055]">${formatPrice(pos.stop_loss)}</p>
                      </div>
                      <div>
                        <span className="text-[#00FF94]">TP2</span>
                        <p className="font-mono text-[#00FF94]">${formatPrice(pos.tp2)}</p>
                      </div>
                    </div>
                    {csScore !== null && (
                      <div className="mt-2">
                        <div className="flex items-center justify-between mb-0.5">
                          <span className="text-[10px] text-[#A1A1AA] flex items-center gap-1">
                            <Activity className="h-2.5 w-2.5" />Composite Score
                          </span>
                          <span className="text-[10px] font-mono text-[#A1A1AA]">{csScore?.toFixed(0)}/100</span>
                        </div>
                        <div className="w-full bg-[#27272a] h-1">
                          <div
                            className={cn("h-full transition-all",
                              csScore >= 55 ? "bg-[#00FF94]" : csScore >= 35 ? "bg-[#FFD600]" : "bg-[#FF0055]"
                            )}
                            style={{ width: `${csScore}%` }}
                          />
                        </div>
                      </div>
                    )}
                    <div className="flex gap-2 mt-2">
                      {pos.tp1_hit && <Badge className="bg-[#00FF94]/20 text-[#00FF94] text-[10px]">TP1 HIT</Badge>}
                      {pos.tp2_hit && <Badge className="bg-[#00FF94]/20 text-[#00FF94] text-[10px]">TP2 HIT</Badge>}
                    </div>
                  </div>
                  );
                })}
              </div>
            </ScrollArea>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <div className="w-12 h-12 bg-[#121212] flex items-center justify-center mb-3">
                <Crosshair className="h-6 w-6 text-[#A1A1AA]" />
              </div>
              <p className="text-sm text-[#A1A1AA]">No open positions</p>
              <p className="text-xs text-[#A1A1AA]/60 mt-1">
                Auto-trading will open positions on valid signals
              </p>
            </div>
          )}
        </div>

        {/* Market Regime & Liquidity */}
        <div className="lg:col-span-4 smi-card p-5">
          <h3 className="font-mono text-sm font-semibold text-white mb-4 uppercase tracking-wider flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#FFD600]" />
            Market Regime
          </h3>
          
          {marketRegime && (
            <div className="space-y-4">
              <div className="text-center p-4 bg-[#121212]">
                <p className={cn("text-2xl font-mono font-black", getRegimeColor(marketRegime.regime))}>
                  {marketRegime.regime}
                </p>
                <p className="text-xs text-[#A1A1AA] mt-1">Confidence: {marketRegime.confidence}%</p>
              </div>
              
              <div className="text-xs text-[#A1A1AA] p-3 bg-[#0a0a0a]">
                {marketRegime.strategy_recommendation}
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2 bg-[#121212]">
                  <span className="text-[#A1A1AA]">Volatility</span>
                  <p className="font-mono text-white">{marketRegime.metrics?.realized_volatility?.toFixed(1)}%</p>
                </div>
                <div className="p-2 bg-[#121212]">
                  <span className="text-[#A1A1AA]">Price Range</span>
                  <p className="font-mono text-white">{marketRegime.metrics?.price_range_pct?.toFixed(1)}%</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Liquidity Levels */}
        <div className="lg:col-span-4 smi-card p-5">
          <h3 className="font-mono text-sm font-semibold text-white mb-4 uppercase tracking-wider flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#007AFF]" />
            Liquidity Levels
          </h3>
          
          {liquidity && (
            <div className="space-y-3">
              <div className="p-3 bg-[#121212] border-l-2 border-l-[#00FF94]">
                <span className="text-[10px] text-[#A1A1AA] uppercase">Liquidity Above</span>
                <p className="font-mono text-lg font-bold text-[#00FF94]">
                  ${formatPrice(liquidity.liquidity_above)}
                </p>
              </div>
              <div className="p-3 bg-[#121212] border-l-2 border-l-[#FF0055]">
                <span className="text-[10px] text-[#A1A1AA] uppercase">Liquidity Below</span>
                <p className="font-mono text-lg font-bold text-[#FF0055]">
                  ${formatPrice(liquidity.liquidity_below)}
                </p>
              </div>
              
              {liquidity.sweeps?.length > 0 && (
                <div className="p-3 bg-[#FFD600]/10 border border-[#FFD600]/30">
                  <p className="text-xs text-[#FFD600] font-mono">
                    SWEEP DETECTED: {liquidity.sweeps[0].type}
                  </p>
                  <p className="text-xs text-[#A1A1AA] mt-1">
                    Level: ${formatPrice(liquidity.sweeps[0].swept_level)}
                  </p>
                </div>
              )}
              
              {liquidity.equal_levels?.slice(0, 2).map((level, i) => (
                <div key={i} className="text-xs text-[#A1A1AA] flex justify-between p-2 bg-[#0a0a0a]">
                  <span>{level.type}</span>
                  <span className="font-mono text-white">${formatPrice(level.price)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Multi-Timeframe Analysis */}
        <div className="lg:col-span-4 smi-card p-5">
          <h3 className="font-mono text-sm font-semibold text-white mb-4 uppercase tracking-wider flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#00FF94]" />
            Multi-Timeframe
          </h3>
          
          {multiTimeframe && (
            <div className="space-y-2">
              {[
                { tf: "Daily", value: multiTimeframe.daily_trend },
                { tf: "4H Structure", value: multiTimeframe.structure_4h },
                { tf: "1H Momentum", value: multiTimeframe.momentum_1h },
                { tf: "Entry Signal", value: multiTimeframe.entry_signal }
              ].map((item, i) => (
                <div key={i} className="flex justify-between items-center p-2 bg-[#121212]">
                  <span className="text-xs text-[#A1A1AA]">{item.tf}</span>
                  <span className={cn(
                    "text-xs font-mono font-bold",
                    item.value === "BULLISH" || item.value === "LONG_ENTRY" ? "text-[#00FF94]" :
                    item.value === "BEARISH" || item.value === "SHORT_ENTRY" ? "text-[#FF0055]" :
                    "text-[#FFD600]"
                  )}>
                    {item.value || "—"}
                  </span>
                </div>
              ))}
              
              <div className="p-3 bg-[#0a0a0a] mt-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-[#A1A1AA]">Alignment</span>
                  <span className={cn(
                    "text-sm font-mono font-black",
                    multiTimeframe.alignment === "BULLISH" ? "text-[#00FF94]" :
                    multiTimeframe.alignment === "BEARISH" ? "text-[#FF0055]" : "text-[#FFD600]"
                  )}>
                    {multiTimeframe.alignment} ({multiTimeframe.alignment_strength}/3)
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Advanced Filters Dashboard */}
        <div className="lg:col-span-4 smi-card p-5" data-testid="filters-dashboard">
          <h3 className="font-mono text-sm font-semibold text-white mb-4 uppercase tracking-wider flex items-center gap-2">
            <Shield className="h-4 w-4 text-[#007AFF]" />
            Trade Filters
          </h3>
          
          {filtersStatus ? (
            <div className="space-y-3">
              {/* Adaptive Threshold */}
              <div className="p-3 bg-[#121212]">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-[10px] text-[#A1A1AA] uppercase">Adaptive Threshold</span>
                  <span className={cn(
                    "text-[10px] font-mono px-1.5 py-0.5",
                    filtersStatus.adaptive_threshold?.active 
                      ? "bg-[#00FF94]/20 text-[#00FF94]" 
                      : "bg-[#27272a] text-[#A1A1AA]"
                  )}>
                    {filtersStatus.adaptive_threshold?.active ? "ACTIVE" : "OFF"}
                  </span>
                </div>
                <p className="font-mono text-xl font-black text-white">
                  {filtersStatus.adaptive_threshold?.current_threshold?.toFixed(1) || "—"}<span className="text-xs text-[#A1A1AA]">/10</span>
                </p>
                {filtersStatus.adaptive_threshold?.factors?.length > 0 && (
                  <div className="mt-2 space-y-1">
                    {filtersStatus.adaptive_threshold.factors.slice(0, 3).map((f, i) => (
                      <p key={i} className="text-[10px] text-[#A1A1AA] font-mono truncate">{f}</p>
                    ))}
                  </div>
                )}
              </div>

              {/* Correlation Control */}
              <div className="p-3 bg-[#121212]">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-[10px] text-[#A1A1AA] uppercase">Correlation Control</span>
                  <span className={cn(
                    "text-[10px] font-mono px-1.5 py-0.5",
                    filtersStatus.correlation_control?.active
                      ? "bg-[#00FF94]/20 text-[#00FF94]"
                      : "bg-[#27272a] text-[#A1A1AA]"
                  )}>
                    {filtersStatus.correlation_control?.active ? "ACTIVE" : "OFF"}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="text-center p-2 bg-[#0a0a0a]">
                    <p className="text-[10px] text-[#A1A1AA]">BTC</p>
                    <p className={cn("text-sm font-mono font-bold", 
                      filtersStatus.correlation_control?.btc_allowed ? "text-[#00FF94]" : "text-[#FF0055]"
                    )}>
                      {filtersStatus.correlation_control?.btc_allowed ? "CLEAR" : "BLOCKED"}
                    </p>
                  </div>
                  <div className="text-center p-2 bg-[#0a0a0a]">
                    <p className="text-[10px] text-[#A1A1AA]">ETH</p>
                    <p className={cn("text-sm font-mono font-bold",
                      filtersStatus.correlation_control?.eth_allowed ? "text-[#00FF94]" : "text-[#FF0055]"
                    )}>
                      {filtersStatus.correlation_control?.eth_allowed ? "CLEAR" : "BLOCKED"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Liquidity Filter */}
              <div className="p-3 bg-[#121212]">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-[10px] text-[#A1A1AA] uppercase">Liquidity Filter</span>
                  <span className={cn(
                    "text-[10px] font-mono px-1.5 py-0.5",
                    filtersStatus.liquidity_filter?.active
                      ? "bg-[#00FF94]/20 text-[#00FF94]"
                      : "bg-[#27272a] text-[#A1A1AA]"
                  )}>
                    {filtersStatus.liquidity_filter?.active ? "ACTIVE" : "OFF"}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2 bg-[#0a0a0a]">
                    <p className="text-[10px] text-[#A1A1AA]">BTC Score</p>
                    <div className="flex items-center gap-1">
                      <p className={cn("text-sm font-mono font-bold",
                        (filtersStatus.liquidity_filter?.btc_score || 0) >= 50 ? "text-[#00FF94]" : "text-[#FF0055]"
                      )}>
                        {filtersStatus.liquidity_filter?.btc_score || 0}
                      </p>
                      <span className="text-[10px] text-[#A1A1AA]">/100</span>
                    </div>
                  </div>
                  <div className="p-2 bg-[#0a0a0a]">
                    <p className="text-[10px] text-[#A1A1AA]">ETH Score</p>
                    <div className="flex items-center gap-1">
                      <p className={cn("text-sm font-mono font-bold",
                        (filtersStatus.liquidity_filter?.eth_score || 0) >= 50 ? "text-[#00FF94]" : "text-[#FF0055]"
                      )}>
                        {filtersStatus.liquidity_filter?.eth_score || 0}
                      </p>
                      <span className="text-[10px] text-[#A1A1AA]">/100</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="h-5 w-5 text-[#A1A1AA] animate-spin" />
            </div>
          )}
        </div>

        {/* Score Gauge */}
        <div className="lg:col-span-4">
          {score && (
            <ScoreGauge
              bullishScore={score.bullish_score}
              bearishScore={score.bearish_score}
              sentiment={score.overall_sentiment}
              confidence={score.confidence}
            />
          )}
        </div>

        {/* Strategy Performance & Win Rate Tracker */}
        <div className="lg:col-span-4 smi-card p-5" data-testid="strategy-performance-card">
          <h3 className="font-mono text-sm font-semibold text-white mb-4 uppercase tracking-wider flex items-center gap-2">
            <Target className="h-4 w-4 text-[#00FF94]" />
            Strategy Performance
          </h3>
          {strategyPerf ? (
            <div className="space-y-3">
              {/* Win Rate Progress */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-[#A1A1AA]">Win Rate vs Target</span>
                  <span className={cn("text-xs font-mono font-bold",
                    strategyPerf.current_win_rate >= 65 ? "text-[#00FF94]" :
                    strategyPerf.current_win_rate >= 45 ? "text-[#FFD600]" : "text-[#FF0055]"
                  )} data-testid="win-rate-display">
                    {strategyPerf.current_win_rate}% / {strategyPerf.target_win_rate}%
                  </span>
                </div>
                <div className="w-full bg-[#27272a] h-2">
                  <div
                    className={cn("h-full transition-all",
                      strategyPerf.current_win_rate >= 65 ? "bg-[#00FF94]" :
                      strategyPerf.current_win_rate >= 45 ? "bg-[#FFD600]" : "bg-[#FF0055]"
                    )}
                    style={{ width: `${Math.min(100, strategyPerf.progress_pct)}%` }}
                  />
                </div>
                {strategyPerf.target_reached && (
                  <p className="text-[10px] text-[#00FF94] mt-1 flex items-center gap-1">
                    <Award className="h-3 w-3" /> TARGET REACHED – Auto-close can be enabled
                  </p>
                )}
              </div>

              {/* Key stats row */}
              <div className="grid grid-cols-3 gap-2">
                <div className="p-2 bg-[#121212] text-center">
                  <p className="text-[10px] text-[#A1A1AA]">Trades</p>
                  <p className="text-sm font-mono font-bold text-white">{strategyPerf.total_trades}</p>
                </div>
                <div className="p-2 bg-[#121212] text-center">
                  <p className="text-[10px] text-[#A1A1AA]">Recent 10</p>
                  <p className={cn("text-sm font-mono font-bold",
                    strategyPerf.recent_10_win_rate >= 60 ? "text-[#00FF94]" : "text-[#FFD600]"
                  )}>{strategyPerf.recent_10_win_rate}%</p>
                </div>
                <div className="p-2 bg-[#121212] text-center">
                  <p className="text-[10px] text-[#A1A1AA]">Total P/L</p>
                  <p className={cn("text-sm font-mono font-bold",
                    strategyPerf.total_pnl >= 0 ? "text-[#00FF94]" : "text-[#FF0055]"
                  )}>{strategyPerf.total_pnl >= 0 ? "+" : ""}${strategyPerf.total_pnl?.toFixed(2)}</p>
                </div>
              </div>

              {/* Composite mode badge */}
              <div className="flex items-center justify-between p-2 bg-[#0a0a0a] border border-[#27272a]">
                <span className="text-[10px] text-[#A1A1AA] uppercase">Composite Mode</span>
                <span className={cn(
                  "text-[10px] font-mono font-bold px-2 py-0.5",
                  strategyPerf.current_config?.composite_mode === "advisory"
                    ? "bg-[#007AFF]/20 text-[#007AFF]"
                    : "bg-[#FF0055]/20 text-[#FF0055]"
                )} data-testid="composite-mode-badge">
                  {strategyPerf.current_config?.composite_mode?.toUpperCase() || "ADVISORY"} MODE
                </span>
              </div>

              {/* Per-symbol mini breakdown */}
              {Object.entries(strategyPerf.by_symbol || {}).map(([sym, s]) => (
                <div key={sym} className="flex items-center justify-between text-xs">
                  <span className="font-mono text-[#A1A1AA]">{sym.replace("USDT", "")}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-[#A1A1AA]">{s.trades}t</span>
                    <span className={cn("font-mono font-bold",
                      s.win_rate >= 60 ? "text-[#00FF94]" : s.win_rate >= 40 ? "text-[#FFD600]" : "text-[#FF0055]"
                    )}>{s.win_rate}% WR</span>
                    <span className={cn("font-mono",
                      s.pnl >= 0 ? "text-[#00FF94]" : "text-[#FF0055]"
                    )}>{s.pnl >= 0 ? "+" : ""}${s.pnl.toFixed(2)}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="h-5 w-5 text-[#A1A1AA] animate-spin" />
            </div>
          )}
        </div>

        {/* ML Signal Filter Status */}
        <div className="lg:col-span-4 smi-card p-5" data-testid="ml-status-card">
          <h3 className="font-mono text-sm font-semibold text-white mb-4 uppercase tracking-wider flex items-center gap-2">
            <Brain className="h-4 w-4 text-[#FFD600]" />
            ML Signal Filter
          </h3>
          {mlStatus ? (
            <div className="space-y-3">
              {/* ML Active Status */}
              <div className={cn(
                "p-3 border",
                mlStatus.model_trained && mlStatus.is_active
                  ? "bg-[#00FF94]/10 border-[#00FF94]/30"
                  : "bg-[#121212] border-[#27272a]"
              )}>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#A1A1AA] uppercase">Status</span>
                  <span className={cn(
                    "text-xs font-mono font-bold px-2 py-0.5",
                    mlStatus.model_trained && mlStatus.is_active
                      ? "bg-[#00FF94]/20 text-[#00FF94]"
                      : "bg-[#FFD600]/20 text-[#FFD600]"
                  )} data-testid="ml-status-badge">
                    {mlStatus.model_trained && mlStatus.is_active ? "ACTIVE" : "INACTIVE"}
                  </span>
                </div>
              </div>

              {/* Trade accumulation progress */}
              {!mlStatus.model_trained && (
                <div className="p-3 bg-[#121212]">
                  <p className="text-xs text-[#A1A1AA] mb-2">Training Progress</p>
                  <p className="text-sm font-mono text-[#FFD600]" data-testid="ml-trade-count">
                    ML inactive – {mlStatus.trade_count || 0} / {mlStatus.min_trades_required || 20} trades collected
                  </p>
                  <p className="text-[10px] text-[#A1A1AA] mt-1">
                    Activates automatically after {mlStatus.min_trades_required || 20}+ trades
                  </p>
                  <div className="mt-2 w-full bg-[#27272a] h-1.5">
                    <div 
                      className="h-full bg-[#FFD600]/50 transition-all" 
                      style={{ width: `${mlStatus.training_progress_pct || 0}%` }} 
                    />
                  </div>
                </div>
              )}

              {/* If model is trained */}
              {mlStatus.model_trained && (
                <div className="space-y-2">
                  <div className="flex justify-between p-2 bg-[#121212]">
                    <span className="text-xs text-[#A1A1AA]">Accuracy</span>
                    <span className="text-xs font-mono text-[#00FF94]">{mlStatus.accuracy}%</span>
                  </div>
                  <div className="flex justify-between p-2 bg-[#121212]">
                    <span className="text-xs text-[#A1A1AA]">Min Probability</span>
                    <span className="text-xs font-mono text-white">{(mlStatus.min_probability * 100).toFixed(0)}%</span>
                  </div>
                  <div className="flex justify-between p-2 bg-[#121212]">
                    <span className="text-xs text-[#A1A1AA]">Last Trained</span>
                    <span className="text-xs font-mono text-white">
                      {mlStatus.last_trained ? new Date(mlStatus.last_trained).toLocaleDateString() : "—"}
                    </span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="h-5 w-5 text-[#A1A1AA] animate-spin" />
            </div>
          )}
        </div>

        {/* Fear & Greed */}
        <div className="lg:col-span-4">
          {fearGreed && (
            <FearGreedGauge
              value={fearGreed.value}
              classification={fearGreed.classification}
            />
          )}
        </div>

        {/* Indicators Panel */}
        <div className="lg:col-span-4">
          <IndicatorPanel indicators={indicators} />
        </div>

        {/* Portfolio Heatmap - full width */}
        <div className="lg:col-span-12">
          <PortfolioHeatmap />
        </div>

        {/* Optimization Report – full width */}
        <div className="lg:col-span-12">
          <OptimizationReport />
        </div>
      </div>
    </div>
  );
}
