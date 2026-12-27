// Amostragem da atmosfera contínua por capítulos (interpolação smoothstep entre centros)
import { ATMO_KEYS } from "../data/atmosphere-profiles.js";

function smoothstep01(t) {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

export function sampleAtmosphere(out, list, focusY) {
  if (!list.length) return;
  if (focusY <= list[0].centerY) {
    for (const k of ATMO_KEYS) out[k] = list[0][k];
    return;
  }
  const last = list[list.length - 1];
  if (focusY >= last.centerY) {
    for (const k of ATMO_KEYS) out[k] = last[k];
    return;
  }
  for (let i = 0; i < list.length - 1; i++) {
    const a = list[i];
    const b = list[i + 1];
    if (focusY >= a.centerY && focusY <= b.centerY) {
      const span = Math.max(1, b.centerY - a.centerY);
      const t = smoothstep01((focusY - a.centerY) / span);
      for (const k of ATMO_KEYS) {
        out[k] = a[k] + (b[k] - a[k]) * t;
      }
      return;
    }
  }
}
