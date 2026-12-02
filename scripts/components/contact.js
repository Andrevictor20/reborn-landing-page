// Contato — Formulário acessível via /api/contact (Resend)
export function initContact() {
  const form = document.getElementById("contact-form");
  if (!form) return;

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

  topicPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      const value = pill.dataset.contactTopic || "patrocinio";
      if (topicInput) topicInput.value = value;
      topicPills.forEach((p) => {
        const active = p === pill;
        p.classList.toggle("is-active", active);
        p.setAttribute("aria-pressed", String(active));
      });
    });
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    try {
      const lastSent = Number(localStorage.getItem(COOLDOWN_KEY) || 0);
      const remaining = Math.ceil((COOLDOWN_MS - (Date.now() - lastSent)) / 1000);
      if (remaining > 0) {
        setStatus(`Aguarde ${remaining}s antes de enviar outra mensagem.`, "error");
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
      setStatus("Informe seu nome para continuarmos.", "error");
      form.querySelector('input[name="name"]')?.focus();
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(payload.email)) {
      setStatus("Informe um endereço de email válido.", "error");
      form.querySelector('input[name="email"]')?.focus();
      return;
    }
    if (payload.message.length < 10) {
      setStatus("Escreva uma mensagem com pelo menos 10 caracteres.", "error");
      form.querySelector('textarea[name="message"]')?.focus();
      return;
    }

    if (submitBtn) submitBtn.disabled = true;
    if (submitLabel) submitLabel.textContent = "Enviando...";
    setStatus("Enviando sua mensagem para a equipe...", "pending");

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
        setStatus("Mensagem enviada com sucesso. Responderemos em breve no seu email.", "success");
      } else if (res.status === 429) {
        setStatus(data.error || "Limite de envios atingido. Aguarde alguns minutos.", "error");
      } else if (res.status === 404 || res.status === 405 || res.status === 501) {
        setStatus("O envio de email funciona no ambiente publicado na Vercel. No preview local, use o Instagram @reborn.iemaslz.", "error");
      } else {
        setStatus(data.error || "Não foi possível enviar agora. Tente novamente em instantes.", "error");
      }
    } catch {
      setStatus("Sem conexão com o servidor de email. Tente novamente ou fale pelo Instagram @reborn.iemaslz.", "error");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
      if (submitLabel) submitLabel.textContent = "Enviar mensagem";
    }
  });
}
