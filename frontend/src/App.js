import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { Layout } from "@/components/Layout";
import Dashboard from "@/pages/Dashboard";
import TechnicalAnalysis from "@/pages/TechnicalAnalysis";
import Signals from "@/pages/Signals";
import Sentiment from "@/pages/Sentiment";
import Macro from "@/pages/Macro";
import Trading from "@/pages/Trading";
import Backtest from "@/pages/Backtest";
import Settings from "@/pages/Settings";
import WarRoom from "@/pages/WarRoom";

function App() {
  return (
    <div className="App dark">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="technical" element={<TechnicalAnalysis />} />
            <Route path="signals" element={<Signals />} />
            <Route path="war-room" element={<WarRoom />} />
            <Route path="trading" element={<Trading />} />
            <Route path="backtest" element={<Backtest />} />
            <Route path="sentiment" element={<Sentiment />} />
            <Route path="macro" element={<Macro />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" theme="dark" />
    </div>
  );
}

export default App;
