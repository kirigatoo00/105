import { useState, useEffect } from "react";
import axios from "axios";
import { cn, formatPrice } from "@/lib/utils";
import { 
  RefreshCw, DollarSign, TrendingUp, TrendingDown, Target, 
  AlertTriangle, Award, Clock, BarChart3, XCircle, CheckCircle2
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { PortfolioHeatmap } from "@/components/PortfolioHeatmap";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Trading() {
  const [account, setAccount] = useState(null);
  const [riskStatus, setRiskStatus] = useState(null);
  const [openPositions, setOpenPositions] = useState([]);
  const [closedPositions, setClosedPositions] = useState([]);
  const [journal, setJournal] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [closingPosition, setClosingPosition] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [accountRes, openRes, closedRes, journalRes, analyticsRes] = await Promise.all([
        axios.get(`${API}/paper-trading/account`),
        axios.get(`${API}/paper-trading/positions/open`),
        axios.get(`${API}/paper-trading/positions/closed`),
        axios.get(`${API}/trade-journal?limit=50`),
        axios.get(`${API}/trade-journal/analytics`)
      ]);
      
      setAccount(accountRes.data.account);
      setRiskStatus(accountRes.data.risk_status);
      setOpenPositions(openRes.data);
      setClosedPositions(closedRes.data);
      setJournal(journalRes.data);
      setAnalytics(analyticsRes.data);
    } catch (error) {
      console.error("Failed to fetch trading data:", error);
      toast.error("Failed to fetch trading data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleClosePosition = async (positionId) => {
    setClosingPosition(positionId);
    try {
      await axios.post(`${API}/paper-trading/close/${positionId}`);
      toast.success("Position closed successfully");
      fetchData();
    } catch (error) {
      toast.error("Failed to close position");
    } finally {
      setClosingPosition(null);
    }
  };

  const handleResetAccount = async () => {
    try {
      await axios.post(`${API}/paper-trading/reset`);
      toast.success("Account reset to $10,000");
      fetchData();
    } catch (error) {
      toast.error("Failed to reset account");
    }
  };

  return (
    <div className="space-y-6 animate-fade-in" data-testid="trading-page">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-mono font-bold text-white tracking-tight">
            PAPER TRADING
          </h1>
          <p className="text-sm text-[#A1A1AA] mt-1">
            Automated trading simulation with risk management
          </p>
        </div>

        <div className="flex items-center gap-3">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" className="border-[#FF0055] text-[#FF0055] hover:bg-[#FF0055]/10">
                Reset Account
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="bg-[#0a0a0a] border-[#27272a]">
              <AlertDialogHeader>
                <AlertDialogTitle className="text-white">Reset Paper Trading Account?</AlertDialogTitle>
                <AlertDialogDescription className="text-[#A1A1AA]">
                  This will reset your balance to $10,000 and clear all trade history. This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="bg-[#121212] text-white border-[#27272a]">Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleResetAccount} className="bg-[#FF0055] text-white">
                  Reset Account
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <Button
            variant="ghost"
            size="icon"
            onClick={fetchData}
            disabled={loading}
            className="text-[#A1A1AA] hover:text-[#00FF94]"
          >
            <RefreshCw className={cn("h-5 w-5", loading && "animate-spin")} />
          </Button>
        </div>
      </div>

      {/* Account Overview */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="smi-card p-4">
          <p className="text-[10px] text-[#A1A1AA] uppercase">Balance</p>
          <p className="text-2xl font-mono font-bold text-white">
            ${formatPrice(account?.balance || 10000)}
          </p>
        </div>
        <div className="smi-card p-4">
          <p className="text-[10px] text-[#A1A1AA] uppercase">Total P/L</p>
          <p className={cn(
            "text-2xl font-mono font-bold",
            (account?.total_pnl || 0) >= 0 ? "text-[#00FF94]" : "text-[#FF0055]"
          )}>
            {(account?.total_pnl || 0) >= 0 ? "+" : ""}${formatPrice(account?.total_pnl || 0)}
          </p>
        </div>
        <div className="smi-card p-4">
          <p className="text-[10px] text-[#A1A1AA] uppercase">Win Rate</p>
          <p className={cn(
            "text-2xl font-mono font-bold",
            (account?.win_rate || 0) >= 50 ? "text-[#00FF94]" : "text-[#FF0055]"
          )}>
            {account?.win_rate || 0}%
          </p>
        </div>
        <div className="smi-card p-4">
          <p className="text-[10px] text-[#A1A1AA] uppercase">Total Trades</p>
          <p className="text-2xl font-mono font-bold text-white">
            {account?.total_trades || 0}
          </p>
        </div>
        <div className="smi-card p-4">
          <p className="text-[10px] text-[#A1A1AA] uppercase">Drawdown</p>
          <p className={cn(
            "text-2xl font-mono font-bold",
            (riskStatus?.drawdown_pct || 0) > 10 ? "text-[#FF0055]" : "text-white"
          )}>
            {riskStatus?.drawdown_pct?.toFixed(1) || 0}%
          </p>
        </div>
      </div>

      {/* Risk Management Panel */}
      <div className="smi-card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-mono text-sm font-semibold text-white uppercase tracking-wider flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-[#FFD600]" />
            Risk Management
          </h3>
          {riskStatus?.can_trade ? (
            <Badge className="bg-[#00FF94]/20 text-[#00FF94]">TRADING ENABLED</Badge>
          ) : (
            <Badge className="bg-[#FF0055]/20 text-[#FF0055]">TRADING PAUSED</Badge>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-[#A1A1AA]">Portfolio Drawdown</span>
              <span className={cn(
                "font-mono",
                (riskStatus?.drawdown_pct || 0) > 10 ? "text-[#FF0055]" : "text-white"
              )}>
                {riskStatus?.drawdown_pct?.toFixed(1) || 0}% / {riskStatus?.max_drawdown_limit || 15}%
              </span>
            </div>
            <Progress 
              value={(riskStatus?.drawdown_pct || 0) / (riskStatus?.max_drawdown_limit || 15) * 100} 
              className="h-3 bg-[#27272a]"
            />
          </div>
          
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-[#A1A1AA]">Daily P/L</span>
              <span className={cn(
                "font-mono",
                Math.abs(riskStatus?.daily_pnl_pct || 0) > 3 ? "text-[#FFD600]" : "text-white"
              )}>
                {riskStatus?.daily_pnl_pct?.toFixed(1) || 0}% / -{riskStatus?.max_daily_loss_limit || 5}%
              </span>
            </div>
            <Progress 
              value={Math.abs(riskStatus?.daily_pnl_pct || 0) / (riskStatus?.max_daily_loss_limit || 5) * 100} 
              className="h-3 bg-[#27272a]"
            />
          </div>
          
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-[#A1A1AA]">Open Positions</span>
              <span className="font-mono text-white">
                {riskStatus?.open_positions || 0} / {riskStatus?.max_open_positions || 3}
              </span>
            </div>
            <Progress 
              value={(riskStatus?.open_positions || 0) / (riskStatus?.max_open_positions || 3) * 100} 
              className="h-3 bg-[#27272a]"
            />
          </div>
        </div>

        {riskStatus?.risk_warnings?.length > 0 && (
          <div className="mt-4 p-3 bg-[#FF0055]/10 border border-[#FF0055]/30">
            {riskStatus.risk_warnings.map((warning, i) => (
              <p key={i} className="text-sm text-[#FF0055] flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                {warning}
              </p>
            ))}
          </div>
        )}
      </div>

      {/* Tabs for Positions and Journal */}
      <Tabs defaultValue="open" className="space-y-4">
        <TabsList className="bg-[#121212] border border-[#27272a]">
          <TabsTrigger value="open" className="data-[state=active]:bg-[#27272a]">
            Open Positions ({openPositions.length})
          </TabsTrigger>
          <TabsTrigger value="closed" className="data-[state=active]:bg-[#27272a]">
            Closed Positions
          </TabsTrigger>
          <TabsTrigger value="journal" className="data-[state=active]:bg-[#27272a]">
            Trade Journal
          </TabsTrigger>
          <TabsTrigger value="analytics" className="data-[state=active]:bg-[#27272a]">
            Analytics
          </TabsTrigger>
        </TabsList>

        <TabsContent value="open">
          <div className="smi-card p-5">
            {openPositions.length > 0 ? (
              <div className="space-y-4">
                {openPositions.map((pos) => (
                  <div 
                    key={pos.id}
                    className={cn(
                      "p-4 bg-[#121212] border-l-4",
                      pos.composite_action === "CAUTION" ? "border-l-[#FFD600]" :
                      pos.direction === "LONG" ? "border-l-[#00FF94]" : "border-l-[#FF0055]"
                    )}
                    data-testid={`trading-position-${pos.id}`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-lg text-white">{pos.symbol}</span>
                        <Badge 
                          className={cn(
                            pos.direction === "LONG" ? "bg-[#00FF94]/20 text-[#00FF94]" : "bg-[#FF0055]/20 text-[#FF0055]"
                          )}
                        >
                          {pos.direction}
                        </Badge>
                        {pos.star_rating && (
                          <span className="text-[13px] text-[#FFD600]" title={`${pos.star_rating}-star trade`}>
                            {"★".repeat(pos.star_rating)}{"☆".repeat(5 - pos.star_rating)}
                          </span>
                        )}
                        {pos.ml_confidence && (
                          <Badge className="bg-[#7C3AED]/20 text-[#A78BFA] text-[10px] border border-[#7C3AED]/30">
                            ML {pos.ml_confidence?.toFixed(0)}%
                          </Badge>
                        )}
                        {pos.composite_action && (
                          <Badge className={cn("text-[10px]",
                            pos.composite_action === "HOLD"    ? "bg-[#00FF94]/15 text-[#00FF94]" :
                            pos.composite_action === "CAUTION" ? "bg-[#FFD600]/15 text-[#FFD600]" :
                                                                  "bg-[#FF8800]/15 text-[#FF8800]"
                          )}>
                            {pos.composite_action === "CLOSE" ? "CLOSE (advisory)" : pos.composite_action}
                          </Badge>
                        )}
                        {(pos.scale_ins || []).length > 0 && (
                          <Badge className="bg-[#007AFF]/20 text-[#007AFF] text-[10px]">
                            SCALED IN ×{pos.scale_ins.length}
                          </Badge>
                        )}
                        <Badge variant="outline" className="border-[#007AFF] text-[#007AFF]">
                          {pos.verdict}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className={cn(
                            "text-xl font-mono font-bold",
                            pos.unrealized_pnl >= 0 ? "text-[#00FF94]" : "text-[#FF0055]"
                          )}>
                            {pos.unrealized_pnl >= 0 ? "+" : ""}${pos.unrealized_pnl?.toFixed(2)}
                          </p>
                          <p className="text-xs text-[#A1A1AA]">
                            {pos.unrealized_pnl_pct?.toFixed(2)}%
                          </p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleClosePosition(pos.id)}
                          disabled={closingPosition === pos.id}
                          className="border-[#FF0055] text-[#FF0055] hover:bg-[#FF0055]/10"
                        >
                          {closingPosition === pos.id ? "Closing..." : "Close"}
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-6 gap-4 text-sm">
                      <div>
                        <span className="text-[#A1A1AA]">Entry</span>
                        <p className="font-mono text-white">${formatPrice(pos.entry_price)}</p>
                      </div>
                      <div>
                        <span className="text-[#A1A1AA]">Current</span>
                        <p className="font-mono text-white">${formatPrice(pos.current_price)}</p>
                      </div>
                      <div>
                        <span className="text-[#FF0055]">Stop Loss</span>
                        <p className="font-mono text-[#FF0055]">${formatPrice(pos.stop_loss)}</p>
                      </div>
                      <div>
                        <span className="text-[#00FF94]">TP1</span>
                        <p className={cn(
                          "font-mono",
                          pos.tp1_hit ? "text-[#00FF94]" : "text-white"
                        )}>
                          ${formatPrice(pos.tp1)} {pos.tp1_hit && "✓"}
                        </p>
                      </div>
                      <div>
                        <span className="text-[#00FF94]">TP2</span>
                        <p className={cn(
                          "font-mono",
                          pos.tp2_hit ? "text-[#00FF94]" : "text-white"
                        )}>
                          ${formatPrice(pos.tp2)} {pos.tp2_hit && "✓"}
                        </p>
                      </div>
                      <div>
                        <span className="text-[#00FF94]">TP3</span>
                        <p className="font-mono text-white">${formatPrice(pos.tp3)}</p>
                      </div>
                    </div>

                    <div className="mt-3 pt-3 border-t border-[#27272a] flex items-center gap-4 text-xs text-[#A1A1AA] flex-wrap">
                      <span>Qty: {pos.quantity?.toFixed(6)}</span>
                      <span>Value: ${pos.position_value?.toFixed(2)}</span>
                      <span>Confidence: {pos.confidence}/10</span>
                      <span>Opened: {new Date(pos.opened_at).toLocaleString()}</span>
                      {(pos.scale_ins || []).length > 0 && (
                        <span className="text-[#007AFF]">
                          Scale-Ins: {pos.scale_ins.length} × (last +${pos.scale_ins[pos.scale_ins.length-1]?.amount?.toFixed(2)})
                        </span>
                      )}
                    </div>
                    {/* Composite Score bar */}
                    {pos.composite_score != null && (
                      <div className="mt-2">
                        <div className="flex items-center justify-between mb-0.5">
                          <span className="text-[10px] text-[#A1A1AA]">Composite Score (advisory)</span>
                          <span className="text-[10px] font-mono text-[#A1A1AA]">{pos.composite_score?.toFixed(0)}/100</span>
                        </div>
                        <div className="w-full bg-[#27272a] h-1">
                          <div className={cn("h-full transition-all",
                            pos.composite_score >= 55 ? "bg-[#00FF94]" :
                            pos.composite_score >= 40 ? "bg-[#FFD600]" : "bg-[#FF8800]"
                          )} style={{ width: `${pos.composite_score}%` }} />
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <Target className="h-12 w-12 text-[#A1A1AA] mx-auto mb-4" />
                <h3 className="text-lg font-mono text-white mb-2">No Open Positions</h3>
                <p className="text-sm text-[#A1A1AA]">
                  The auto-trading engine will open positions when valid Supreme Verdict signals appear.
                </p>
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="closed">
          <div className="smi-card p-5">
            <ScrollArea className="h-[500px]">
              {closedPositions.length > 0 ? (
                <div className="space-y-3">
                  {closedPositions.map((pos) => (
                    <div 
                      key={pos.id}
                      className={cn(
                        "p-3 bg-[#121212] border-l-2",
                        pos.realized_pnl >= 0 ? "border-l-[#00FF94]" : "border-l-[#FF0055]"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-sm text-white">{pos.symbol}</span>
                          <Badge 
                            variant="outline"
                            className={cn(
                              "text-xs",
                              pos.direction === "LONG" ? "border-[#00FF94] text-[#00FF94]" : "border-[#FF0055] text-[#FF0055]"
                            )}
                          >
                            {pos.direction}
                          </Badge>
                          <Badge 
                            variant="outline" 
                            className={cn(
                              "text-xs",
                              pos.close_reason === "take_profit" || pos.close_reason === "tp3_hit" 
                                ? "border-[#00FF94] text-[#00FF94]" 
                                : pos.close_reason === "stop_loss"
                                ? "border-[#FF0055] text-[#FF0055]"
                                : "border-[#A1A1AA] text-[#A1A1AA]"
                            )}
                          >
                            {pos.close_reason?.toUpperCase()}
                          </Badge>
                        </div>
                        <span className={cn(
                          "font-mono font-bold",
                          pos.realized_pnl >= 0 ? "text-[#00FF94]" : "text-[#FF0055]"
                        )}>
                          {pos.realized_pnl >= 0 ? "+" : ""}${pos.realized_pnl?.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 mt-2 text-xs text-[#A1A1AA]">
                        <span>Entry: ${formatPrice(pos.entry_price)}</span>
                        <span>Exit: ${formatPrice(pos.current_price)}</span>
                        <span>{new Date(pos.closed_at).toLocaleString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Clock className="h-12 w-12 text-[#A1A1AA] mx-auto mb-4" />
                  <p className="text-sm text-[#A1A1AA]">No closed positions yet</p>
                </div>
              )}
            </ScrollArea>
          </div>
        </TabsContent>

        <TabsContent value="journal">
          <div className="smi-card p-5">
            <ScrollArea className="h-[500px]">
              {journal.length > 0 ? (
                <div className="space-y-3">
                  {journal.map((entry) => (
                    <div 
                      key={entry.id}
                      className={cn(
                        "p-4 bg-[#121212] border-l-4",
                        entry.pnl >= 0 ? "border-l-[#00FF94]" : "border-l-[#FF0055]"
                      )}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-white">{entry.symbol}</span>
                          <Badge className={entry.pnl >= 0 ? "bg-[#00FF94]/20 text-[#00FF94]" : "bg-[#FF0055]/20 text-[#FF0055]"}>
                            {entry.pnl >= 0 ? "WIN" : "LOSS"}
                          </Badge>
                          <span className="text-xs text-[#A1A1AA]">{entry.verdict}</span>
                        </div>
                        <div className="text-right">
                          <p className={cn(
                            "font-mono font-bold",
                            entry.pnl >= 0 ? "text-[#00FF94]" : "text-[#FF0055]"
                          )}>
                            {entry.pnl >= 0 ? "+" : ""}${entry.pnl?.toFixed(2)} ({entry.pnl_pct?.toFixed(2)}%)
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-4 gap-4 text-xs">
                        <div>
                          <span className="text-[#A1A1AA]">Entry</span>
                          <p className="font-mono text-white">${formatPrice(entry.entry_price)}</p>
                        </div>
                        <div>
                          <span className="text-[#A1A1AA]">Exit</span>
                          <p className="font-mono text-white">${formatPrice(entry.exit_price)}</p>
                        </div>
                        <div>
                          <span className="text-[#A1A1AA]">Duration</span>
                          <p className="font-mono text-white">{entry.duration_minutes} min</p>
                        </div>
                        <div>
                          <span className="text-[#A1A1AA]">Close Reason</span>
                          <p className="font-mono text-white">{entry.close_reason}</p>
                        </div>
                      </div>
                      <div className="flex gap-2 mt-2">
                        {entry.tp1_hit && <Badge className="bg-[#00FF94]/20 text-[#00FF94] text-[10px]">TP1</Badge>}
                        {entry.tp2_hit && <Badge className="bg-[#00FF94]/20 text-[#00FF94] text-[10px]">TP2</Badge>}
                        {entry.tp3_hit && <Badge className="bg-[#00FF94]/20 text-[#00FF94] text-[10px]">TP3</Badge>}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <BarChart3 className="h-12 w-12 text-[#A1A1AA] mx-auto mb-4" />
                  <p className="text-sm text-[#A1A1AA]">No trade journal entries yet</p>
                </div>
              )}
            </ScrollArea>
          </div>
        </TabsContent>

        <TabsContent value="analytics">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Performance Summary */}
            <div className="smi-card p-5">
              <h3 className="font-mono text-sm font-semibold text-white mb-4 uppercase tracking-wider flex items-center gap-2">
                <Award className="h-4 w-4 text-[#00FF94]" />
                Performance Summary
              </h3>
              
              {analytics ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-3 bg-[#121212]">
                      <span className="text-xs text-[#A1A1AA]">Total Trades</span>
                      <p className="text-2xl font-mono font-bold text-white">{analytics.total_trades}</p>
                    </div>
                    <div className="p-3 bg-[#121212]">
                      <span className="text-xs text-[#A1A1AA]">Win Rate</span>
                      <p className={cn(
                        "text-2xl font-mono font-bold",
                        analytics.win_rate >= 50 ? "text-[#00FF94]" : "text-[#FF0055]"
                      )}>
                        {analytics.win_rate}%
                      </p>
                    </div>
                    <div className="p-3 bg-[#121212]">
                      <span className="text-xs text-[#A1A1AA]">Total P/L</span>
                      <p className={cn(
                        "text-2xl font-mono font-bold",
                        analytics.total_pnl >= 0 ? "text-[#00FF94]" : "text-[#FF0055]"
                      )}>
                        ${analytics.total_pnl?.toFixed(2)}
                      </p>
                    </div>
                    <div className="p-3 bg-[#121212]">
                      <span className="text-xs text-[#A1A1AA]">Avg Trade</span>
                      <p className={cn(
                        "text-2xl font-mono font-bold",
                        analytics.avg_pnl >= 0 ? "text-[#00FF94]" : "text-[#FF0055]"
                      )}>
                        ${analytics.avg_pnl?.toFixed(2)}
                      </p>
                    </div>
                  </div>

                  <div className="p-3 bg-[#121212]">
                    <span className="text-xs text-[#A1A1AA]">Avg Trade Duration</span>
                    <p className="text-lg font-mono text-white">{analytics.avg_duration_minutes} minutes</p>
                  </div>

                  {analytics.best_trade && (
                    <div className="p-3 bg-[#00FF94]/10 border border-[#00FF94]/30">
                      <span className="text-xs text-[#00FF94]">Best Trade</span>
                      <p className="font-mono text-[#00FF94]">
                        +${analytics.best_trade.pnl?.toFixed(2)} ({analytics.best_trade.symbol})
                      </p>
                    </div>
                  )}

                  {analytics.worst_trade && (
                    <div className="p-3 bg-[#FF0055]/10 border border-[#FF0055]/30">
                      <span className="text-xs text-[#FF0055]">Worst Trade</span>
                      <p className="font-mono text-[#FF0055]">
                        ${analytics.worst_trade.pnl?.toFixed(2)} ({analytics.worst_trade.symbol})
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-[#A1A1AA]">No analytics data yet</p>
              )}
            </div>

            {/* Performance by Verdict */}
            <div className="smi-card p-5">
              <h3 className="font-mono text-sm font-semibold text-white mb-4 uppercase tracking-wider">
                Performance by Signal Type
              </h3>
              
              {analytics?.by_verdict && Object.keys(analytics.by_verdict).length > 0 ? (
                <div className="space-y-3">
                  {Object.entries(analytics.by_verdict).map(([verdict, stats]) => (
                    <div key={verdict} className="p-3 bg-[#121212]">
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-mono text-white">{verdict}</span>
                        <span className={cn(
                          "font-mono font-bold",
                          stats.pnl >= 0 ? "text-[#00FF94]" : "text-[#FF0055]"
                        )}>
                          ${stats.pnl?.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between text-xs text-[#A1A1AA]">
                        <span>Trades: {stats.trades}</span>
                        <span>Win Rate: {stats.win_rate}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#A1A1AA]">No verdict data yet</p>
              )}

              <h3 className="font-mono text-sm font-semibold text-white mt-6 mb-4 uppercase tracking-wider">
                Exit Reasons
              </h3>
              
              {analytics?.by_close_reason && Object.keys(analytics.by_close_reason).length > 0 ? (
                <div className="space-y-2">
                  {Object.entries(analytics.by_close_reason).map(([reason, stats]) => (
                    <div key={reason} className="flex justify-between items-center p-2 bg-[#121212]">
                      <span className="text-sm text-[#A1A1AA]">{reason.replace("_", " ").toUpperCase()}</span>
                      <div className="text-right">
                        <span className="font-mono text-white">{stats.count} trades</span>
                        <span className={cn(
                          "ml-2 font-mono",
                          stats.pnl >= 0 ? "text-[#00FF94]" : "text-[#FF0055]"
                        )}>
                          ${stats.pnl?.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#A1A1AA]">No exit data yet</p>
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
