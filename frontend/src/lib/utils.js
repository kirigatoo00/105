import { clsx } from "clsx";
import { twMerge } from "tailwind-merge"

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function formatPrice(price, decimals) {
  if (price == null || isNaN(price)) return "—";
  const num = Number(price);
  if (decimals !== undefined) return num.toFixed(decimals);
  if (Math.abs(num) >= 1000) return num.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (Math.abs(num) >= 1) return num.toFixed(2);
  if (Math.abs(num) >= 0.01) return num.toFixed(4);
  return num.toFixed(6);
}

export function formatLargeNumber(num) {
  if (num == null || isNaN(num)) return "—";
  const n = Number(num);
  if (Math.abs(n) >= 1e12) return (n / 1e12).toFixed(2) + "T";
  if (Math.abs(n) >= 1e9) return (n / 1e9).toFixed(2) + "B";
  if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(2) + "M";
  if (Math.abs(n) >= 1e3) return (n / 1e3).toFixed(1) + "K";
  return n.toFixed(2);
}

export function formatPercentage(value, decimals = 2) {
  if (value == null || isNaN(value)) return "—";
  return Number(value).toFixed(decimals) + "%";
}

export function getPriceChangeClass(change) {
  if (change == null || isNaN(change)) return "text-[#A1A1AA]";
  const num = Number(change);
  if (num > 0) return "text-[#00FF94]";
  if (num < 0) return "text-[#FF0055]";
  return "text-[#A1A1AA]";
}

export function getIndicatorStatus(name, value) {
  if (value == null) return { label: "N/A", color: "#A1A1AA", status: "N/A", sentiment: "neutral" };
  if (name === "rsi") {
    if (value > 70) return { label: "Overbought", color: "#FF0055", status: "Overbought", sentiment: "bearish" };
    if (value < 30) return { label: "Oversold", color: "#00FF94", status: "Oversold", sentiment: "bullish" };
    return { label: "Neutral", color: "#FFD600", status: "Neutral", sentiment: "neutral" };
  }
  if (name === "macd") {
    const hist = typeof value === "object" ? value?.histogram : value;
    if (hist > 0) return { label: "Bullish", color: "#00FF94", status: "Bullish", sentiment: "bullish" };
    return { label: "Bearish", color: "#FF0055", status: "Bearish", sentiment: "bearish" };
  }
  return { label: "Active", color: "#007AFF", status: "Active", sentiment: "neutral" };
}
