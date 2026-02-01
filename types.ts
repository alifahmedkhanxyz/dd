
export interface Upgrade {
  id: string;
  name: string;
  description: string;
  basePrice: number;
  multiplier: number;
  type: 'tap' | 'passive';
  value: number;
  level: number;
  icon: string;
}

export interface GameState {
  balance: number;
  totalMined: number;
  energy: number;
  maxEnergy: number;
  tapValue: number;
  passiveRate: number;
  lastUpdate: number;
  upgrades: Upgrade[];
}

export interface MarketInsight {
  sentiment: 'Bullish' | 'Bearish' | 'Neutral';
  advice: string;
  prediction: string;
  confidence: number;
}
