import { useOrderBook } from "@/hooks/useMarketData";
import { cn, formatPrice, formatLargeNumber } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";

export const OrderBook = ({ symbol = "BTCUSDT" }) => {
  const { orderBook, loading, error } = useOrderBook(symbol, 15);

  if (loading) {
    return (
      <div className="smi-card p-4 h-full" data-testid="orderbook-loading">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-mono text-sm font-semibold text-white">ORDER BOOK</h3>
        </div>
        <div className="animate-pulse space-y-2">
          {[...Array(10)].map((_, i) => (
            <div key={i} className="h-6 bg-[#121212] rounded-none" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !orderBook) {
    return (
      <div className="smi-card p-4 h-full" data-testid="orderbook-error">
        <h3 className="font-mono text-sm font-semibold text-white mb-4">ORDER BOOK</h3>
        <p className="text-sm text-[#FF0055]">Failed to load order book</p>
      </div>
    );
  }

  const maxBidTotal = Math.max(...orderBook.bids.map(b => b.total));
  const maxAskTotal = Math.max(...orderBook.asks.map(a => a.total));

  return (
    <div className="smi-card p-4 h-full flex flex-col" data-testid="orderbook">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-mono text-sm font-semibold text-white">ORDER BOOK</h3>
        <span className="text-xs text-[#A1A1AA] font-mono">
          Spread: {formatPrice(orderBook.spread)} ({orderBook.spread_percentage.toFixed(3)}%)
        </span>
      </div>

      {/* Header */}
      <div className="grid grid-cols-3 text-[10px] text-[#A1A1AA] uppercase tracking-wider mb-2 px-1">
        <span>Price</span>
        <span className="text-right">Amount</span>
        <span className="text-right">Total</span>
      </div>

      <ScrollArea className="flex-1">
        {/* Asks (Sells) - Reversed to show highest at top */}
        <div className="space-y-[2px] mb-2">
          {[...orderBook.asks].reverse().slice(0, 10).map((ask, i) => (
            <div
              key={`ask-${i}`}
              className="relative grid grid-cols-3 text-xs font-mono py-1 px-1"
              data-testid={`orderbook-ask-${i}`}
            >
              <div
                className="absolute inset-0 bg-[#FF0055]/10"
                style={{ width: `${(ask.total / maxAskTotal) * 100}%`, right: 0, left: 'auto' }}
              />
              <span className="relative text-[#FF0055]">{formatPrice(ask.price)}</span>
              <span className="relative text-right text-white">{ask.quantity.toFixed(4)}</span>
              <span className="relative text-right text-[#A1A1AA]">{formatLargeNumber(ask.total)}</span>
            </div>
          ))}
        </div>

        {/* Spread Indicator */}
        <div className="py-2 border-y border-[#27272a] my-2">
          <div className="flex items-center justify-center gap-2">
            <span className="text-lg font-mono font-bold text-white">
              {formatPrice(orderBook.bids[0]?.price || 0)}
            </span>
          </div>
        </div>

        {/* Bids (Buys) */}
        <div className="space-y-[2px]">
          {orderBook.bids.slice(0, 10).map((bid, i) => (
            <div
              key={`bid-${i}`}
              className="relative grid grid-cols-3 text-xs font-mono py-1 px-1"
              data-testid={`orderbook-bid-${i}`}
            >
              <div
                className="absolute inset-0 bg-[#00FF94]/10"
                style={{ width: `${(bid.total / maxBidTotal) * 100}%` }}
              />
              <span className="relative text-[#00FF94]">{formatPrice(bid.price)}</span>
              <span className="relative text-right text-white">{bid.quantity.toFixed(4)}</span>
              <span className="relative text-right text-[#A1A1AA]">{formatLargeNumber(bid.total)}</span>
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
};
