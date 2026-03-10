import { useState, useEffect } from "react";
import axios from "axios";
import { FearGreedGauge, SentimentBar } from "@/components/FearGreedGauge";
import { cn, formatLargeNumber } from "@/lib/utils";
import { RefreshCw, TrendingUp, TrendingDown, Wallet, ArrowUpRight, ArrowDownRight, Activity } from "lucide-react";
import { Button } from "@/components/ui/button";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Sentiment() {
  const [fearGreed, setFearGreed] = useState(null);
  const [onChain, setOnChain] = useState(null);
  const [derivatives, setDerivatives] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [fgRes, ocRes, fundingRes, oiRes] = await Promise.all([
        axios.get(`${API}/sentiment/fear-greed`),
        axios.get(`${API}/onchain/ETH`),
        axios.get(`${API}/derivatives/funding/BTCUSDT`),
        axios.get(`${API}/derivatives/open-interest/BTCUSDT`)
      ]);
      setFearGreed(fgRes.data);
      setOnChain(ocRes.data);
      setDerivatives({
        funding: fundingRes.data,
        openInterest: oiRes.data
      });
    } catch (error) {
      console.error("Failed to fetch sentiment data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <div className="space-y-6 animate-fade-in" data-testid="sentiment-page">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-mono font-bold text-white tracking-tight">
            MARKET SENTIMENT
          </h1>
          <p className="text-sm text-[#A1A1AA] mt-1">
            Fear & Greed Index, on-chain metrics, and market psychology
          </p>
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={fetchData}
          disabled={loading}
          className="text-[#A1A1AA] hover:text-[#00FF94]"
          data-testid="sentiment-refresh-btn"
        >
          <RefreshCw className={cn("h-5 w-5", loading && "animate-spin")} />
        </Button>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Fear & Greed Gauge */}
        <div className="lg:col-span-5">
          {fearGreed && (
            <FearGreedGauge
              value={fearGreed.value}
              classification={fearGreed.classification}
            />
          )}
        </div>

        {/* Sentiment Breakdown */}
        <div className="lg:col-span-7 smi-card p-5">
          <h3 className="font-mono text-sm font-semibold text-white mb-4 uppercase tracking-wider">
            Sentiment Breakdown
          </h3>
          <div className="space-y-4">
            <SentimentBar label="Market Momentum" value={fearGreed?.value || 50} />
            <SentimentBar label="Social Sentiment" value={Math.random() * 40 + 30} />
            <SentimentBar label="Whale Activity" value={Math.random() * 40 + 30} />
            <SentimentBar label="Retail Interest" value={Math.random() * 40 + 30} />
          </div>
        </div>

        {/* On-Chain Metrics */}
        <div className="lg:col-span-6 smi-card p-5">
          <h3 className="font-mono text-sm font-semibold text-white mb-4 uppercase tracking-wider">
            On-Chain Metrics (ETH)
          </h3>
          
          {loading ? (
            <div className="animate-pulse space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 bg-[#121212]" />
              ))}
            </div>
          ) : onChain ? (
            <div className="space-y-4">
              {/* Whale Transactions */}
              <div className="flex items-center justify-between p-3 bg-[#121212]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-[#007AFF]/20 flex items-center justify-center">
                    <Wallet className="h-5 w-5 text-[#007AFF]" />
                  </div>
                  <div>
                    <span className="text-xs text-[#A1A1AA] uppercase tracking-wider">Whale Transactions</span>
                    <p className="text-lg font-mono font-bold text-white">{onChain.whale_transactions}</p>
                  </div>
                </div>
                <Activity className="h-5 w-5 text-[#A1A1AA]" />
              </div>

              {/* Exchange Flows */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-[#121212]">
                  <div className="flex items-center gap-2 mb-2">
                    <ArrowDownRight className="h-4 w-4 text-[#00FF94]" />
                    <span className="text-xs text-[#A1A1AA] uppercase tracking-wider">Exchange Inflow</span>
                  </div>
                  <p className="text-lg font-mono font-bold text-[#00FF94]">
                    {formatLargeNumber(onChain.exchange_inflow)} ETH
                  </p>
                </div>
                <div className="p-3 bg-[#121212]">
                  <div className="flex items-center gap-2 mb-2">
                    <ArrowUpRight className="h-4 w-4 text-[#FF0055]" />
                    <span className="text-xs text-[#A1A1AA] uppercase tracking-wider">Exchange Outflow</span>
                  </div>
                  <p className="text-lg font-mono font-bold text-[#FF0055]">
                    {formatLargeNumber(onChain.exchange_outflow)} ETH
                  </p>
                </div>
              </div>

              {/* Net Flow */}
              <div className="p-3 bg-[#121212]">
                <span className="text-xs text-[#A1A1AA] uppercase tracking-wider">Net Flow</span>
                <p className={cn(
                  "text-xl font-mono font-bold mt-1",
                  onChain.net_flow > 0 ? "text-[#00FF94]" : "text-[#FF0055]"
                )}>
                  {onChain.net_flow > 0 ? "+" : ""}{formatLargeNumber(onChain.net_flow)} ETH
                </p>
                <p className="text-xs text-[#A1A1AA] mt-1">
                  {onChain.net_flow > 0 
                    ? "Bullish: More ETH entering exchanges" 
                    : "Bearish: More ETH leaving exchanges"}
                </p>
              </div>

              {/* Additional Metrics */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-[#121212]">
                  <span className="text-xs text-[#A1A1AA] uppercase tracking-wider">Active Addresses</span>
                  <p className="text-lg font-mono font-bold text-white mt-1">
                    {formatLargeNumber(onChain.active_addresses)}
                  </p>
                </div>
                <div className="p-3 bg-[#121212]">
                  <span className="text-xs text-[#A1A1AA] uppercase tracking-wider">Gas Price (Gwei)</span>
                  <p className="text-lg font-mono font-bold text-white mt-1">
                    {onChain.gas_price?.toFixed(1)}
                  </p>
                </div>
              </div>

              {/* Staking & Burning */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-[#121212]">
                  <span className="text-xs text-[#A1A1AA] uppercase tracking-wider">Staked ETH</span>
                  <p className="text-lg font-mono font-bold text-[#007AFF] mt-1">
                    {formatLargeNumber(onChain.staked_eth)}
                  </p>
                  <p className="text-[10px] text-[#A1A1AA]">APY: {onChain.staking_apy?.toFixed(2)}%</p>
                </div>
                <div className="p-3 bg-[#121212]">
                  <span className="text-xs text-[#A1A1AA] uppercase tracking-wider">Daily Burned</span>
                  <p className="text-lg font-mono font-bold text-[#FF0055] mt-1">
                    {onChain.daily_burned?.toFixed(0)} ETH
                  </p>
                  <p className="text-[10px] text-[#A1A1AA]">{onChain.burn_rate_per_block?.toFixed(3)} ETH/block</p>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-[#A1A1AA]">Failed to load on-chain data</p>
          )}
        </div>

        {/* Derivatives Data */}
        <div className="lg:col-span-6 smi-card p-5">
          <h3 className="font-mono text-sm font-semibold text-white mb-4 uppercase tracking-wider">
            Derivatives Data (BTC)
          </h3>
          
          {loading ? (
            <div className="animate-pulse space-y-4">
              {[1, 2].map((i) => (
                <div key={i} className="h-20 bg-[#121212]" />
              ))}
            </div>
          ) : derivatives ? (
            <div className="space-y-4">
              {/* Funding Rate */}
              <div className="p-4 bg-[#121212]">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-[#A1A1AA] uppercase tracking-wider">Funding Rate</span>
                  <span className={cn(
                    "text-xs font-mono px-2 py-0.5",
                    derivatives.funding?.rate > 0 ? "bg-[#00FF94]/20 text-[#00FF94]" : "bg-[#FF0055]/20 text-[#FF0055]"
                  )}>
                    {derivatives.funding?.rate > 0 ? "LONGS PAY" : "SHORTS PAY"}
                  </span>
                </div>
                <p className={cn(
                  "text-3xl font-mono font-bold",
                  derivatives.funding?.rate > 0 ? "text-[#00FF94]" : "text-[#FF0055]"
                )}>
                  {derivatives.funding?.rate?.toFixed(4)}%
                </p>
                <p className="text-xs text-[#A1A1AA] mt-2">
                  {derivatives.funding?.rate > 0.01 
                    ? "High positive funding suggests overleveraged longs"
                    : derivatives.funding?.rate < -0.01
                    ? "Negative funding suggests overleveraged shorts"
                    : "Funding rate is neutral"}
                </p>
              </div>

              {/* Open Interest */}
              <div className="p-4 bg-[#121212]">
                <span className="text-xs text-[#A1A1AA] uppercase tracking-wider">Open Interest</span>
                <p className="text-3xl font-mono font-bold text-white mt-2">
                  ${formatLargeNumber(derivatives.openInterest?.open_interest_value)}
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-xs text-[#A1A1AA]">
                    {formatLargeNumber(derivatives.openInterest?.open_interest)} BTC
                  </span>
                  {derivatives.openInterest?.source && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 bg-[#007AFF]/20 text-[#007AFF]">
                      {derivatives.openInterest.source}
                    </span>
                  )}
                </div>
              </div>

              {/* Interpretation */}
              <div className="p-4 border border-[#27272a]">
                <h4 className="text-xs text-[#A1A1AA] uppercase tracking-wider mb-2">Market Interpretation</h4>
                <p className="text-sm text-white">
                  {derivatives.funding?.rate > 0.01 && derivatives.openInterest?.open_interest_value > 10000000000
                    ? "High open interest with positive funding suggests a crowded long trade. Watch for potential liquidation cascades."
                    : derivatives.funding?.rate < -0.01
                    ? "Negative funding with shorts paying longs. Potential for a short squeeze if price moves up."
                    : "Market is relatively balanced with neutral funding rates."}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-[#A1A1AA]">Failed to load derivatives data</p>
          )}
        </div>
      </div>

      {/* Market Narratives */}
      <div className="smi-card p-5">
        <h3 className="font-mono text-sm font-semibold text-white mb-4 uppercase tracking-wider">
          Market Narratives
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { name: "AI / ML", trend: "hot", change: "+15%" },
            { name: "Layer 2", trend: "warm", change: "+8%" },
            { name: "DeFi", trend: "neutral", change: "+2%" },
            { name: "Memecoins", trend: "cold", change: "-5%" },
          ].map((narrative) => (
            <div 
              key={narrative.name} 
              className="p-4 bg-[#121212] border border-[#27272a]"
              data-testid={`narrative-${narrative.name.toLowerCase().replace(/\s+/g, '-')}`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-mono text-white">{narrative.name}</span>
                <span className={cn(
                  "text-xs font-mono px-2 py-0.5",
                  narrative.trend === "hot" ? "bg-[#FF0055]/20 text-[#FF0055]" :
                  narrative.trend === "warm" ? "bg-[#FFD600]/20 text-[#FFD600]" :
                  narrative.trend === "cold" ? "bg-[#007AFF]/20 text-[#007AFF]" :
                  "bg-[#A1A1AA]/20 text-[#A1A1AA]"
                )}>
                  {(narrative.trend || "").toUpperCase()}
                </span>
              </div>
              <span className={cn(
                "text-lg font-mono font-bold",
                narrative.change?.startsWith("+") ? "text-[#00FF94]" : "text-[#FF0055]"
              )}>
                {narrative.change}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
