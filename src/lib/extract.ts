import fs from "node:fs";
import path from "node:path";

export interface ExtractedPage {
  lang: "pt-BR" | "en";
  htmlClass: string;
  bodyClass: string;
  headHtml: string;
  bodyHtml: string;
}

export function extractHtmlFile(relativePath: string): ExtractedPage {
  const fullPath = path.resolve(process.cwd(), relativePath);
  const raw = fs.readFileSync(fullPath, "utf8");

  const htmlOpen = raw.match(/<html\b([^>]*)>/i)?.[1] ?? "";
  const langRaw = htmlOpen.match(/\blang="([^"]+)"/i)?.[1] ?? "pt-BR";
  const lang: "pt-BR" | "en" = langRaw.toLowerCase().startsWith("en") ? "en" : "pt-BR";
  const htmlClass = htmlOpen.match(/\bclass="([^"]+)"/i)?.[1] ?? "no-js";

  const headHtml = raw.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1]?.trim() ?? "";

  const bodyMatch = raw.match(/<body\b([^>]*)>([\s\S]*?)<\/body>/i);
  const bodyAttrs = bodyMatch?.[1] ?? "";
  const bodyClass = bodyAttrs.match(/\bclass="([^"]+)"/i)?.[1] ?? "";
  const bodyHtml = bodyMatch?.[2]?.trim() ?? "";

  return { lang, htmlClass, bodyClass, headHtml, bodyHtml };
}
