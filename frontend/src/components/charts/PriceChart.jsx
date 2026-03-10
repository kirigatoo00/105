import { useEffect, useRef, useState } from "react";
import { createChart, ColorType, CandlestickSeries } from "lightweight-charts";
import { useCandles } from "@/hooks/useMarketData";
import { cn } from "@/lib/utils";

export const PriceChart = ({ symbol = "BTCUSDT", height = 400 }) => {
  const chartContainerRef = useRef(null);
  const chartRef = useRef(null);
  const seriesRef = useRef(null);
  const { candles, loading, error } = useCandles(symbol, "1h", 200);
  const [interval, setInterval] = useState("1h");

  useEffect(() => {
    if (!chartContainerRef.current) return;

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: "#0a0a0a" },
        textColor: "#A1A1AA",
        fontFamily: "'JetBrains Mono', monospace",
      },
      grid: {
        vertLines: { color: "#18181b" },
        horzLines: { color: "#18181b" },
      },
      width: chartContainerRef.current.clientWidth,
      height: height,
      crosshair: {
        vertLine: {
          color: "#00FF94",
          labelBackgroundColor: "#00FF94",
        },
        horzLine: {
          color: "#00FF94",
          labelBackgroundColor: "#00FF94",
        },
      },
      rightPriceScale: {
        borderColor: "#27272a",
        scaleMargins: {
          top: 0.1,
          bottom: 0.1,
        },
      },
      timeScale: {
        borderColor: "#27272a",
        timeVisible: true,
        secondsVisible: false,
      },
      localization: {
        locale: "en-US",
        dateFormat: "yyyy-MM-dd",
      },
    });

    // In v5, use addSeries with CandlestickSeries
    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: "#00FF94",
      downColor: "#FF0055",
      borderDownColor: "#FF0055",
      borderUpColor: "#00FF94",
      wickDownColor: "#FF0055",
      wickUpColor: "#00FF94",
    });

    chartRef.current = chart;
    seriesRef.current = candleSeries;

    const handleResize = () => {
      if (chartContainerRef.current) {
        chart.applyOptions({ width: chartContainerRef.current.clientWidth });
      }
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      chart.remove();
    };
  }, [height]);

  useEffect(() => {
    if (seriesRef.current && candles.length > 0) {
      const formattedCandles = candles.map((c) => ({
        time: c.time,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
      }));
      seriesRef.current.setData(formattedCandles);
      chartRef.current?.timeScale().fitContent();
    }
  }, [candles]);

  const intervals = [
    { value: "1m", label: "1m" },
    { value: "5m", label: "5m" },
    { value: "15m", label: "15m" },
    { value: "1h", label: "1H" },
    { value: "4h", label: "4H" },
    { value: "1d", label: "1D" },
  ];

  if (error) {
    return (
      <div className="flex items-center justify-center h-full text-[#FF0055]" data-testid="chart-error">
        Failed to load chart data
      </div>
    );
  }

  return (
    <div className="relative" data-testid="price-chart">
      {/* Interval Selector */}
      <div className="absolute top-2 left-2 z-10 flex gap-1">
        {intervals.map((i) => (
          <button
            key={i.value}
            onClick={() => setInterval(i.value)}
            className={cn(
              "px-2 py-1 text-xs font-mono transition-colors",
              interval === i.value
                ? "bg-[#00FF94] text-black"
                : "bg-[#121212] text-[#A1A1AA] hover:text-white"
            )}
            data-testid={`interval-${i.value}`}
          >
            {i.label}
          </button>
        ))}
      </div>

      {/* Chart Container */}
      <div
        ref={chartContainerRef}
        className={cn("w-full", loading && "opacity-50")}
        style={{ height }}
      />

      {/* Loading Overlay */}
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0a0a0a]/50">
          <span className="font-mono text-sm text-[#A1A1AA] loading-cursor">Loading</span>
        </div>
      )}
    </div>
  );
};
