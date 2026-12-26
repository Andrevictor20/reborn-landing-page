// Cliente Sanity leve (zero dependências extras) para build-time SSG no Astro.
// Usa o dataset público configurado no projeto (z2dg2wz0 / production) com fallback seguro.

export interface SanityPostSummary {
  _id: string;
  title: string;
  slug: string;
  excerpt?: string;
  publishedAt?: string;
  updatedAt?: string;
  category?: string;
  readTimeMinutes?: number;
}

const DEFAULT_PROJECT_ID = "z2dg2wz0";
const DEFAULT_DATASET = "production";
const DEFAULT_API_VERSION = "2025-01-01";

export function getSanityConfig() {
  return {
    projectId: (process.env.SANITY_PROJECT_ID || DEFAULT_PROJECT_ID).trim(),
    dataset: (process.env.SANITY_DATASET || DEFAULT_DATASET).trim(),
    apiVersion: (process.env.SANITY_API_VERSION || DEFAULT_API_VERSION).trim(),
    token: (process.env.SANITY_READ_TOKEN || "").trim(),
  };
}

export async function fetchSanityPosts(): Promise<SanityPostSummary[]> {
  const { projectId, dataset, apiVersion, token } = getSanityConfig();
  if (!projectId) return [];

  const groq = `*[_type == "post" && defined(slug.current)] | order(publishedAt desc) {
    _id,
    title,
    "slug": slug.current,
    excerpt,
    publishedAt,
    "updatedAt": coalesce(_updatedAt, publishedAt),
    category,
    readTimeMinutes
  }`;

  const endpoint = `https://${encodeURIComponent(projectId)}.api.sanity.io/v${encodeURIComponent(apiVersion)}/data/query/${encodeURIComponent(dataset)}?query=${encodeURIComponent(groq)}`;
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const res = await fetch(endpoint, { headers, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return [];
    const data = (await res.json()) as { result?: SanityPostSummary[] };
    return Array.isArray(data.result) ? data.result : [];
  } catch {
    return [];
  }
}
