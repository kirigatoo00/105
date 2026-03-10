import { useState, useEffect, useRef, useCallback } from "react";
import axios from "axios";
import { cn } from "@/lib/utils";
import {
  Trophy, ShieldCheck, AlertTriangle, TrendingUp, TrendingDown,
  RefreshCw, Volume2, VolumeX, Crown, Medal, Award, Wifi, WifiOff,
  Crosshair, Zap
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const WS_URL = process.env.REACT_APP_BACKEND_URL?.replace("https://", "wss://").replace("http://", "ws://");

const RANK_ICONS = [Crown, Medal, Award];
const RANK_COLORS = ["#FFD600", "#C0C0C0", "#CD7F32"];

function ReliabilityBar({ score, baseScore, adjustment }) {
  const color = score >= 80 ? "#00FF94" : score >= 50 ? "#FFD600" : score >= 25 ? "#FF8C00" : "#FF0055";
  return (
    <div className="flex items-center gap-1.5 min-w-[130px]" data-testid="reliability-bar">
      <div className="flex-1 h-1.5 bg-[#1c1c1e] overflow-hidden rounded-sm">
        <div
          className="h-full rounded-sm"
          style={{
            width: `${Math.min(score, 100)}%`,
            backgroundColor: color,
            transition: "width 1.2s cubic-bezier(0.25,0.46,0.45,0.94), background-color 0.5s ease"
          }}
        />
      </div>
      <span className="text-xs font-mono font-bold" style={{ color }}>{score.toFixed(0)}</span>
      {adjustment !== 0 && (
        <span className={cn("text-[8px] font-mono", adjustment > 0 ? "text-[#00FF94]" : "text-[#FF0055]")}>
          {adjustment > 0 ? "+" : ""}{adjustment.toFixed(0)}
        </span>
      )}
    </div>
  );
}

function WindowDots({ windows }) {
  if (!windows || windows.length === 0) return <span className="text-[10px] text-[#555]">-</span>;
  return (
    <div className="flex gap-0.5" data-testid="window-dots">
      {windows.map((w, i) => (
        <div
          key={i}
          className={cn(
            "w-3 h-3 flex items-center justify-center text-[8px] font-mono font-bold rounded-[2px]",
            w.passed ? "bg-[#00FF94]/20 text-[#00FF94]" : "bg-[#FF0055]/20 text-[#FF0055]"
          )}
          style={{ transition: "background-color 0.3s ease" }}
          title={`W${w.window}: WR ${w.wr}% PF ${w.pf}`}
        >
          {w.passed ? "+" : "-"}
        </div>
      ))}
    </div>
  );
}

function Sparkline({ data, source, width = 80, height = 24 }) {
  if (!data || data.length < 2) return <span className="text-[10px] text-[#555]">-</span>;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const points = data.map((v, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - ((v - min) / range) * (height - 4) - 2;
    return `${x},${y}`;
  }).join(" ");
  const lastVal = data[data.length - 1];
  const firstVal = data[0];
  const color = lastVal >= firstVal ? "#00FF94" : "#FF0055";
  const isBacktest = source === "backtest";

  // Create gradient fill
  const fillPoints = `0,${height} ${points} ${width},${height}`;

  return (
    <div className="inline-flex flex-col items-center gap-0.5" data-testid="sparkline-chart">
      <svg width={width} height={height} className="inline-block">
        <defs>
          <linearGradient id={`grad-${color.replace('#','')}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.15" />
            <stop offset="100%" stopColor={color} stopOpacity="0.0" />
          </linearGradient>
        </defs>
        <polygon fill={`url(#grad-${color.replace('#','')})`} points={fillPoints} />
        <polyline fill="none" stroke={color} strokeWidth="1.5" points={points} strokeLinecap="round" strokeLinejoin="round" />
        <circle
          cx={(data.length - 1) / (data.length - 1) * width}
          cy={height - ((lastVal - min) / range) * (height - 4) - 2}
          r="2" fill={color}
        >
          <animate attributeName="opacity" values="1;0.4;1" dur="2s" repeatCount="indefinite" />
        </circle>
      </svg>
      {isBacktest && (
        <span className="text-[7px] text-[#555] font-mono uppercase tracking-wider">backtest</span>
      )}
    </div>
  );
}

function LiveDeviation({ deviation, liveWr, livePf }) {
  if (liveWr === 0 && livePf === 0) return <span className="text-[10px] text-[#555]">N/A</span>;
  const isPositive = deviation >= 0;
  return (
    <div className="text-center" data-testid="live-deviation-value">
      <span className={cn("text-[11px] font-mono font-bold",
        isPositive ? "text-[#00FF94]" : "text-[#FF0055]"
      )}>
        {isPositive ? "+" : ""}{deviation.toFixed(1)}%
      </span>
      <div className="text-[8px] text-[#555]">
        L:{liveWr}% / PF:{livePf}
      </div>
    </div>
  );
}

function LeaderboardRow({ entry, index }) {
  const RankIcon = RANK_ICONS[entry.rank - 1];
  const rankColor = RANK_COLORS[entry.rank - 1] || "#555";
  const isPending = entry.status === "PENDING";
  const isSniper = entry.config_name?.includes("Sniper") || entry.config_name?.includes("sniper");

  return (
    <tr
      className={cn(
        "border-b border-[#1c1c1e]",
        entry.is_robust ? "bg-[#00FF94]/[0.02] hover:bg-[#00FF94]/[0.05]" :
        isPending ? "opacity-40" : "hover:bg-[#121212]"
      )}
      style={{
        animation: `fadeSlideIn 0.4s ease-out ${index * 0.08}s both`,
        transition: "background-color 0.3s ease, opacity 0.3s ease"
      }}
      data-testid={`leaderboard-row-${entry.symbol}`}
    >
      <td className="py-2.5">
        {RankIcon ? <RankIcon className="h-4 w-4" style={{ color: rankColor }} /> :
          <span className="text-[#555] text-sm">{entry.rank}</span>}
      </td>
      <td className="py-2.5">
        <div>
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-white text-sm">{entry.symbol.replace("USDT", "")}</span>
            <span className="text-[#555]">/USD</span>
            {isSniper && (
              <Crosshair className="h-3 w-3 text-[#FF6B00]" />
            )}
          </div>
          <p className="text-[9px] text-[#555] mt-0.5 truncate max-w-[160px]">
            {entry.config_name !== "-" ? entry.config_name : ""}
          </p>
        </div>
      </td>
      <td className="py-2.5 text-center">
        {entry.is_robust ? (
          <Badge className="bg-[#00FF94]/15 text-[#00FF94] border-[#00FF94]/30 text-[10px]" data-testid={`status-robust-${entry.symbol}`}>
            <ShieldCheck className="h-2.5 w-2.5 mr-0.5" /> ROBUST
          </Badge>
        ) : isPending ? (
          <Badge className="bg-[#27272a] text-[#555] border-[#27272a] text-[10px]" data-testid={`status-pending-${entry.symbol}`}>PENDING</Badge>
        ) : (
          <Badge className="bg-[#FF0055]/10 text-[#FF0055] border-[#FF0055]/20 text-[10px]" data-testid={`status-partial-${entry.symbol}`}>
            <AlertTriangle className="h-2.5 w-2.5 mr-0.5" /> {entry.status}
          </Badge>
        )}
      </td>
      <td className="py-2.5 text-center"><WindowDots windows={entry.window_results} /></td>
      <td className={cn("py-2.5 text-right font-bold tabular-nums",
        entry.win_rate >= 60 ? "text-[#00FF94]" :
        entry.win_rate >= 50 ? "text-[#FFD600]" : "text-[#FF0055]"
      )}>
        {entry.win_rate > 0 ? `${entry.win_rate}%` : "-"}
      </td>
      <td className={cn("py-2.5 text-right font-bold tabular-nums",
        entry.profit_factor >= 1.7 ? "text-[#00FF94]" :
        entry.profit_factor >= 1.5 ? "text-[#00DDFF]" :
        entry.profit_factor >= 1.0 ? "text-[#FFD600]" : "text-[#FF0055]"
      )} data-testid={`pf-${entry.symbol}`}>
        {entry.profit_factor > 0 ? entry.profit_factor.toFixed(2) : "-"}
      </td>
      <td className={cn("py-2.5 text-right font-bold tabular-nums",
        entry.total_pl >= 0 ? "text-[#00FF94]" : "text-[#FF0055]"
      )}>
        {entry.total_pl !== 0 ? `${entry.total_pl >= 0 ? "+" : ""}$${entry.total_pl.toFixed(0)}` : "-"}
      </td>
      <td className="py-2.5" data-testid={`live-deviation-${entry.symbol}`}>
        <LiveDeviation deviation={entry.live_deviation || 0} liveWr={entry.live_win_rate || 0} livePf={entry.live_profit_factor || 0} />
      </td>
      <td className="py-2.5 text-center" data-testid={`sparkline-${entry.symbol}`}>
        <Sparkline data={entry.sparkline} source={entry.sparkline_source} />
      </td>
      <td className="py-2.5 pl-3">
        <ReliabilityBar score={entry.reliability_score} baseScore={entry.base_reliability || entry.reliability_score} adjustment={entry.trend_adjustment || 0} />
      </td>
    </tr>
  );
}

export default function StrategyLeaderboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [wsConnected, setWsConnected] = useState(false);
  const [signalWsConnected, setSignalWsConnected] = useState(false);
  const [liveSignals, setLiveSignals] = useState([]);
  const [soundEnabled, setSoundEnabled] = useState(() => {
    return localStorage.getItem("smi-sound-enabled") === "true";
  });
  const prevRobustRef = useRef(new Set());
  const audioRef = useRef(null);
  const wsRef = useRef(null);
  const signalWsRef = useRef(null);

  const fetchLeaderboard = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/analytics/strategy-leaderboard`);
      setData(res.data);
      if (res.data?.leaderboard) {
        prevRobustRef.current = new Set(
          res.data.leaderboard.filter(e => e.is_robust).map(e => e.symbol)
        );
      }
    } catch (e) { /* silent */ }
    finally { setLoading(false); }
  }, []);

  const playRobustSound = useCallback(() => {
    try {
      if (!audioRef.current) {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        audioRef.current = ctx;
      }
      const ctx = audioRef.current;
      const now = ctx.currentTime;
      [523.25, 659.25, 783.99].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0, now + i * 0.15);
        gain.gain.linearRampToValueAtTime(0.3, now + i * 0.15 + 0.05);
        gain.gain.linearRampToValueAtTime(0, now + i * 0.15 + 0.4);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.15);
        osc.stop(now + i * 0.15 + 0.5);
      });
    } catch (e) {
      console.warn("Audio not available:", e);
    }
  }, []);

  // V4.4: WebSocket connection for optimization updates
  useEffect(() => {
    if (!WS_URL) return;
    let reconnectTimeout;
    const connect = () => {
      try {
        const ws = new WebSocket(`${WS_URL}/ws/optimization`);
        wsRef.current = ws;
        ws.onopen = () => {
          setWsConnected(true);
          const pingInterval = setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) ws.send("ping");
          }, 15000);
          ws._pingInterval = pingInterval;
        };
        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data);
            if (msg.type === "robust_discovery" && soundEnabled) {
              playRobustSound();
              toast.success(
                `ROBUST 3/3: ${msg.data.symbol.replace("USDT", "/USD")} - WR ${msg.data.win_rate}%, PF ${msg.data.profit_factor}`,
                { duration: 10000 }
              );
              fetchLeaderboard();
            }
            if (msg.type === "opt_progress") {
              setData(prev => prev ? { ...prev, is_optimizing: msg.data.is_running } : prev);
            }
          } catch (e) { /* parse error */ }
        };
        ws.onclose = () => {
          setWsConnected(false);
          if (ws._pingInterval) clearInterval(ws._pingInterval);
          reconnectTimeout = setTimeout(connect, 5000);
        };
        ws.onerror = () => ws.close();
      } catch (e) { /* connection error */ }
    };
    connect();
    return () => {
      clearTimeout(reconnectTimeout);
      if (wsRef.current) {
        if (wsRef.current._pingInterval) clearInterval(wsRef.current._pingInterval);
        wsRef.current.close();
      }
    };
  }, [soundEnabled, playRobustSound, fetchLeaderboard]);

  // V4.4 Sniper: /ws/signals WebSocket for real-time signal feed
  useEffect(() => {
    if (!WS_URL) return;
    let reconnectTimeout;
    const connect = () => {
      try {
        const ws = new WebSocket(`${WS_URL}/ws/signals`);
        signalWsRef.current = ws;
        ws.onopen = () => {
          setSignalWsConnected(true);
          const pingInterval = setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) ws.send("ping");
          }, 15000);
          ws._pingInterval = pingInterval;
        };
        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data);
            if (msg.type === "new_signal") {
              setLiveSignals(prev => [msg.data, ...prev].slice(0, 5));
              if (soundEnabled) {
                playRobustSound();
              }
              const d = msg.data;
              toast(
                `${d.direction} ${d.symbol.replace("USDT","")} @ $${d.entry_price?.toFixed?.(2) || d.entry_price}`,
                { description: `Confidence: ${d.confidence}/10 | ${d.verdict}`, duration: 8000 }
              );
            }
            if (msg.type === "trade_opened" || msg.type === "trade_closed") {
              setLiveSignals(prev => [{ ...msg.data, _event: msg.type }, ...prev].slice(0, 5));
            }
            if (msg.type === "signal_history" && Array.isArray(msg.data)) {
              setLiveSignals(msg.data.slice(0, 5));
            }
          } catch (e) { /* parse error */ }
        };
        ws.onclose = () => {
          setSignalWsConnected(false);
          if (ws._pingInterval) clearInterval(ws._pingInterval);
          reconnectTimeout = setTimeout(connect, 5000);
        };
        ws.onerror = () => ws.close();
      } catch (e) { /* connection error */ }
    };
    connect();
    return () => {
      clearTimeout(reconnectTimeout);
      if (signalWsRef.current) {
        if (signalWsRef.current._pingInterval) clearInterval(signalWsRef.current._pingInterval);
        signalWsRef.current.close();
      }
    };
  }, [soundEnabled, playRobustSound]);

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    localStorage.setItem("smi-sound-enabled", String(next));
    if (next) {
      playRobustSound();
      toast.info("Sound notifications enabled");
    } else {
      toast.info("Sound notifications disabled");
    }
  };

  useEffect(() => {
    fetchLeaderboard();
    const interval = setInterval(fetchLeaderboard, 30000);
    return () => clearInterval(interval);
  }, [fetchLeaderboard]);

  if (loading && !data) {
    return (
      <div className="smi-card p-5" data-testid="strategy-leaderboard-loading">
        <div className="flex items-center gap-2 mb-4">
          <Trophy className="h-4 w-4 text-[#FFD600]" />
          <span className="font-mono text-sm font-semibold text-white uppercase tracking-wider">Strategy Leaderboard V4.4</span>
        </div>
        <div className="flex items-center justify-center py-8">
          <RefreshCw className="h-5 w-5 text-[#A1A1AA] animate-spin" />
          <span className="text-xs text-[#A1A1AA] ml-2">Loading leaderboard...</span>
        </div>
      </div>
    );
  }

  const leaderboard = data?.leaderboard || [];

  return (
    <div className="smi-card p-5" data-testid="strategy-leaderboard">
      {/* Animations keyframe injection */}
      <style>{`
        @keyframes fadeSlideIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes pulseGlow {
          0%, 100% { box-shadow: 0 0 0 0 rgba(0,255,148,0); }
          50% { box-shadow: 0 0 8px 2px rgba(0,255,148,0.15); }
        }
        @keyframes signalSlideIn {
          from { opacity: 0; transform: translateX(-12px); }
          to { opacity: 1; transform: translateX(0); }
        }
      `}</style>

      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-[#FFD600]" />
          <h3 className="font-mono text-sm font-semibold text-white uppercase tracking-wider">
            Strategy Leaderboard V4.4
          </h3>
          <Crosshair className="h-3 w-3 text-[#FF6B00]" />
          <span className="text-[8px] font-mono text-[#FF6B00] uppercase tracking-wider">Sniper</span>
          {data?.is_optimizing && (
            <span className="text-[9px] font-mono px-1.5 py-0.5 bg-[#007AFF]/20 text-[#007AFF] animate-pulse rounded-sm">SCANNING</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {/* Signal WS indicator */}
          <span className={cn("text-[9px] flex items-center gap-1",
            signalWsConnected ? "text-[#FF6B00]" : "text-[#333]"
          )} data-testid="signal-ws-status">
            <Zap className="h-3 w-3" />
            {signalWsConnected ? "SIG" : ""}
          </span>
          {/* OPT WS indicator */}
          <span className={cn("text-[9px] flex items-center gap-1",
            wsConnected ? "text-[#00FF94]" : "text-[#555]"
          )} data-testid="ws-status">
            {wsConnected ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
            {wsConnected ? "LIVE" : "POLL"}
          </span>
          <Button variant="ghost" size="icon" onClick={toggleSound}
            className={cn("h-7 w-7", soundEnabled ? "text-[#00FF94]" : "text-[#555]")}
            data-testid="sound-toggle-btn"
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={fetchLeaderboard}
            className="h-7 w-7 text-[#A1A1AA] hover:text-[#00FF94]" data-testid="leaderboard-refresh-btn"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
          </Button>
        </div>
      </div>

      {/* Live Signal Feed */}
      {liveSignals.length > 0 && (
        <div className="mb-3 p-2.5 bg-[#0a0a0a] border border-[#1c1c1e] rounded" data-testid="live-signal-feed">
          <div className="flex items-center gap-1.5 mb-1.5">
            <Zap className="h-3 w-3 text-[#FF6B00]" />
            <span className="text-[9px] font-mono text-[#FF6B00] uppercase tracking-wider">Live Signal Feed</span>
          </div>
          <div className="space-y-1">
            {liveSignals.slice(0, 3).map((sig, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 text-[10px] font-mono"
                style={{ animation: `signalSlideIn 0.3s ease-out ${idx * 0.1}s both` }}
              >
                <span className={cn(
                  "w-11 text-center px-1 py-0.5 rounded-[2px] font-bold",
                  (sig.direction === "LONG" || sig._event === "trade_opened")
                    ? "bg-[#00FF94]/10 text-[#00FF94]"
                    : "bg-[#FF0055]/10 text-[#FF0055]"
                )}>
                  {sig._event === "trade_closed" ? (sig.pnl >= 0 ? "WIN" : "LOSS") : (sig.direction || "SIG")}
                </span>
                <span className="text-white">{(sig.symbol || "").replace("USDT", "")}</span>
                {sig.entry_price && <span className="text-[#555]">${typeof sig.entry_price === 'number' ? sig.entry_price.toFixed(2) : sig.entry_price}</span>}
                {sig.confidence && <span className="text-[#FFD600]">{sig.confidence}/10</span>}
                {sig.pnl !== undefined && <span className={sig.pnl >= 0 ? "text-[#00FF94]" : "text-[#FF0055]"}>${sig.pnl?.toFixed?.(2) || sig.pnl}</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs font-mono" data-testid="leaderboard-table">
          <thead>
            <tr className="border-b border-[#27272a] text-[10px] text-[#555] uppercase">
              <th className="py-2 text-left w-8">#</th>
              <th className="py-2 text-left">Asset</th>
              <th className="py-2 text-center">Status</th>
              <th className="py-2 text-center">Win</th>
              <th className="py-2 text-right">WR%</th>
              <th className="py-2 text-right">PF</th>
              <th className="py-2 text-right">P/L</th>
              <th className="py-2 text-center">Live vs BT</th>
              <th className="py-2 text-center">30d Trend</th>
              <th className="py-2 text-left pl-3">Reliability</th>
            </tr>
          </thead>
          <tbody>
            {leaderboard.map((entry, index) => (
              <LeaderboardRow key={entry.symbol} entry={entry} index={index} />
            ))}
          </tbody>
        </table>
      </div>

      {/* Failure reasons */}
      {leaderboard.some(e => !e.is_robust && e.failure_analysis_reason && e.status !== "PENDING") && (
        <div className="mt-3 pt-3 border-t border-[#1c1c1e]">
          <p className="text-[10px] text-[#555] mb-1.5 font-mono uppercase">Failure Analysis</p>
          <div className="space-y-1">
            {leaderboard.filter(e => !e.is_robust && e.failure_analysis_reason && e.status !== "PENDING")
              .map(e => (
                <div key={e.symbol} className="flex items-center gap-2 text-[10px] font-mono" data-testid={`failure-${e.symbol}`}>
                  <span className="text-[#A1A1AA] w-8">{e.symbol.replace("USDT", "")}</span>
                  <span className="text-[#FF0055]/70">{e.failure_analysis_reason}</span>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="mt-3 pt-3 border-t border-[#1c1c1e] flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-4 text-[9px] text-[#555] font-mono">
          <span>Reliability = Windows(40%) + WR(25%) + PF(25%) + DD(10%) + Trend Adj.</span>
        </div>
        <div className="flex items-center gap-3 text-[9px] text-[#555]">
          <span className="flex items-center gap-1">
            <Crosshair className="h-3 w-3 text-[#FF6B00]" /> ADX/EMA Fan + POC-ATR + Liquidity Sweep
          </span>
          <span className="text-[#FF6B00]">V4.4 Sniper Engine</span>
        </div>
      </div>
    </div>
  );
}
