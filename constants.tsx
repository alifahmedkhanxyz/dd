
import React from 'react';
import { Upgrade } from './types';

export const INITIAL_UPGRADES: Upgrade[] = [
  {
    id: 'drill_1',
    name: 'Nano Drill',
    description: 'Increases tap power by +1',
    basePrice: 50,
    multiplier: 1.5,
    type: 'tap',
    value: 1,
    level: 0,
    icon: '⚡'
  },
  {
    id: 'gpu_1',
    name: 'Basic GPU',
    description: 'Mines +2 per second automatically',
    basePrice: 200,
    multiplier: 1.6,
    type: 'passive',
    value: 2,
    level: 0,
    icon: '💻'
  },
  {
    id: 'asics_1',
    name: 'ASIC Miner',
    description: 'Mines +10 per second automatically',
    basePrice: 1500,
    multiplier: 1.7,
    type: 'passive',
    value: 10,
    level: 0,
    icon: '🚀'
  },
  {
    id: 'server_farm',
    name: 'Gemini Cluster',
    description: 'Increases tap power by +25',
    basePrice: 5000,
    multiplier: 1.8,
    type: 'tap',
    value: 25,
    level: 0,
    icon: '🧠'
  }
];

export const MAX_ENERGY_DEFAULT = 1000;
export const ENERGY_REGEN_RATE = 2; // per second
