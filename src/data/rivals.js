export const RIVAL_PROFILES = {
  vance: {
    id: 'vance',
    name: 'Vance',
    title: 'THE VALLEY HAWK',
    quote: '"Show me if Shadow 07 still has teeth on the mountain climbs!"',
    bikeTint: 0x38bdf8,
    paintColor: 0x0284c7,
    accentHex: '#38bdf8',
    personality: 'Aggressive Jumper — launches early off ramps and pushes downhill.',
    speedFactor: 0.89,
    accelFactor: 0.94,
    jumpSkill: 0.92,
    aggression: 0.48
  },
  mara: {
    id: 'mara',
    name: 'Mara',
    title: 'DESERT VIPER',
    quote: '"Out in the red canyons, hesitation burns faster than fuel."',
    bikeTint: 0xf97316,
    paintColor: 0xd96b14,
    accentHex: '#f97316',
    personality: 'Top-Speed Sprinter — relentless pace on long flat stretches.',
    speedFactor: 0.95,
    accelFactor: 0.98,
    jumpSkill: 0.85,
    aggression: 0.62
  },
  kiro: {
    id: 'kiro',
    name: 'Kiro',
    title: 'APEX PHANTOM',
    quote: '"Neon rain separates legends from tourists. Try to keep up."',
    bikeTint: 0xa855f7,
    paintColor: 0x7e22ce,
    accentHex: '#c084fc',
    personality: 'Technical Nitro Specialist — times nitro bursts after every landing.',
    speedFactor: 0.99,
    accelFactor: 1.03,
    jumpSkill: 0.96,
    aggression: 0.72
  },
  rourke: {
    id: 'rourke',
    name: 'Rourke',
    title: 'GLACIER IRON',
    quote: '"Black ice broke half the field. Let’s see your suspension hold."',
    bikeTint: 0x60a5fa,
    paintColor: 0x1d4ed8,
    accentHex: '#93c5fd',
    personality: 'Endurance Veteran — impervious to steep alpine climbs.',
    speedFactor: 1.02,
    accelFactor: 1.04,
    jumpSkill: 0.95,
    aggression: 0.78
  },
  elena: {
    id: 'elena',
    name: 'Elena',
    title: 'HORIZON CHAMPION',
    quote: '"Your father set the benchmark ten years ago. Now ride beyond it!"',
    bikeTint: 0xfacc15,
    paintColor: 0xca8a04,
    accentHex: '#fde047',
    personality: 'Grand Championship Boss — masters jumps, nitro bursts, and overtakes.',
    speedFactor: 1.06,
    accelFactor: 1.08,
    jumpSkill: 1.0,
    aggression: 0.88
  }
};

export function getRivalProfile(rivalId) {
  return RIVAL_PROFILES[rivalId] || RIVAL_PROFILES.vance;
}
