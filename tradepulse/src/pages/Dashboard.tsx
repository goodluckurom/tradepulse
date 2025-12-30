import React, { useState, useCallback } from 'react';
import Sidebar from '../components/dashboard/Sidebar';
import DashboardHeader from '../components/dashboard/DashboardHeader';
import Watchlist from '../components/dashboard/Watchlist';
import MainChart from '../components/dashboard/MainChart';
import RightPanel from '../components/dashboard/RightPanel';
import TradeSheet from '../components/dashboard/TradeSheet';
import PositionsPanel from '../components/dashboard/PositionsPanel';

const Dashboard: React.FC = () => {
  const [activeSymbol, setActiveSymbol] = useState('BTCUSDT');
  const [currentPrice, setCurrentPrice] = useState(42000);
  const [change24h] = useState(2.45);
  const [tradeSheetOpen, setTradeSheetOpen] = useState(false);

  const handleSymbolChange = useCallback((symbol: string) => {
    setActiveSymbol(symbol);
    const basePrices: Record<string, number> = {
      BTCUSDT: 42000,
      ETHUSDT: 2200,
      SOLUSDT: 95,
      BNBUSDT: 320,
      XRPUSDT: 0.62,
    };
    setCurrentPrice(basePrices[symbol] || 100);
  }, []);

  const handlePriceUpdate = useCallback((price: number) => {
    setCurrentPrice(price);
  }, []);

  return (
    <div className="h-screen w-full bg-[#050911] text-white flex overflow-hidden">
      {/* Sidebar */}
      <Sidebar />

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        {/* Header */}
        <DashboardHeader
          symbol={activeSymbol}
          price={currentPrice}
          change24h={change24h}
        />

        {/* Content Area */}
        <div className="flex-1 p-2 overflow-hidden flex flex-col gap-2">
          {/* Main Trading Area */}
          <div className="flex-1 flex gap-2 min-h-0">
            {/* Left - Watchlist */}
            <div className="w-44 flex-shrink-0">
              <Watchlist
                activeSymbol={activeSymbol}
                onSymbolChange={handleSymbolChange}
              />
            </div>

            {/* Center - Main Chart (maximized) */}
            <div className="flex-1 min-w-0">
              <MainChart
                symbol={activeSymbol}
                onPriceUpdate={handlePriceUpdate}
              />
            </div>

            {/* Right - Tabbed Panel */}
            <div className="w-52 flex-shrink-0">
              <RightPanel
                symbol={activeSymbol}
                currentPrice={currentPrice}
                onTradeClick={() => setTradeSheetOpen(true)}
              />
            </div>
          </div>

          {/* Bottom - Collapsible Positions */}
          <PositionsPanel />
        </div>
      </div>

      {/* Trade Sheet (slide-out) */}
      <TradeSheet
        isOpen={tradeSheetOpen}
        onClose={() => setTradeSheetOpen(false)}
        symbol={activeSymbol}
        currentPrice={currentPrice}
      />
    </div>
  );
};

export default Dashboard;



