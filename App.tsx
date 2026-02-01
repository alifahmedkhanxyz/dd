
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { LineChart, Line, ResponsiveContainer, YAxis } from 'recharts';
import { GameState, MarketInsight, Upgrade } from './types';
import { INITIAL_UPGRADES, MAX_ENERGY_DEFAULT, ENERGY_REGEN_RATE } from './constants';
import MiningCore from './components/MiningCore';
import UpgradeCard from './components/UpgradeCard';
import { getMarketInsight } from './services/geminiService';

// Simulated TON Connect integration (since real manifest is required)
const useTONWallet = () => {
  const [address, setAddress] = useState<string | null>(null);
  const connect = () => setAddress("EQ" + Math.random().toString(36).substring(2, 12).toUpperCase());
  const disconnect = () => setAddress(null);
  return { address, connect, disconnect };
};

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>({
    balance: 0,
    totalMined: 0,
    energy: MAX_ENERGY_DEFAULT,
    maxEnergy: MAX_ENERGY_DEFAULT,
    tapValue: 1,
    passiveRate: 0,
    lastUpdate: Date.now(),
    upgrades: INITIAL_UPGRADES
  });

  const [floatingTexts, setFloatingTexts] = useState<{ id: number; x: number; y: number; val: number }[]>([]);
  const [insight, setInsight] = useState<MarketInsight | null>(null);
  const [history, setHistory] = useState<{ value: number }[]>([]);
  const [activeTab, setActiveTab] = useState<'mine' | 'upgrades' | 'stats'>('mine');
  const [isLoadingInsight, setIsLoadingInsight] = useState(false);
  
  const { address, connect, disconnect } = useTONWallet();
  const gameRef = useRef(gameState);

  // Sync ref for interval usage
  useEffect(() => {
    gameRef.current = gameState;
  }, [gameState]);

  // Passive Income Interval
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      const delta = (now - gameRef.current.lastUpdate) / 1000;
      
      setGameState(prev => {
        const income = prev.passiveRate * delta;
        const newEnergy = Math.min(prev.maxEnergy, prev.energy + (ENERGY_REGEN_RATE * delta));
        
        return {
          ...prev,
          balance: prev.balance + income,
          totalMined: prev.totalMined + income,
          energy: newEnergy,
          lastUpdate: now
        };
      });

      // Simple history tracking for chart
      setHistory(prev => {
        const newHist = [...prev, { value: gameRef.current.balance }];
        return newHist.slice(-20);
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const handleTap = (x: number, y: number) => {
    if (gameState.energy < 1) return;

    const tapVal = gameState.tapValue;
    setGameState(prev => ({
      ...prev,
      balance: prev.balance + tapVal,
      totalMined: prev.totalMined + tapVal,
      energy: prev.energy - 1
    }));

    const id = Date.now();
    setFloatingTexts(prev => [...prev, { id, x, y, val: tapVal }]);
    setTimeout(() => {
      setFloatingTexts(prev => prev.filter(t => t.id !== id));
    }, 800);
  };

  const buyUpgrade = (id: string) => {
    setGameState(prev => {
      const upgradeIndex = prev.upgrades.findIndex(u => u.id === id);
      const upgrade = prev.upgrades[upgradeIndex];
      const price = Math.floor(upgrade.basePrice * Math.pow(upgrade.multiplier, upgrade.level));

      if (prev.balance < price) return prev;

      const newUpgrades = [...prev.upgrades];
      newUpgrades[upgradeIndex] = { ...upgrade, level: upgrade.level + 1 };

      const newTapValue = newUpgrades
        .filter(u => u.type === 'tap')
        .reduce((acc, curr) => acc + (curr.value * curr.level), 1);
      
      const newPassiveRate = newUpgrades
        .filter(u => u.type === 'passive')
        .reduce((acc, curr) => acc + (curr.value * curr.level), 0);

      return {
        ...prev,
        balance: prev.balance - price,
        upgrades: newUpgrades,
        tapValue: newTapValue,
        passiveRate: newPassiveRate
      };
    });
  };

  const fetchAIInsight = async () => {
    setIsLoadingInsight(true);
    const data = await getMarketInsight(gameState.balance, gameState.totalMined);
    setInsight(data);
    setIsLoadingInsight(false);
  };

  useEffect(() => {
    fetchAIInsight();
  }, []);

  return (
    <div className="h-screen w-full flex flex-col bg-slate-950 text-slate-100 overflow-hidden relative">
      
      {/* Header */}
      <header className="px-6 pt-6 pb-2 flex justify-between items-center z-20">
        <div className="flex flex-col">
          <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-500">
            GEMINI MINER
          </h1>
          <div className="flex items-center gap-1 text-[10px] text-slate-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            LIVE ON TON
          </div>
        </div>

        <button 
          onClick={address ? disconnect : connect}
          className={`
            px-4 py-2 rounded-full text-xs font-bold transition-all
            ${address ? 'bg-indigo-900/40 text-indigo-300 border border-indigo-500/30' : 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'}
          `}
        >
          {address ? `${address.slice(0, 4)}...${address.slice(-4)}` : 'Connect Wallet'}
        </button>
      </header>

      {/* Main Stats Display */}
      <div className="px-6 flex flex-col items-center mt-4 mb-2">
        <div className="text-5xl font-black text-white flex items-center gap-2 drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]">
          {Math.floor(gameState.balance).toLocaleString()} <span className="text-2xl text-indigo-400">💎</span>
        </div>
        <div className="text-slate-400 text-sm mt-1 font-medium">
          Profit per hour: <span className="text-emerald-400">+{(gameState.passiveRate * 3600).toLocaleString()}</span>
        </div>
      </div>

      {/* Dynamic Area */}
      <main className="flex-1 relative overflow-hidden flex flex-col">
        {activeTab === 'mine' && (
          <div className="flex-1 flex flex-col items-center justify-between p-4 pb-24">
            {/* AI Advisor Card */}
            <div className="w-full glass-panel rounded-3xl p-4 relative overflow-hidden group cursor-pointer" onClick={fetchAIInsight}>
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-indigo-500/20 flex items-center justify-center text-xl">
                  {isLoadingInsight ? '⏳' : '🤖'}
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider">AI Mining Insight</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${insight?.sentiment === 'Bullish' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-orange-500/20 text-orange-400'}`}>
                      {insight?.sentiment || 'Analyzing...'}
                    </span>
                  </div>
                  <p className="text-sm mt-1 text-slate-200 line-clamp-2 italic">
                    "{insight?.advice || 'Scanning the blockchain for optimal shard routes...'}"
                  </p>
                </div>
              </div>
            </div>

            {/* Tap Area */}
            <div className="flex-1 flex items-center justify-center w-full relative">
              <MiningCore onTap={handleTap} disabled={gameState.energy < 1} />
              
              {/* Floating Numbers */}
              {floatingTexts.map(t => (
                <div 
                  key={t.id}
                  className="absolute pointer-events-none text-2xl font-black text-indigo-400 animate-bounce select-none"
                  style={{ left: t.x, top: t.y - 100 }}
                >
                  +{t.val}
                </div>
              ))}
            </div>

            {/* Energy Bar */}
            <div className="w-full px-6 flex flex-col gap-2">
              <div className="flex justify-between text-xs font-bold text-slate-400">
                <span className="flex items-center gap-1">⚡ {Math.floor(gameState.energy)} / {gameState.maxEnergy}</span>
                <span>Refilling...</span>
              </div>
              <div className="h-3 w-full bg-slate-800 rounded-full overflow-hidden p-0.5">
                <div 
                  className="h-full bg-gradient-to-r from-yellow-400 to-amber-600 rounded-full transition-all duration-300 shadow-[0_0_10px_rgba(234,179,8,0.4)]"
                  style={{ width: `${(gameState.energy / gameState.maxEnergy) * 100}%` }}
                ></div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'upgrades' && (
          <div className="flex-1 p-6 pb-24 space-y-4 overflow-y-auto no-scrollbar">
            <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
              Equipment Upgrades <span className="text-sm font-normal text-slate-500">(Mine faster)</span>
            </h2>
            {gameState.upgrades.map(upgrade => (
              <UpgradeCard 
                key={upgrade.id}
                upgrade={upgrade}
                onBuy={buyUpgrade}
                canAfford={gameState.balance >= Math.floor(upgrade.basePrice * Math.pow(upgrade.multiplier, upgrade.level))}
              />
            ))}
          </div>
        )}

        {activeTab === 'stats' && (
          <div className="flex-1 p-6 pb-24 space-y-6 overflow-y-auto no-scrollbar">
             <div className="glass-panel rounded-3xl p-6">
                <h3 className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-4">Network Growth</h3>
                <div className="h-40 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={history}>
                      <Line 
                        type="monotone" 
                        dataKey="value" 
                        stroke="#6366f1" 
                        strokeWidth={3} 
                        dot={false}
                        animationDuration={300}
                      />
                      <YAxis hide domain={['auto', 'auto']} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
             </div>

             <div className="grid grid-cols-2 gap-4">
                <div className="glass-panel p-4 rounded-2xl">
                  <div className="text-slate-400 text-[10px] font-bold uppercase">Total Mined</div>
                  <div className="text-xl font-bold mt-1">{Math.floor(gameState.totalMined).toLocaleString()}</div>
                </div>
                <div className="glass-panel p-4 rounded-2xl">
                  <div className="text-slate-400 text-[10px] font-bold uppercase">Tap Value</div>
                  <div className="text-xl font-bold mt-1">{gameState.tapValue}</div>
                </div>
                <div className="glass-panel p-4 rounded-2xl">
                  <div className="text-slate-400 text-[10px] font-bold uppercase">Wallet Status</div>
                  <div className={`text-sm font-bold mt-1 ${address ? 'text-emerald-400' : 'text-slate-500'}`}>
                    {address ? 'Linked' : 'Not Linked'}
                  </div>
                </div>
                <div className="glass-panel p-4 rounded-2xl">
                  <div className="text-slate-400 text-[10px] font-bold uppercase">AI Trust</div>
                  <div className="text-xl font-bold mt-1">{insight?.confidence || 0}%</div>
                </div>
             </div>

             <div className="glass-panel p-6 rounded-3xl">
                <h3 className="text-lg font-bold mb-4">Achievements</h3>
                <div className="space-y-3">
                  {[
                    { name: 'Rookie Miner', desc: 'Mine 10,000 GEM', done: gameState.totalMined >= 10000 },
                    { name: 'Hardware Geek', desc: 'Buy 10 Upgrades', done: gameState.upgrades.reduce((a,c) => a+c.level, 0) >= 10 },
                    { name: 'Whale Territory', desc: 'Hold 1M GEM', done: gameState.balance >= 1000000 },
                  ].map((ach, idx) => (
                    <div key={idx} className="flex items-center gap-3 opacity-80">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] ${ach.done ? 'bg-emerald-500 text-white' : 'bg-slate-700 text-slate-500'}`}>
                        {ach.done ? '✓' : idx + 1}
                      </div>
                      <div>
                        <div className="text-sm font-bold leading-none">{ach.name}</div>
                        <div className="text-xs text-slate-500">{ach.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
             </div>
          </div>
        )}
      </main>

      {/* Navigation Footer */}
      <nav className="absolute bottom-0 left-0 right-0 glass-panel border-t border-slate-800/50 px-6 py-4 flex justify-around items-center z-30">
        <button 
          onClick={() => setActiveTab('mine')}
          className={`flex flex-col items-center gap-1 ${activeTab === 'mine' ? 'text-indigo-400 scale-110' : 'text-slate-500'} transition-all`}
        >
          <span className="text-2xl">⛏️</span>
          <span className="text-[10px] font-bold">MINE</span>
        </button>
        <button 
          onClick={() => setActiveTab('upgrades')}
          className={`flex flex-col items-center gap-1 ${activeTab === 'upgrades' ? 'text-indigo-400 scale-110' : 'text-slate-500'} transition-all`}
        >
          <span className="text-2xl">⚡</span>
          <span className="text-[10px] font-bold">UPGRADES</span>
        </button>
        <button 
          onClick={() => setActiveTab('stats')}
          className={`flex flex-col items-center gap-1 ${activeTab === 'stats' ? 'text-indigo-400 scale-110' : 'text-slate-500'} transition-all`}
        >
          <span className="text-2xl">📊</span>
          <span className="text-[10px] font-bold">STATS</span>
        </button>
      </nav>

      {/* Global Background Effects */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-1/4 -left-20 w-80 h-80 bg-blue-600/10 rounded-full blur-[100px]"></div>
        <div className="absolute bottom-1/4 -right-20 w-80 h-80 bg-purple-600/10 rounded-full blur-[100px]"></div>
      </div>
    </div>
  );
};

export default App;
