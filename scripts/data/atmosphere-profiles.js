// Perfis atmosféricos por capítulo da página (interpolados continuamente no scroll)
export const CHAPTER_PROFILES = [
  { selector: "#inicio", opacity: 1.0, emberWeight: 1.0, streakAllowed: 1.0, windX: 0, marginBias: 0, heatPulse: 0.22, emberGlow: 0.36, amberGlow: 0.22, coolGlow: 0.02, washAlpha: 0.06, glowX: 64, glowY: 28 },
  { selector: "#numeros", opacity: 0.42, emberWeight: 0.44, streakAllowed: 0.3, windX: 14, marginBias: 0.22, heatPulse: 0.14, emberGlow: 0.26, amberGlow: 0.18, coolGlow: 0.05, washAlpha: 0.1, glowX: 50, glowY: 36 },
  { selector: "#projetos", opacity: 0.3, emberWeight: 0.28, streakAllowed: 0.16, windX: 18, marginBias: 0.38, heatPulse: 0.14, emberGlow: 0.15, amberGlow: 0.12, coolGlow: 0.22, washAlpha: 0.14, glowX: 30, glowY: 44 },
  { selector: "#equipe", opacity: 0.2, emberWeight: 0.16, streakAllowed: 0.06, windX: 5, marginBias: 0.78, heatPulse: 0.1, emberGlow: 0.16, amberGlow: 0.22, coolGlow: 0.08, washAlpha: 0.12, glowX: 62, glowY: 34 },
  { selector: "#trajetoria", opacity: 0.42, emberWeight: 0.52, streakAllowed: 0.28, windX: 8, marginBias: 0.44, heatPulse: 0.44, emberGlow: 0.28, amberGlow: 0.24, coolGlow: 0.06, washAlpha: 0.1, glowX: 46, glowY: 42 },
  { selector: "#patrocinio", opacity: 0.22, emberWeight: 0.22, streakAllowed: 0.08, windX: -4, marginBias: 0.76, heatPulse: 0.16, emberGlow: 0.18, amberGlow: 0.22, coolGlow: 0.04, washAlpha: 0.08, glowX: 54, glowY: 30 },
  { selector: "#blog", opacity: 0.16, emberWeight: 0.14, streakAllowed: 0.02, windX: 4, marginBias: 0.84, heatPulse: 0.08, emberGlow: 0.12, amberGlow: 0.12, coolGlow: 0.14, washAlpha: 0.1, glowX: 38, glowY: 38 },
  { selector: "#contato", opacity: 0.4, emberWeight: 0.5, streakAllowed: 0.28, windX: 0, marginBias: 0.7, heatPulse: 0.4, emberGlow: 0.3, amberGlow: 0.22, coolGlow: 0.03, washAlpha: 0.12, glowX: 36, glowY: 50 },
  { selector: ".site-footer", opacity: 0.62, emberWeight: 0.78, streakAllowed: 0.5, windX: 0, marginBias: 0.5, heatPulse: 0.72, emberGlow: 0.4, amberGlow: 0.28, coolGlow: 0.0, washAlpha: 0.16, glowX: 50, glowY: 76 },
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
