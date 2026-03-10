import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Bell, Monitor, Palette, Shield, Save, Send, CheckCircle2, XCircle, Search, Loader2, Clock, History } from "lucide-react";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function Settings() {
  const [settings, setSettings] = useState({
    refreshInterval: "30",
    defaultSymbol: "BTCUSDT",
    alertsEnabled: true,
    soundEnabled: false,
    darkMode: true,
    compactView: false,
  });

  const [telegram, setTelegram] = useState({
    enabled: false,
    bot_token: "",
    chat_id: "",
    has_token: false,
    has_chat_id: false,
    notify_trade_open: true,
    notify_trade_close: true,
    notify_sl_tp_hit: true,
    notify_economic_pause: true,
    notify_daily_summary: true,
  });
  const [telegramLoading, setTelegramLoading] = useState(false);
  const [testingTelegram, setTestingTelegram] = useState(false);
  const [discoveringChatId, setDiscoveringChatId] = useState(false);
  const [alertHistory, setAlertHistory] = useState([]);
  const [alertHistoryTotal, setAlertHistoryTotal] = useState(0);

  useEffect(() => {
    const fetchTelegramConfig = async () => {
      try {
        const res = await axios.get(`${API}/telegram/config`);
        setTelegram(prev => ({ ...prev, ...res.data }));
      } catch (e) { /* silent */ }
    };
    const fetchAlertHistory = async () => {
      try {
        const res = await axios.get(`${API}/telegram/alert-history`);
        setAlertHistory(res.data.alerts || []);
        setAlertHistoryTotal(res.data.total || 0);
      } catch (e) { /* silent */ }
    };
    fetchTelegramConfig();
    fetchAlertHistory();
  }, []);

  const handleSave = () => {
    localStorage.setItem("smi-settings", JSON.stringify(settings));
    toast.success("Settings saved successfully");
  };

  const updateSetting = (key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleSaveTelegram = async () => {
    setTelegramLoading(true);
    try {
      const res = await axios.post(`${API}/telegram/config`, {
        bot_token: telegram.bot_token,
        chat_id: telegram.chat_id,
        enabled: telegram.enabled,
        notify_trade_open: telegram.notify_trade_open,
        notify_trade_close: telegram.notify_trade_close,
        notify_sl_tp_hit: telegram.notify_sl_tp_hit,
        notify_economic_pause: telegram.notify_economic_pause,
        notify_daily_summary: telegram.notify_daily_summary,
      });
      setTelegram(prev => ({ ...prev, ...res.data.config }));
      toast.success("Telegram settings saved");
    } catch (e) {
      toast.error("Failed to save Telegram settings");
    } finally {
      setTelegramLoading(false);
    }
  };

  const handleTestTelegram = async () => {
    setTestingTelegram(true);
    try {
      await axios.post(`${API}/telegram/test`);
      toast.success("Test notification sent! Check your Telegram.");
    } catch (e) {
      toast.error(e.response?.data?.detail || "Failed to send test notification");
    } finally {
      setTestingTelegram(false);
    }
  };

  const handleDiscoverChatId = async () => {
    setDiscoveringChatId(true);
    try {
      const res = await axios.post(`${API}/telegram/discover-chat-id`);
      if (res.data.success) {
        setTelegram(prev => ({ ...prev, chat_id: res.data.chat_id, has_chat_id: true, enabled: true }));
        toast.success(`Chat ID discovered: ${res.data.chat_id}`);
      } else {
        toast.warning(res.data.message || "No messages found. Send /start to your bot on Telegram first.");
      }
    } catch (e) {
      toast.error(e.response?.data?.detail || "Failed to discover Chat ID. Make sure the Bot Token is saved first.");
    } finally {
      setDiscoveringChatId(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl" data-testid="settings-page">
      <div>
        <h1 className="text-2xl md:text-3xl font-mono font-bold text-white tracking-tight">
          SETTINGS
        </h1>
        <p className="text-sm text-[#A1A1AA] mt-1">
          Configure your SMI dashboard preferences
        </p>
      </div>

      <Tabs defaultValue="general" className="w-full">
        <TabsList className="bg-[#0a0a0a] border border-[#27272a] p-1 rounded-none">
          <TabsTrigger 
            value="general" 
            className="data-[state=active]:bg-[#00FF94] data-[state=active]:text-black rounded-none"
          >
            <Monitor className="h-4 w-4 mr-2" />
            General
          </TabsTrigger>
          <TabsTrigger 
            value="telegram"
            className="data-[state=active]:bg-[#00FF94] data-[state=active]:text-black rounded-none"
          >
            <Send className="h-4 w-4 mr-2" />
            Telegram
          </TabsTrigger>
          <TabsTrigger 
            value="notifications"
            className="data-[state=active]:bg-[#00FF94] data-[state=active]:text-black rounded-none"
          >
            <Bell className="h-4 w-4 mr-2" />
            Notifications
          </TabsTrigger>
          <TabsTrigger 
            value="appearance"
            className="data-[state=active]:bg-[#00FF94] data-[state=active]:text-black rounded-none"
          >
            <Palette className="h-4 w-4 mr-2" />
            Appearance
          </TabsTrigger>
        </TabsList>

        {/* General Settings */}
        <TabsContent value="general" className="mt-4 space-y-4">
          <div className="smi-card p-5 space-y-6">
            <h3 className="font-mono text-sm font-semibold text-white uppercase tracking-wider">
              Data Settings
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm text-white">Default Trading Pair</label>
                  <p className="text-xs text-[#A1A1AA]">Symbol shown on dashboard load</p>
                </div>
                <Select
                  value={settings.defaultSymbol}
                  onValueChange={(v) => updateSetting("defaultSymbol", v)}
                >
                  <SelectTrigger className="w-[140px] bg-[#121212] border-[#27272a] text-white" data-testid="default-symbol-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#0a0a0a] border-[#27272a]">
                    <SelectItem value="BTCUSDT" className="text-white hover:bg-[#121212]">BTC/USDT</SelectItem>
                    <SelectItem value="ETHUSDT" className="text-white hover:bg-[#121212]">ETH/USDT</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-sm text-white">Data Refresh Interval</label>
                  <p className="text-xs text-[#A1A1AA]">How often to fetch new data</p>
                </div>
                <Select
                  value={settings.refreshInterval}
                  onValueChange={(v) => updateSetting("refreshInterval", v)}
                >
                  <SelectTrigger className="w-[140px] bg-[#121212] border-[#27272a] text-white" data-testid="refresh-interval-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#0a0a0a] border-[#27272a]">
                    <SelectItem value="10" className="text-white hover:bg-[#121212]">10 seconds</SelectItem>
                    <SelectItem value="30" className="text-white hover:bg-[#121212]">30 seconds</SelectItem>
                    <SelectItem value="60" className="text-white hover:bg-[#121212]">1 minute</SelectItem>
                    <SelectItem value="300" className="text-white hover:bg-[#121212]">5 minutes</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Telegram Settings */}
        <TabsContent value="telegram" className="mt-4 space-y-4">
          <div className="smi-card p-5 space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Send className="h-4 w-4 text-[#007AFF]" />
                <h3 className="font-mono text-sm font-semibold text-white uppercase tracking-wider">
                  Telegram Integration
                </h3>
              </div>
              <div className="flex items-center gap-2">
                {telegram.has_token && telegram.has_chat_id ? (
                  <span className="text-[10px] font-mono px-2 py-0.5 bg-[#00FF94]/20 text-[#00FF94] flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" /> CONNECTED
                  </span>
                ) : telegram.has_token && !telegram.has_chat_id ? (
                  <span className="text-[10px] font-mono px-2 py-0.5 bg-[#FFD600]/20 text-[#FFD600] flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" /> TOKEN SET – ADD CHAT ID
                  </span>
                ) : (
                  <span className="text-[10px] font-mono px-2 py-0.5 bg-[#FF0055]/20 text-[#FF0055] flex items-center gap-1">
                    <XCircle className="h-3 w-3" /> NOT CONFIGURED
                  </span>
                )}
                <Switch
                  checked={telegram.enabled}
                  onCheckedChange={(v) => setTelegram(prev => ({ ...prev, enabled: v }))}
                  data-testid="telegram-enabled-switch"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-sm text-white mb-1 block">Bot Token</label>
                <p className="text-xs text-[#A1A1AA] mb-2">Get from @BotFather on Telegram</p>
                <Input
                  type="password"
                  placeholder="Enter bot token..."
                  value={telegram.bot_token}
                  onChange={(e) => setTelegram(prev => ({ ...prev, bot_token: e.target.value }))}
                  className="bg-[#121212] border-[#27272a] text-white font-mono"
                  data-testid="telegram-bot-token-input"
                />
              </div>

              <div>
                <label className="text-sm text-white mb-1 block">Chat ID</label>
                <p className="text-xs text-[#A1A1AA] mb-2">Your Telegram chat/group ID. Use the Discover button or @userinfobot to find it.</p>
                <div className="flex gap-2">
                  <Input
                    type="text"
                    placeholder="Enter chat ID..."
                    value={telegram.chat_id}
                    onChange={(e) => setTelegram(prev => ({ ...prev, chat_id: e.target.value }))}
                    className="bg-[#121212] border-[#27272a] text-white font-mono flex-1"
                    data-testid="telegram-chat-id-input"
                  />
                  <Button
                    onClick={handleDiscoverChatId}
                    disabled={discoveringChatId || !telegram.bot_token}
                    variant="outline"
                    className="border-[#007AFF]/50 text-[#007AFF] hover:bg-[#007AFF]/10 flex items-center gap-1.5 whitespace-nowrap"
                    data-testid="discover-chat-id-btn"
                    title="Auto-discover Chat ID via /getUpdates. Send /start to your bot first."
                  >
                    {discoveringChatId ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Search className="h-4 w-4" />
                    )}
                    {discoveringChatId ? "SCANNING..." : "DISCOVER"}
                  </Button>
                </div>
                <p className="text-[10px] text-[#A1A1AA]/60 mt-1 font-mono">
                  Step 1: Save your Bot Token above. Step 2: Send /start to your bot on Telegram. Step 3: Click DISCOVER.
                </p>
              </div>
            </div>

            {/* Notification Preferences */}
            <div className="border-t border-[#27272a] pt-4">
              <h4 className="text-xs text-[#A1A1AA] uppercase tracking-wider mb-3">Alert Types</h4>
              <div className="space-y-3">
                {[
                  { key: "notify_trade_open", label: "Trade Entries", desc: "When a new position is opened" },
                  { key: "notify_trade_close", label: "Trade Exits", desc: "When a position is closed (win/loss)" },
                  { key: "notify_sl_tp_hit", label: "SL/TP Hits", desc: "Stop loss and take profit triggers" },
                  { key: "notify_economic_pause", label: "Economic Events", desc: "Trading paused for high-impact news" },
                  { key: "notify_daily_summary", label: "Daily Summary", desc: "End-of-day P/L report at 20:00 UTC" },
                ].map(({ key, label, desc }) => (
                  <div key={key} className="flex items-center justify-between p-3 bg-[#121212]">
                    <div>
                      <label className="text-sm text-white">{label}</label>
                      <p className="text-xs text-[#A1A1AA]">{desc}</p>
                    </div>
                    <Switch
                      checked={telegram[key]}
                      onCheckedChange={(v) => setTelegram(prev => ({ ...prev, [key]: v }))}
                      data-testid={`telegram-${key}-switch`}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex gap-3">
              <Button
                onClick={handleSaveTelegram}
                disabled={telegramLoading}
                className="smi-btn-primary flex items-center gap-2"
                data-testid="save-telegram-btn"
              >
                <Save className="h-4 w-4" />
                {telegramLoading ? "SAVING..." : "SAVE TELEGRAM"}
              </Button>
              <Button
                onClick={handleTestTelegram}
                disabled={testingTelegram || !telegram.bot_token || !telegram.chat_id}
                variant="outline"
                className="border-[#27272a] text-white hover:bg-[#121212] flex items-center gap-2"
                data-testid="test-telegram-btn"
              >
                <Send className="h-4 w-4" />
                {testingTelegram ? "SENDING..." : "SEND TEST"}
              </Button>
            </div>
          </div>

          {/* V4.3: Telegram Alert History */}
          <div className="smi-card p-5 space-y-4" data-testid="telegram-alert-history">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-[#FFD600]" />
                <h3 className="font-mono text-sm font-semibold text-white uppercase tracking-wider">
                  Alert History
                </h3>
              </div>
              <span className="text-[10px] font-mono text-[#A1A1AA]">
                {alertHistoryTotal} total sent
              </span>
            </div>

            {alertHistory.length === 0 ? (
              <div className="text-center py-6">
                <Send className="h-8 w-8 text-[#27272a] mx-auto mb-2" />
                <p className="text-xs text-[#A1A1AA] font-mono">No alerts sent yet</p>
                <p className="text-[10px] text-[#A1A1AA]/60 mt-1">
                  Alerts are sent when a ROBUST 3/3 config is discovered
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[320px] overflow-y-auto">
                {alertHistory.map((alert, i) => (
                  <div 
                    key={i} 
                    className={cn(
                      "p-3 border text-xs font-mono",
                      alert.success 
                        ? "bg-[#00FF94]/5 border-[#00FF94]/20" 
                        : "bg-[#FF0055]/5 border-[#FF0055]/20"
                    )}
                    data-testid={`alert-history-item-${i}`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className={cn(
                        "text-[10px] px-1.5 py-0.5",
                        alert.success ? "bg-[#00FF94]/20 text-[#00FF94]" : "bg-[#FF0055]/20 text-[#FF0055]"
                      )}>
                        {alert.success ? "DELIVERED" : "FAILED"}
                      </span>
                      <span className="text-[10px] text-[#A1A1AA] flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {alert.timestamp ? new Date(alert.timestamp).toLocaleString() : "—"}
                      </span>
                    </div>
                    <p className="text-[#A1A1AA] whitespace-pre-wrap break-words leading-relaxed" 
                       style={{ maxHeight: "80px", overflow: "hidden" }}>
                      {(alert.text || "").replace(/<[^>]*>/g, "").substring(0, 200)}
                      {(alert.text || "").length > 200 ? "..." : ""}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        {/* Notification Settings */}
        <TabsContent value="notifications" className="mt-4 space-y-4">
          <div className="smi-card p-5 space-y-6">
            <h3 className="font-mono text-sm font-semibold text-white uppercase tracking-wider">
              Browser Alert Preferences
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-[#121212]">
                <div>
                  <label className="text-sm text-white">Signal Alerts</label>
                  <p className="text-xs text-[#A1A1AA]">Notify when new trading signals appear</p>
                </div>
                <Switch
                  checked={settings.alertsEnabled}
                  onCheckedChange={(v) => updateSetting("alertsEnabled", v)}
                  data-testid="alerts-enabled-switch"
                />
              </div>
              <div className="flex items-center justify-between p-3 bg-[#121212]">
                <div>
                  <label className="text-sm text-white">Sound Notifications</label>
                  <p className="text-xs text-[#A1A1AA]">Play sound for important alerts</p>
                </div>
                <Switch
                  checked={settings.soundEnabled}
                  onCheckedChange={(v) => updateSetting("soundEnabled", v)}
                  data-testid="sound-enabled-switch"
                />
              </div>
            </div>
          </div>
        </TabsContent>

        {/* Appearance Settings */}
        <TabsContent value="appearance" className="mt-4 space-y-4">
          <div className="smi-card p-5 space-y-6">
            <h3 className="font-mono text-sm font-semibold text-white uppercase tracking-wider">
              Display Options
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-[#121212]">
                <div>
                  <label className="text-sm text-white">Dark Mode</label>
                  <p className="text-xs text-[#A1A1AA]">Use dark theme (recommended for trading)</p>
                </div>
                <Switch
                  checked={settings.darkMode}
                  onCheckedChange={(v) => updateSetting("darkMode", v)}
                  data-testid="dark-mode-switch"
                />
              </div>
              <div className="flex items-center justify-between p-3 bg-[#121212]">
                <div>
                  <label className="text-sm text-white">Compact View</label>
                  <p className="text-xs text-[#A1A1AA]">Reduce spacing for more data density</p>
                </div>
                <Switch
                  checked={settings.compactView}
                  onCheckedChange={(v) => updateSetting("compactView", v)}
                  data-testid="compact-view-switch"
                />
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      <div className="flex justify-end">
        <Button 
          onClick={handleSave}
          className="smi-btn-primary flex items-center gap-2"
          data-testid="save-settings-btn"
        >
          <Save className="h-4 w-4" />
          SAVE SETTINGS
        </Button>
      </div>

      <div className="text-center text-xs text-[#A1A1AA] font-mono pt-4 border-t border-[#27272a]">
        <p>Supreme Market Intelligence v4.3.0</p>
        <p className="mt-1">Built with React, FastAPI & TradingView Charts</p>
      </div>
    </div>
  );
}
