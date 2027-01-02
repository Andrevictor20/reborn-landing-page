// Perfis atmosféricos por capítulo da página (100% paleta quente obsidiana/âmbar/brasa, interpolados continuamente no scroll)
export const CHAPTER_PROFILES = [
  { selector: "#inicio", opacity: 0.72, emberWeight: 0.75, streakAllowed: 0.80, windX: 0, marginBias: 0, heatPulse: 0.20, emberGlow: 0.18, amberGlow: 0.08, coolGlow: 0.0, washAlpha: 0.05, glowX: 66, glowY: 28 },
  { selector: "#numeros", opacity: 0.30, emberWeight: 0.32, streakAllowed: 0.24, windX: 12, marginBias: 0.22, heatPulse: 0.12, emberGlow: 0.08, amberGlow: 0.05, coolGlow: 0.0, washAlpha: 0.06, glowX: 50, glowY: 42 },
  { selector: "#projetos", opacity: 0.20, emberWeight: 0.20, streakAllowed: 0.10, windX: 16, marginBias: 0.42, heatPulse: 0.10, emberGlow: 0.06, amberGlow: 0.05, coolGlow: 0.0, washAlpha: 0.08, glowX: 28, glowY: 46 },
  { selector: "#equipe", opacity: 0.14, emberWeight: 0.12, streakAllowed: 0.04, windX: 6, marginBias: 0.78, heatPulse: 0.08, emberGlow: 0.04, amberGlow: 0.05, coolGlow: 0.0, washAlpha: 0.08, glowX: 66, glowY: 36 },
  { selector: "#trajetoria", opacity: 0.24, emberWeight: 0.32, streakAllowed: 0.16, windX: 8, marginBias: 0.44, heatPulse: 0.26, emberGlow: 0.11, amberGlow: 0.06, coolGlow: 0.0, washAlpha: 0.08, glowX: 44, glowY: 44 },
  { selector: "#patrocinio", opacity: 0.14, emberWeight: 0.16, streakAllowed: 0.06, windX: -4, marginBias: 0.76, heatPulse: 0.10, emberGlow: 0.05, amberGlow: 0.06, coolGlow: 0.0, washAlpha: 0.06, glowX: 54, glowY: 32 },
  { selector: "#blog", opacity: 0.10, emberWeight: 0.10, streakAllowed: 0.02, windX: 4, marginBias: 0.86, heatPulse: 0.06, emberGlow: 0.04, amberGlow: 0.04, coolGlow: 0.0, washAlpha: 0.06, glowX: 38, glowY: 40 },
  { selector: "#contato", opacity: 0.28, emberWeight: 0.36, streakAllowed: 0.20, windX: 0, marginBias: 0.70, heatPulse: 0.28, emberGlow: 0.14, amberGlow: 0.07, coolGlow: 0.0, washAlpha: 0.10, glowX: 34, glowY: 52 },
  { selector: ".site-footer", opacity: 0.42, emberWeight: 0.54, streakAllowed: 0.34, windX: 0, marginBias: 0.50, heatPulse: 0.44, emberGlow: 0.18, amberGlow: 0.08, coolGlow: 0.0, washAlpha: 0.12, glowX: 50, glowY: 78 },
];

export const ATMO_KEYS = [
  "opacity",
  "emberWeight",
  "streakAllowed",
  "windX",
  "marginBias",
  "heatPulse",
  "emberGlow",
  "amberGlow",
  "coolGlow",
  "washAlpha",
  "glowX",
  "glowY",
];
