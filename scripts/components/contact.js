// Contato — Formulário acessível via /api/contact (Resend)
import { isEn } from "../core/env.js";
import { trackEvent } from "../core/analytics.js";

export function initContact() {
  const form = document.getElementById("contact-form");
  if (!form) return;

  const en = isEn();
  const t = en
    ? {
        cooldown: (s) => `Please wait ${s}s before sending another message.`,
        nameErr: "Enter your name so we can reply.",
        emailErr: "Enter a valid email address.",
        msgErr: "Write a message with at least 10 characters.",
        sendingBtn: "Sending...",
        sendBtn: "Send message",
        sendingStatus: "Sending your message to the team...",
        success: "Message sent. We will reply to your email shortly.",
        rateLimit: "Submission limit reached. Please wait a few minutes.",
        localPreview: "Email delivery runs on the live Vercel site. For local preview, reach us on Instagram @reborn.iemaslz.",
        genericErr: "Could not send right now. Please try again in a moment.",
        offlineErr: "Could not reach the email server. Try again or message us on Instagram @reborn.iemaslz.",
      }
    : {
        cooldown: (s) => `Aguarde ${s}s antes de enviar outra mensagem.`,
        nameErr: "Informe seu nome para continuarmos.",
        emailErr: "Informe um endereço de email válido.",
        msgErr: "Escreva uma mensagem com pelo menos 10 caracteres.",
        sendingBtn: "Enviando...",
        sendBtn: "Enviar mensagem",
        sendingStatus: "Enviando sua mensagem para a equipe...",
        success: "Mensagem enviada com sucesso. Responderemos em breve no seu email.",
        rateLimit: "Limite de envios atingido. Aguarde alguns minutos.",
        localPreview: "O envio de email funciona no ambiente publicado na Vercel. No preview local, use o Instagram @reborn.iemaslz.",
        genericErr: "Não foi possível enviar agora. Tente novamente em instantes.",
        offlineErr: "Sem conexão com o servidor de email. Tente novamente ou fale pelo Instagram @reborn.iemaslz.",
      };

  const COOLDOWN_KEY = "reborn_contact_last_sent";
  const COOLDOWN_MS = 30_000;
  const formLoadedAt = Date.now();

  const topicInput = form.querySelector('input[name="topic"]');
  const topicPills = [...form.querySelectorAll("[data-contact-topic]")];
  const statusEl = document.getElementById("contact-form-status");
  const submitBtn = form.querySelector('button[type="submit"]');
  const submitLabel = submitBtn?.querySelector("span");

  const setStatus = (msg, type = "info") => {
    if (!statusEl) return;
    statusEl.textContent = msg;
    statusEl.dataset.state = type;
  };

  const selectTopic = (value, { track = false } = {}) => {
    const targetPill = topicPills.find((p) => p.dataset.contactTopic === value) || topicPills[0];
    if (!targetPill) return;
    const resolved = targetPill.dataset.contactTopic || "patrocinio";
    if (topicInput) topicInput.value = resolved;
    topicPills.forEach((p) => {
      const active = p === targetPill;
      p.classList.toggle("is-active", active);
      p.setAttribute("aria-pressed", String(active));
    });
    if (track) trackEvent("contact_topic_select", { topic: resolved });
  };

  topicPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      selectTopic(pill.dataset.contactTopic || "patrocinio", { track: true });
    });
  });

  window.addEventListener("reborn:select-contact-topic", (e) => {
    if (e.detail?.topic) selectTopic(e.detail.topic, { track: true });
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    try {
      const lastSent = Number(localStorage.getItem(COOLDOWN_KEY) || 0);
      const remaining = Math.ceil((COOLDOWN_MS - (Date.now() - lastSent)) / 1000);
      if (remaining > 0) {
        setStatus(t.cooldown(remaining), "error");
        return;
      }
    } catch {}

    const formData = new FormData(form);
    const payload = {
      name: String(formData.get("name") || "").trim(),
      email: String(formData.get("email") || "").trim(),
      topic: String(formData.get("topic") || "patrocinio").trim(),
      message: String(formData.get("message") || "").trim(),
      website: String(formData.get("website") || "").trim(),
      loadedAt: formLoadedAt,
    };

    if (payload.name.length < 2) {
      setStatus(t.nameErr, "error");
      form.querySelector('input[name="name"]')?.focus();
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(payload.email)) {
      setStatus(t.emailErr, "error");
      form.querySelector('input[name="email"]')?.focus();
      return;
    }
    if (payload.message.length < 10) {
      setStatus(t.msgErr, "error");
      form.querySelector('textarea[name="message"]')?.focus();
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.classList.add("is-loading");
    }
    if (submitLabel) submitLabel.textContent = t.sendingBtn;
    setStatus(t.sendingStatus, "pending");

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.ok) {
        try {
          localStorage.setItem(COOLDOWN_KEY, String(Date.now()));
        } catch {}
        form.reset();
        topicPills.forEach((p, idx) => {
          const active = idx === 0;
          p.classList.toggle("is-active", active);
          p.setAttribute("aria-pressed", String(active));
        });
        if (topicInput) topicInput.value = "patrocinio";
        setStatus(t.success, "success");
        trackEvent("contact_submit", { topic: payload.topic, status: "success" });
      } else if (res.status === 429) {
        setStatus(data.error || t.rateLimit, "error");
        trackEvent("contact_submit", { topic: payload.topic, status: "rate_limited" });
      } else if (res.status === 404 || res.status === 405 || res.status === 501) {
        setStatus(t.localPreview, "error");
      } else {
        setStatus(data.error || t.genericErr, "error");
        trackEvent("contact_submit", { topic: payload.topic, status: "error" });
      }
    } catch {
      setStatus(t.offlineErr, "error");
      trackEvent("contact_submit", { topic: payload.topic, status: "network_error" });
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.classList.remove("is-loading");
      }
      if (submitLabel) submitLabel.textContent = t.sendBtn;
    }
  });
}
