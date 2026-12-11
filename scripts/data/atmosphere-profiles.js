// Perfis atmosféricos por capítulo da página (100% paleta quente obsidiana/âmbar/brasa, interpolados continuamente no scroll)
export const CHAPTER_PROFILES = [
  { selector: "#inicio", opacity: 1.0, emberWeight: 1.0, streakAllowed: 1.0, windX: 0, marginBias: 0, heatPulse: 0.30, emberGlow: 0.44, amberGlow: 0.26, coolGlow: 0.0, washAlpha: 0.08, glowX: 66, glowY: 28 },
  { selector: "#numeros", opacity: 0.46, emberWeight: 0.48, streakAllowed: 0.34, windX: 12, marginBias: 0.22, heatPulse: 0.18, emberGlow: 0.28, amberGlow: 0.24, coolGlow: 0.0, washAlpha: 0.10, glowX: 50, glowY: 42 },
  { selector: "#projetos", opacity: 0.26, emberWeight: 0.26, streakAllowed: 0.14, windX: 16, marginBias: 0.42, heatPulse: 0.16, emberGlow: 0.18, amberGlow: 0.28, coolGlow: 0.0, washAlpha: 0.14, glowX: 28, glowY: 46 },
  { selector: "#equipe", opacity: 0.18, emberWeight: 0.16, streakAllowed: 0.06, windX: 6, marginBias: 0.78, heatPulse: 0.14, emberGlow: 0.14, amberGlow: 0.34, coolGlow: 0.0, washAlpha: 0.14, glowX: 66, glowY: 36 },
  { selector: "#trajetoria", opacity: 0.38, emberWeight: 0.52, streakAllowed: 0.26, windX: 8, marginBias: 0.44, heatPulse: 0.52, emberGlow: 0.44, amberGlow: 0.32, coolGlow: 0.0, washAlpha: 0.14, glowX: 44, glowY: 44 },
  { selector: "#patrocinio", opacity: 0.22, emberWeight: 0.24, streakAllowed: 0.10, windX: -4, marginBias: 0.76, heatPulse: 0.20, emberGlow: 0.22, amberGlow: 0.40, coolGlow: 0.0, washAlpha: 0.12, glowX: 54, glowY: 32 },
  { selector: "#blog", opacity: 0.14, emberWeight: 0.12, streakAllowed: 0.02, windX: 4, marginBias: 0.86, heatPulse: 0.08, emberGlow: 0.12, amberGlow: 0.18, coolGlow: 0.0, washAlpha: 0.10, glowX: 38, glowY: 40 },
  { selector: "#contato", opacity: 0.40, emberWeight: 0.54, streakAllowed: 0.28, windX: 0, marginBias: 0.70, heatPulse: 0.48, emberGlow: 0.46, amberGlow: 0.30, coolGlow: 0.0, washAlpha: 0.16, glowX: 34, glowY: 52 },
  { selector: ".site-footer", opacity: 0.60, emberWeight: 0.78, streakAllowed: 0.50, windX: 0, marginBias: 0.50, heatPulse: 0.74, emberGlow: 0.52, amberGlow: 0.34, coolGlow: 0.0, washAlpha: 0.20, glowX: 50, glowY: 78 },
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
