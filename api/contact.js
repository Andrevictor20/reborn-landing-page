// Vercel Serverless Function — Envio de contato via Resend com defesa em profundidade
const crypto = require("node:crypto");

const TOPICS = {
  patrocinio: "Patrocínio & Hardware",
  parceria: "Parceria técnica & Viagem",
  equipe: "Entrar na equipe (IEMA)",
  imprensa: "Imprensa & Eventos",
  outro: "Outro assunto",
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_BODY_BYTES = 16_000;
const RESEND_TIMEOUT_MS = 8_000;

// Rate limit em memória (por instância quente da Vercel; complementar com Vercel Firewall WAF na borda)
const IP_WINDOW_MS = 15 * 60 * 1000;   // 15 minutos
const IP_MAX_REQ = 3;                  // máx. 3 envios por IP a cada 15 min
const GLOBAL_WINDOW_MS = 60 * 60 * 1000; // 1 hora
const GLOBAL_MAX_REQ = 20;             // teto defensivo por instância/hora
const DEDUP_WINDOW_MS = 10 * 60 * 1000;  // 10 minutos para mensagem idêntica
const MIN_FORM_FILL_MS = 2_500;        // tempo mínimo humano para preencher o formulário

const ipHits = new Map();
const recentHashes = new Map();
let globalHits = [];

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function stripHeaderBreaks(str) {
  return String(str).replace(/[\r\n]+/g, " ").trim();
}

function getClientIp(req) {
  // Preferir cabeçalho definido pela borda da Vercel (não forjável pelo cliente)
  const vercelIp = req.headers["x-vercel-forwarded-for"];
  if (typeof vercelIp === "string" && vercelIp.trim()) {
    return vercelIp.split(",")[0].trim();
  }
  const realIp = req.headers["x-real-ip"];
  if (typeof realIp === "string" && realIp.trim()) {
    return realIp.trim();
  }
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.trim()) {
    return fwd.split(",")[0].trim();
  }
  return req.socket?.remoteAddress || "unknown";
}

function isAllowedOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true; // Chamadas same-origin sem Origin ou curl local
  try {
    const u = new URL(origin);
    if (u.hostname === "reborniema.vercel.app") return u.protocol === "https:";
    if (u.hostname.endsWith(".vercel.app")) return u.protocol === "https:";
    if (u.hostname === "localhost" || u.hostname === "127.0.0.1") return true;
    return false;
  } catch {
    return false;
  }
}

function checkRateLimit(ip, now) {
  // Limpeza periódica para evitar crescimento ilimitado do Map
  if (ipHits.size > 500) {
    for (const [key, times] of ipHits.entries()) {
      const fresh = times.filter((t) => now - t < IP_WINDOW_MS);
      if (fresh.length) ipHits.set(key, fresh);
      else ipHits.delete(key);
    }
  }

  const prev = (ipHits.get(ip) || []).filter((t) => now - t < IP_WINDOW_MS);
  if (prev.length >= IP_MAX_REQ) {
    const oldest = prev[0];
    const retryAfterSec = Math.max(1, Math.ceil((IP_WINDOW_MS - (now - oldest)) / 1000));
    return { allowed: false, retryAfterSec };
  }

  globalHits = globalHits.filter((t) => now - t < GLOBAL_WINDOW_MS);
  if (globalHits.length >= GLOBAL_MAX_REQ) {
    return { allowed: false, retryAfterSec: 600 };
  }

  return { allowed: true, prev };
}

function recordHit(ip, prev, now) {
  prev.push(now);
  ipHits.set(ip, prev);
  globalHits.push(now);
}

function isDuplicateSubmission(email, message, now) {
  for (const [h, ts] of recentHashes.entries()) {
    if (now - ts >= DEDUP_WINDOW_MS) recentHashes.delete(h);
  }
  const hash = crypto
    .createHash("sha256")
    .update(`${email.toLowerCase()}\n${message}`)
    .digest("hex");
  if (recentHashes.has(hash)) return true;
  recentHashes.set(hash, now);
  return false;
}

function readBody(req) {
  if (req.body && typeof req.body === "object") return Promise.resolve(req.body);
  return new Promise((resolve, reject) => {
    let raw = "";
    let size = 0;
    req.on("data", (chunk) => {
      size += Buffer.byteLength(chunk);
      if (size > MAX_BODY_BYTES) {
        reject(new Error("PAYLOAD_TOO_LARGE"));
        req.destroy();
        return;
      }
      raw += chunk;
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error("INVALID_JSON"));
      }
    });
    req.on("error", reject);
  });
}

module.exports = async function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "Método não permitido." });
  }

  if (!isAllowedOrigin(req)) {
    return res.status(403).json({ ok: false, error: "Origem não autorizada." });
  }

  const contentType = String(req.headers["content-type"] || "").toLowerCase();
  if (!contentType.includes("application/json")) {
    return res.status(415).json({ ok: false, error: "Formato de requisição inválido." });
  }

  const now = Date.now();
  const clientIp = getClientIp(req);
  const limit = checkRateLimit(clientIp, now);
  if (!limit.allowed) {
    res.setHeader("Retry-After", String(limit.retryAfterSec));
    return res.status(429).json({
      ok: false,
      error: "Muitas tentativas em pouco tempo. Aguarde alguns minutos ou fale pelo Instagram @reborn.iemaslz.",
    });
  }

  let body;
  try {
    body = await readBody(req);
  } catch (err) {
    if (err && err.message === "PAYLOAD_TOO_LARGE") {
      return res.status(413).json({ ok: false, error: "Mensagem excede o tamanho máximo permitido." });
    }
    return res.status(400).json({ ok: false, error: "Requisição inválida." });
  }

  // Honeypot anti-spam: bots que preencherem o campo oculto recebem 200 silencioso
  if (typeof body.website === "string" && body.website.trim().length > 0) {
    return res.status(200).json({ ok: true });
  }

  // Anti-bot temporal: envios sub-humanos (< 2.5s após abrir a página) são descartados silenciosamente
  if (typeof body.loadedAt === "number" && Number.isFinite(body.loadedAt)) {
    const elapsed = now - body.loadedAt;
    if (elapsed >= 0 && elapsed < MIN_FORM_FILL_MS) {
      return res.status(200).json({ ok: true });
    }
  }

  const name = stripHeaderBreaks(typeof body.name === "string" ? body.name : "");
  const email = stripHeaderBreaks(typeof body.email === "string" ? body.email : "");
  const topicKey = typeof body.topic === "string" && TOPICS[body.topic] ? body.topic : "patrocinio";
  const message = typeof body.message === "string" ? body.message.trim() : "";

  if (name.length < 2 || name.length > 120) {
    return res.status(400).json({ ok: false, error: "Informe seu nome (mínimo 2 caracteres)." });
  }
  if (!EMAIL_RE.test(email) || email.length > 180) {
    return res.status(400).json({ ok: false, error: "Informe um endereço de email válido." });
  }
  if (message.length < 10 || message.length > 2500) {
    return res.status(400).json({ ok: false, error: "Escreva uma mensagem com pelo menos 10 caracteres." });
  }

  if (isDuplicateSubmission(email, message, now)) {
    return res.status(429).json({
      ok: false,
      error: "Essa mensagem já foi enviada há poucos minutos. Aguarde nossa resposta no seu email.",
    });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const toEmail = process.env.CONTACT_TO_EMAIL;
  const fromEmail = process.env.CONTACT_FROM_EMAIL || "Equipe Reborn <onboarding@resend.dev>";

  if (!apiKey || !toEmail) {
    return res.status(503).json({
      ok: false,
      error: "Serviço de email ainda não configurado no servidor. Use o Instagram @reborn.iemaslz.",
    });
  }

  // Registra o hit antes da chamada externa para evitar race condition em rajada
  recordHit(clientIp, limit.prev, now);

  const topicLabel = TOPICS[topicKey];
  const refId = crypto.randomUUID();
  const shortId = refId.slice(0, 6).toUpperCase();
  const subject = `[Reborn · ${topicLabel}] ${name} (#${shortId})`;
  const receivedAt = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "America/Fortaleza",
  }).format(new Date(now));
  const replySubject = encodeURIComponent(`Re: ${topicLabel} — Equipe Reborn`);

  const text = [
    `Nova mensagem recebida pelo site da Equipe Reborn`,
    ``,
    `Categoria: ${topicLabel}`,
    `Nome: ${name}`,
    `Email: ${email}`,
    `Recebido em: ${receivedAt} (São Luís, MA)`,
    `Origem: https://reborniema.vercel.app/#contato`,
    ``,
    `Mensagem:`,
    message,
    ``,
    `---`,
    `Responda diretamente a este email para falar com ${name}.`,
  ].join("\n");

  const html = `
    <div style="margin: 0; padding: 24px 12px; background: #141210; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
      <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width: 680px; margin: 0 auto; background: #0b0a09; color: #f5f1ea; border: 1px solid #2a2520; border-radius: 10px; overflow: hidden;">
        <tr>
          <td style="height: 3px; background: linear-gradient(90deg, #e8a449 0%, #f25c30 100%); font-size: 0; line-height: 0;">&nbsp;</td>
        </tr>
        <tr>
          <td style="padding: 28px 32px 24px; border-bottom: 1px solid #221e1a;">
            <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
              <tr>
                <td style="vertical-align: middle;">
                  <table role="presentation" cellpadding="0" cellspacing="0">
                    <tr>
                      <td style="padding-right: 12px; vertical-align: middle;">
                        <img src="https://reborniema.vercel.app/assets/icons/icon-192.png" alt="Reborn" width="40" height="40" style="display: block; border-radius: 6px; border: 1px solid #2a2520;">
                      </td>
                      <td style="vertical-align: middle;">
                        <div style="font-size: 16px; font-weight: 700; letter-spacing: 0.02em; color: #f5f1ea; line-height: 1.15;">REBORN</div>
                        <div style="font-size: 12px; color: #b0a699; line-height: 1.3;">MOVIEMA · IEMA São Luís Centro</div>
                      </td>
                    </tr>
                  </table>
                </td>
                <td align="right" style="vertical-align: middle;">
                  <span style="display: inline-block; padding: 6px 12px; border-radius: 4px; background: #1b1815; border: 1px solid #3a2d22; color: #e8a449; font-size: 12px; font-weight: 600;">${escapeHtml(topicLabel)}</span>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding: 28px 32px 0;">
            <div style="font-size: 13px; color: #b0a699; margin-bottom: 6px;">Novo contato recebido pelo site</div>
            <h1 style="margin: 0; font-size: 24px; line-height: 1.25; font-weight: 700; color: #f5f1ea;">Mensagem de ${escapeHtml(name)}</h1>
          </td>
        </tr>
        <tr>
          <td style="padding: 24px 32px 0;">
            <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-top: 1px solid #221e1a; border-bottom: 1px solid #221e1a; font-size: 14px;">
              <tr>
                <td style="padding: 12px 0; color: #b0a699; width: 130px; border-bottom: 1px solid #1b1815;">Remetente</td>
                <td style="padding: 12px 0; color: #f5f1ea; font-weight: 600; border-bottom: 1px solid #1b1815;">${escapeHtml(name)}</td>
              </tr>
              <tr>
                <td style="padding: 12px 0; color: #b0a699; border-bottom: 1px solid #1b1815;">Email</td>
                <td style="padding: 12px 0; border-bottom: 1px solid #1b1815;"><a href="mailto:${escapeHtml(email)}" style="color: #f25c30; text-decoration: none; font-weight: 600;">${escapeHtml(email)}</a></td>
              </tr>
              <tr>
                <td style="padding: 12px 0; color: #b0a699; border-bottom: 1px solid #1b1815;">Categoria</td>
                <td style="padding: 12px 0; color: #f5f1ea; border-bottom: 1px solid #1b1815;">${escapeHtml(topicLabel)}</td>
              </tr>
              <tr>
                <td style="padding: 12px 0; color: #b0a699; border-bottom: 1px solid #1b1815;">Recebido em</td>
                <td style="padding: 12px 0; color: #f5f1ea; border-bottom: 1px solid #1b1815;">${escapeHtml(receivedAt)} (São Luís, MA)</td>
              </tr>
              <tr>
                <td style="padding: 12px 0; color: #b0a699;">Origem</td>
                <td style="padding: 12px 0; color: #b0a699;">reborniema.vercel.app/#contato</td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding: 24px 32px 0;">
            <div style="font-size: 12px; font-weight: 600; color: #e8a449; margin-bottom: 10px;">Mensagem</div>
            <div style="padding: 22px 24px; background: #141210; border: 1px solid #2a2520; border-radius: 6px; font-size: 16px; line-height: 1.7; color: #f5f1ea; white-space: pre-wrap;">${escapeHtml(message)}</div>
          </td>
        </tr>
        <tr>
          <td style="padding: 26px 32px 28px;">
            <a href="mailto:${escapeHtml(email)}?subject=${replySubject}" style="display: inline-block; padding: 13px 22px; background: #f5f1ea; color: #0b0a09; text-decoration: none; font-size: 14px; font-weight: 700; border-radius: 6px;">Responder para ${escapeHtml(name)}</a>
          </td>
        </tr>
        <tr>
          <td style="padding: 18px 32px; background: #100e0c; border-top: 1px solid #221e1a; font-size: 12px; color: #8c8276; line-height: 1.5;">
            Você também pode usar o botão <strong style="color: #b0a699;">Responder</strong> do seu cliente de email — o campo <em>Reply-To</em> já aponta para ${escapeHtml(email)}.<br>
            <a href="https://reborniema.vercel.app" style="color: #e8a449; text-decoration: none;">reborniema.vercel.app</a> · IEMA Pleno São Luís Centro
          </td>
        </tr>
      </table>
    </div>
  `;

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(RESEND_TIMEOUT_MS),
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        reply_to: email,
        subject,
        text,
        html,
        headers: {
          "X-Entity-Ref-ID": refId,
        },
        tags: [{ name: "topic", value: topicKey }],
      }),
    });

    if (!response.ok) {
      // Log estruturado sem PII
      console.error("[api/contact] Resend upstream error:", response.status);
      return res.status(502).json({
        ok: false,
        error: "Não foi possível enviar agora. Tente novamente ou fale pelo Instagram @reborn.iemaslz.",
      });
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error("[api/contact] Upstream timeout/network error:", err?.name || "unknown");
    return res.status(502).json({
      ok: false,
      error: "Erro de conexão ao enviar. Tente novamente ou use o Instagram @reborn.iemaslz.",
    });
  }
};
