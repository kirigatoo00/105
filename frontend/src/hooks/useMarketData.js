import { useState, useEffect, useCallback, useRef } from "react";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const WS_URL = process.env.REACT_APP_BACKEND_URL?.replace('https://', 'wss://').replace('http://', 'ws://');

export function useMarketData(refreshInterval = 10000) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const prevPrices = useRef({ btc: null, eth: null });

  const fetchData = useCallback(async () => {
    try {
      const response = await axios.get(`${API}/market/overview`);
      const newData = response.data;
      
      // Track price changes for animation
      if (newData?.prices?.BTCUSDT?.price) {
        prevPrices.current.btc = data?.prices?.BTCUSDT?.price;
      }
      if (newData?.prices?.ETHUSDT?.price) {
        prevPrices.current.eth = data?.prices?.ETHUSDT?.price;
      }
      
      setData(newData);
      setLastUpdated(new Date());
      setError(null);
    } catch (err) {
      console.error("Failed to fetch market data:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [data]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, refreshInterval);
    return () => clearInterval(interval);
  }, [refreshInterval]);

  // Separate effect for initial load
  useEffect(() => {
    fetchData();
  }, []);

  return { data, loading, error, lastUpdated, refetch: fetchData, prevPrices: prevPrices.current };
}

// WebSocket hook for real-time price updates
export function useWebSocketPrices() {
  const [prices, setPrices] = useState({ BTCUSDT: null, ETHUSDT: null });
  const [connected, setConnected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(null);
  const wsRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);

  const connect = useCallback(() => {
    if (!WS_URL) return;
    
    try {
      const ws = new WebSocket(`${WS_URL}/ws/prices`);
      
      ws.onopen = () => {
        console.log('WebSocket connected');
        setConnected(true);
      };
      
      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          if (message.type === 'price_update') {
            setPrices(message.data);
            setLastUpdate(new Date(message.timestamp));
          } else if (message.type === 'new_signal') {
            // Handle new signal notification
            console.log('New signal received:', message.data);
          }
        } catch (e) {
          console.error('WebSocket message parse error:', e);
        }
      };
      
      ws.onclose = () => {
        console.log('WebSocket disconnected');
        setConnected(false);
        // Reconnect after 5 seconds
        reconnectTimeoutRef.current = setTimeout(connect, 5000);
      };
      
      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        ws.close();
      };
      
      wsRef.current = ws;
    } catch (error) {
      console.error('WebSocket connection error:', error);
    }
  }, []);

  useEffect(() => {
    connect();
    
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, [connect]);

  return { prices, connected, lastUpdate };
}

export function usePrice(symbol = "BTCUSDT", refreshInterval = 10000) {
  const [price, setPrice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchPrice = useCallback(async () => {
    try {
      const response = await axios.get(`${API}/market/price/${symbol}`);
      setPrice(response.data);
      setError(null);
    } catch (err) {
      console.error(`Failed to fetch price for ${symbol}:`, err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [symbol]);

  useEffect(() => {
    fetchPrice();
    const interval = setInterval(fetchPrice, refreshInterval);
    return () => clearInterval(interval);
  }, [fetchPrice, refreshInterval]);

  return { price, loading, error, refetch: fetchPrice };
}

export function useCandles(symbol = "BTCUSDT", interval = "1h", limit = 100) {
  const [candles, setCandles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchCandles = useCallback(async () => {
    try {
      const response = await axios.get(`${API}/market/candles/${symbol}`, {
        params: { interval, limit },
      });
      setCandles(response.data);
      setError(null);
    } catch (err) {
      console.error("Failed to fetch candles:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [symbol, interval, limit]);

  useEffect(() => {
    fetchCandles();
  }, [fetchCandles]);

  return { candles, loading, error, refetch: fetchCandles };
}

export function useIndicators(symbol = "BTCUSDT", interval = "1h") {
  const [indicators, setIndicators] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchIndicators = useCallback(async () => {
    try {
      const response = await axios.get(`${API}/analysis/indicators/${symbol}`, {
        params: { interval },
      });
      setIndicators(response.data);
      setError(null);
    } catch (err) {
      console.error("Failed to fetch indicators:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [symbol, interval]);

  useEffect(() => {
    fetchIndicators();
  }, [fetchIndicators]);

  return { indicators, loading, error, refetch: fetchIndicators };
}

export function useSignals(symbol = "BTCUSDT") {
  const [signals, setSignals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchSignals = useCallback(async () => {
    try {
      const response = await axios.get(`${API}/analysis/signals/${symbol}`);
      setSignals(response.data);
      setError(null);
    } catch (err) {
      console.error("Failed to fetch signals:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [symbol]);

  useEffect(() => {
    fetchSignals();
  }, [fetchSignals]);

  return { signals, loading, error, refetch: fetchSignals };
}

export function useSignalHistory(symbol = null, limit = 50) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchHistory = useCallback(async () => {
    try {
      const params = { limit };
      if (symbol) params.symbol = symbol;
      const response = await axios.get(`${API}/signals/history`, { params });
      setHistory(response.data);
      setError(null);
    } catch (err) {
      console.error("Failed to fetch signal history:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [symbol, limit]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  return { history, loading, error, refetch: fetchHistory };
}

export function useSignalStats() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchStats = useCallback(async () => {
    try {
      const response = await axios.get(`${API}/signals/stats`);
      setStats(response.data);
      setError(null);
    } catch (err) {
      console.error("Failed to fetch signal stats:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  return { stats, loading, error, refetch: fetchStats };
}

export function useOrderBook(symbol = "BTCUSDT", limit = 20) {
  const [orderBook, setOrderBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchOrderBook = useCallback(async () => {
    try {
      const response = await axios.get(`${API}/market/orderbook/${symbol}`, {
        params: { limit },
      });
      setOrderBook(response.data);
      setError(null);
    } catch (err) {
      console.error("Failed to fetch order book:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [symbol, limit]);

  useEffect(() => {
    fetchOrderBook();
    const interval = setInterval(fetchOrderBook, 5000);
    return () => clearInterval(interval);
  }, [fetchOrderBook]);

  return { orderBook, loading, error, refetch: fetchOrderBook };
}

export function useFearGreed() {
  const [fearGreed, setFearGreed] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchFearGreed = useCallback(async () => {
    try {
      const response = await axios.get(`${API}/sentiment/fear-greed`);
      setFearGreed(response.data);
      setError(null);
    } catch (err) {
      console.error("Failed to fetch Fear & Greed:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFearGreed();
  }, [fetchFearGreed]);

  return { fearGreed, loading, error, refetch: fetchFearGreed };
}

export function useFullAnalysis(symbol = "BTCUSDT") {
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchAnalysis = useCallback(async () => {
    try {
      const response = await axios.get(`${API}/analysis/full/${symbol}`);
      setAnalysis(response.data);
      setError(null);
    } catch (err) {
      console.error("Failed to fetch full analysis:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [symbol]);

  useEffect(() => {
    fetchAnalysis();
    const interval = setInterval(fetchAnalysis, 30000);
    return () => clearInterval(interval);
  }, [fetchAnalysis]);

  return { analysis, loading, error, refetch: fetchAnalysis };
}
