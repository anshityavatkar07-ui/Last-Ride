import { getCustomizationConfig } from './customization.js';

export const UPGRADE_DEFS = [
  {
    key: 'engine',
    name: 'ENGINE',
    subtitle: 'Shadow 07 Twin-Cam Core',
    description: 'Increases top speed and uphill climbing torque.',
    maxLevel: 5,
    baseCost: 80,
    costStep: 75,
    unit: 'km/h',
    baseStat: 165,
    statPerLevel: 16
  },
  {
    key: 'tires',
    name: 'TIRES',
    subtitle: 'All-Terrain Dual Compound',
    description: 'Improves road grip, acceleration bite, and wet/ice traction.',
    maxLevel: 5,
    baseCost: 70,
    costStep: 65,
    unit: '% grip',
    baseStat: 100,
    statPerLevel: 12
  },
  {
    key: 'suspension',
    name: 'SUSPENSION',
    subtitle: 'Hydraulic Coil-Over Forks',
    description: 'Absorbs hard landings and widens safe landing angle tolerance.',
    maxLevel: 5,
    baseCost: 75,
    costStep: 70,
    unit: '% stab',
    baseStat: 100,
    statPerLevel: 14
  },
  {
    key: 'nitro',
    name: 'NITRO',
    subtitle: 'Cryo-Boost Injection',
    description: 'Expands nitro boost tank capacity and recharge efficiency.',
    maxLevel: 5,
    baseCost: 85,
    costStep: 75,
    unit: 'cap',
    baseStat: 100,
    statPerLevel: 20
  },
  {
    key: 'fuel',
    name: 'FUEL TANK',
    subtitle: 'Endurance Touring Tank',
    description: 'Increases maximum fuel reserve for long mountain & canyon runs.',
    maxLevel: 5,
    baseCost: 65,
    costStep: 60,
    unit: 'L',
    baseStat: 100,
    statPerLevel: 22
  },
  {
    key: 'brakes',
    name: 'BRAKES',
    subtitle: 'Ventilated Disc Calipers',
    description: 'Sharpens stopping power before hazards and broken bridges.',
    maxLevel: 5,
    baseCost: 60,
    costStep: 55,
    unit: '% stop',
    baseStat: 100,
    statPerLevel: 15
  }
];

export function getUpgradeCost(def, currentLevel) {
  if (currentLevel >= def.maxLevel) return null;
  return def.baseCost + currentLevel * def.costStep;
}

export function getComputedBikeStats(upgrades = {}, customization = {}) {
  const engineLv = upgrades.engine || 0;
  const tiresLv = upgrades.tires || 0;
  const suspLv = upgrades.suspension || 0;
  const nitroLv = upgrades.nitro || 0;
  const fuelLv = upgrades.fuel || 0;
  const brakesLv = upgrades.brakes || 0;

  const { model, wheels, exhaust } = getCustomizationConfig(customization);

  return {
    maxSpeedPx: 760 + engineLv * 68 + model.speedBonus + exhaust.speedBoost,
    accelRate: 430 + engineLv * 38 + tiresLv * 26 + model.accelBonus,
    gripFactor: 1 + tiresLv * 0.12 + model.gripBonus + wheels.gripBoost,
    suspensionStiffness: 1 + suspLv * 0.14,
    safeLandingDeg: 44 + suspLv * 4.5 + model.handlingBonus,
    crashImpactLimit: 680 + suspLv * 55,
    nitroCapacity: 100 + nitroLv * 22,
    nitroPower: 340 + nitroLv * 30,
    fuelCapacity: 100 + fuelLv * 22,
    brakeForce: 620 + brakesLv * 85
  };
}
