import { Outlet, NavLink, useLocation } from "react-router-dom";
import { 
  LayoutDashboard, 
  LineChart, 
  Signal, 
  Brain,
  Settings,
  Activity,
  Menu,
  X,
  Globe,
  DollarSign,
  BarChart3,
  Crosshair
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

const navItems = [
  { path: "/", label: "Dashboard", icon: LayoutDashboard },
  { path: "/technical", label: "Technical", icon: LineChart },
  { path: "/signals", label: "Signals", icon: Signal },
  { path: "/war-room", label: "War Room", icon: Crosshair, accent: true },
  { path: "/trading", label: "Trading", icon: DollarSign },
  { path: "/backtest", label: "Backtest", icon: BarChart3 },
  { path: "/sentiment", label: "Sentiment", icon: Brain },
  { path: "/macro", label: "Macro", icon: Globe },
  { path: "/settings", label: "Settings", icon: Settings },
];

const NavItem = ({ item, onClick }) => {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.path}
      onClick={onClick}
      className={({ isActive }) =>
        cn(
          "flex items-center gap-3 px-4 py-3 text-sm font-medium transition-all duration-200",
          "hover:bg-white/5 hover:text-white",
          isActive
            ? item.accent
              ? "text-[#FF6B00] bg-[#FF6B00]/5 border-r-2 border-[#FF6B00]"
              : "text-[#00FF94] bg-white/5 border-r-2 border-[#00FF94]"
            : item.accent
              ? "text-[#FF6B00]/70"
              : "text-[#A1A1AA]"
        )
      }
      data-testid={`nav-${item.path.replace('/','')||'dashboard'}`}
    >
      <Icon className="h-5 w-5" />
      <span className="font-sans">{item.label}</span>
    </NavLink>
  );
};

export const Layout = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  return (
    <div className="flex min-h-screen bg-[#050505]">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 border-r border-[#27272a] bg-[#0a0a0a]">
        {/* Logo */}
        <div className="flex items-center gap-3 px-6 py-5 border-b border-[#27272a]">
          <div className="flex items-center justify-center w-10 h-10 bg-[#00FF94] rounded-none">
            <Activity className="h-6 w-6 text-black" />
          </div>
          <div>
            <h1 className="font-mono text-lg font-bold text-white tracking-tight">SMI</h1>
            <p className="text-[10px] text-[#A1A1AA] uppercase tracking-widest">Market Intelligence</p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4" data-testid="desktop-nav">
          {navItems.map((item) => (
            <NavItem key={item.path} item={item} />
          ))}
        </nav>

        {/* Status Footer */}
        <div className="px-4 py-4 border-t border-[#27272a]">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-[#00FF94] rounded-full animate-pulse" />
            <span className="text-xs text-[#A1A1AA] font-mono">LIVE</span>
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-50 bg-[#0a0a0a] border-b border-[#27272a]">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center w-8 h-8 bg-[#00FF94] rounded-none">
              <Activity className="h-5 w-5 text-black" />
            </div>
            <span className="font-mono text-base font-bold text-white">SMI</span>
          </div>
          
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="text-white" data-testid="mobile-menu-btn">
                <Menu className="h-6 w-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 bg-[#0a0a0a] border-r border-[#27272a] p-0">
              <div className="flex items-center gap-3 px-6 py-5 border-b border-[#27272a]">
                <div className="flex items-center justify-center w-10 h-10 bg-[#00FF94] rounded-none">
                  <Activity className="h-6 w-6 text-black" />
                </div>
                <div>
                  <h1 className="font-mono text-lg font-bold text-white tracking-tight">SMI</h1>
                  <p className="text-[10px] text-[#A1A1AA] uppercase tracking-widest">Market Intelligence</p>
                </div>
              </div>
              <nav className="py-4" data-testid="mobile-nav">
                {navItems.map((item) => (
                  <NavItem key={item.path} item={item} onClick={() => setMobileOpen(false)} />
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 overflow-auto md:p-6 p-4 pt-20 md:pt-6">
        <div className="max-w-[1800px] mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
};
