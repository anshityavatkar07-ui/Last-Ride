export const BIKE_MODELS = [
  {
    id: 'shadow_07',
    name: 'SHADOW 07',
    subtitle: 'Father’s Vintage Twin-Cam',
    description: 'Balanced classic café racer with responsive handling and steady torque.',
    cost: 0,
    unlockText: 'Starter Bike',
    unlockChapter: 1,
    tint: 0xffffff,
    scaleMod: 1.0,
    speedBonus: 0,
    accelBonus: 0,
    gripBonus: 0,
    handlingBonus: 0
  },
  {
    id: 'canyon_scrambler',
    name: 'CANYON SCRAMBLER X',
    subtitle: 'All-Terrain Trail Striker',
    description: 'Reinforced desert suspension, knobby stance, and superior off-road grip.',
    cost: 280,
    unlockText: 'Clear Chapter 1 or 280 Coins',
    unlockChapter: 2,
    tint: 0xf4d2b8,
    scaleMod: 1.03,
    speedBonus: 28,
    accelBonus: 25,
    gripBonus: 0.12,
    handlingBonus: 4
  },
  {
    id: 'apex_neon',
    name: 'APEX HORIZON GT',
    subtitle: 'High-Output Street Legend',
    description: 'Aerodynamic racing trim built for top velocity, flips, and long nitro burns.',
    cost: 620,
    unlockText: 'Clear Chapter 2 or 620 Coins',
    unlockChapter: 3,
    tint: 0xdbeafe,
    scaleMod: 1.02,
    speedBonus: 62,
    accelBonus: 45,
    gripBonus: 0.15,
    handlingBonus: 7
  }
];

export const PAINT_OPTIONS = [
  { id: 'obsidian', name: 'Obsidian Matte', color: 0x262930, trim: 0xf58220, cost: 0, unlockText: 'Default' },
  { id: 'sunset_orange', name: 'Horizon Orange', color: 0xd96b14, trim: 0xfde047, cost: 90, unlockText: '90 Coins' },
  { id: 'crimson_viper', name: 'Crimson Flame', color: 0x991b1b, trim: 0xfca5a5, cost: 130, unlockText: '130 Coins' },
  { id: 'cobalt_neon', name: 'Neon Cobalt', color: 0x0284c7, trim: 0x38bdf8, cost: 180, unlockText: '180 Coins' },
  { id: 'glacier_silver', name: 'Glacier Frost', color: 0xcbd5e1, trim: 0x60a5fa, cost: 220, unlockText: '220 Coins' },
  { id: 'championship_gold', name: 'Legend Gold', color: 0xca8a04, trim: 0xfef08a, cost: 340, unlockText: 'Reach Ch.3 or 340 Coins' }
];

export const WHEEL_OPTIONS = [
  { id: 'classic_spoke', name: 'Classic Spoke', rimColor: 0x94a3b8, spokeColor: 0x475569, tireWidth: 5, cost: 0, gripBoost: 0 },
  { id: 'gold_alloy', name: 'Gold 5-Star Alloy', rimColor: 0xfacc15, spokeColor: 0xca8a04, tireWidth: 6, cost: 110, gripBoost: 0.05 },
  { id: 'carbon_sport', name: 'Carbon Tri-Spoke', rimColor: 0x38bdf8, spokeColor: 0x1e293b, tireWidth: 6, cost: 190, gripBoost: 0.08 },
  { id: 'rally_knobby', name: 'Rally Mud-Tread', rimColor: 0xf97316, spokeColor: 0x334155, tireWidth: 8, cost: 250, gripBoost: 0.12 }
];

export const EXHAUST_OPTIONS = [
  { id: 'vintage_pipe', name: 'Vintage Twin Pipe', bodyColor: 0x94a3b8, tipColor: 0x475569, flameTint: 0xffaa44, length: 42, cost: 0, speedBoost: 0 },
  { id: 'chrome_mega', name: 'Chrome Megaphone', bodyColor: 0xe2e8f0, tipColor: 0xf58220, flameTint: 0xf97316, length: 48, cost: 120, speedBoost: 18 },
  { id: 'titanium_carbon', name: 'Titanium Carbon', bodyColor: 0x334155, tipColor: 0x38bdf8, flameTint: 0x38bdf8, length: 50, cost: 210, speedBoost: 34 },
  { id: 'dual_cryo', name: 'Dual Cryo-Jet', bodyColor: 0x0f172a, tipColor: 0xa855f7, flameTint: 0x67e8f9, length: 54, cost: 310, speedBoost: 48 }
];

export const HEADLIGHT_OPTIONS = [
  { id: 'warm_halogen', name: 'Warm Halogen', beamColor: 0xffe4a0, beamAlpha: 0.28, beamScaleX: 1.85, cost: 0 },
  { id: 'amber_rally', name: 'Amber Fog Rally', beamColor: 0xf59e0b, beamAlpha: 0.38, beamScaleX: 2.15, cost: 85 },
  { id: 'xenon_cyan', name: 'Xenon Ice Beam', beamColor: 0x7dd3fc, beamAlpha: 0.44, beamScaleX: 2.45, cost: 155 },
  { id: 'halo_gold', name: 'Horizon Halo LED', beamColor: 0xfef08a, beamAlpha: 0.52, beamScaleX: 2.8, cost: 240 }
];

export function getCustomizationConfig(custom = {}) {
  const model = BIKE_MODELS.find((m) => m.id === custom.model) || BIKE_MODELS[0];
  const paint = PAINT_OPTIONS.find((p) => p.id === custom.paint) || PAINT_OPTIONS[0];
  const wheels = WHEEL_OPTIONS.find((w) => w.id === custom.wheels) || WHEEL_OPTIONS[0];
  const exhaust = EXHAUST_OPTIONS.find((e) => e.id === custom.exhaust) || EXHAUST_OPTIONS[0];
  const headlight = HEADLIGHT_OPTIONS.find((h) => h.id === custom.headlight) || HEADLIGHT_OPTIONS[0];
  return { model, paint, wheels, exhaust, headlight };
}
