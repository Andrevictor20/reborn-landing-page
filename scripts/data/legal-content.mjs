// Conteúdo estruturado de Política de Privacidade e Termos de Uso (PT-BR e EN)

export const LEGAL_UPDATED_ISO = "2026-12-03";

export const LEGAL_CONTENT = {
  privacy: {
    pt: {
      path: "/privacidade",
      altPath: "/en/privacy",
      title: "Política de Privacidade | Reborn · Robótica MOVIEMA",
      description:
        "Como a equipe Reborn (MOVIEMA / IEMA São Luís Centro) coleta, usa e protege dados no site, formulário de contato, cookies e analytics conforme a LGPD.",
      eyebrow: "Transparência & LGPD",
      h1: 'Política de <span class="text-ember">Privacidade</span>',
      lead: "Esta página explica de forma direta quais dados pessoais e técnicos são tratados quando você navega no site da Reborn, lê nosso blog ou envia uma mensagem pelo formulário de contato.",
      updatedLabel: "Última atualização: 03 de dezembro de 2026",
      badgeLabel: "Conformidade LGPD (Lei nº 13.709/2018)",
      otherDocLabel: "Ler Termos de Uso",
      otherDocHref: "/termos",
      contactCtaLabel: "Ir para o formulário de contato",
      contactCtaHref: "/#contato",
      cookieBtnLabel: "Gerenciar preferências de cookies",
      calloutTitle: "Identificação institucional",
      calloutBody:
        "A Reborn é uma equipe estudantil de robótica competitiva sem fins lucrativos comerciais, vinculada ao IEMA (Instituto Estadual de Educação, Ciência e Tecnologia do Maranhão) — Unidade Plena São Luís Centro, por meio do projeto de extensão MOVIEMA, em São Luís (MA), Brasil.",
      sections: [
        {
          id: "controlador",
          heading: "1. Quem é responsável pelo site e canais de contato",
          paragraphs: [
            "O site reborniema.vercel.app é mantido pela equipe de robótica Reborn (IEMA São Luís Centro / MOVIEMA) com finalidade institucional, educacional e de divulgação científica e tecnológica.",
            "Para dúvidas sobre privacidade, solicitações de acesso, correção ou exclusão de dados previstos na Lei Geral de Proteção de Dados (LGPD — Lei nº 13.709/2018), fale conosco pelos canais oficiais:",
          ],
          list: [
            'E-mail de contato e atendimento LGPD: <a href="mailto:reborn.moviema@gmail.com">reborn.moviema@gmail.com</a>',
            'Formulário oficial do site: <a href="/#contato">reborniema.vercel.app/#contato</a>',
            'Instagram oficial: <a href="https://www.instagram.com/reborn.iemaslz/" target="_blank" rel="noopener noreferrer">@reborn.iemaslz</a>',
          ],
        },
        {
          id: "dados-coletados",
          heading: "2. Quais dados coletamos e para qual finalidade",
          paragraphs: [
            "Coletamos apenas o mínimo necessário para responder mensagens enviadas voluntariamente e compreender o desempenho do site de forma agregada:",
          ],
          list: [
            "<strong>Formulário de contato (/#contato):</strong> nome, e-mail, categoria do contato e mensagem. Esses dados são usados exclusivamente para responder propostas de patrocínio, parcerias técnicas, solicitações de imprensa ou dúvidas sobre ingresso na equipe (base legal: execução de procedimentos preliminares a pedido do titular e legítimo interesse, art. 7º da LGPD).",
            "<strong>Proteção anti-spam da API (/api/contact):</strong> validação de tempo mínimo de preenchimento, campo oculto (honeypot) e limite temporário em memória por endereço IP e hash da mensagem para evitar abusos e envios duplicados. O site não armazena suas mensagens em banco de dados próprio.",
            "<strong>Métricas agregadas sem cookies (Vercel Web Analytics):</strong> contabilização anônima de visualizações de página, idioma selecionado e eventos gerais de navegação, sem criar perfis individuais nem gravar cookies de rastreamento.",
            "<strong>Google Analytics 4 (mediante consentimento):</strong> caso você clique em <em>Aceitar</em> no banner de cookies, habilitamos o Google Analytics 4 com Google Consent Mode v2 e anonimização de IP para entender origem de visitas, páginas mais lidas e cliques em botões. Dados pessoais do formulário (nome, e-mail ou texto da mensagem) nunca são enviados ao analytics.",
          ],
        },
        {
          id: "cookies-armazenamento",
          heading: "3. Cookies e armazenamento local no navegador",
          paragraphs: [
            "O site usa armazenamento local (localStorage e sessionStorage) essencial para lembrar sua preferência de tema e sua escolha de privacidade. Cookies analíticos e vídeos incorporados do YouTube respeitam suas preferências:",
          ],
          table: {
            headers: ["Chave / Tecnologia", "Tipo", "Finalidade", "Duração"],
            rows: [
              ["reborn_theme", "Essencial (localStorage)", "Lembra a escolha entre tema escuro e claro", "Persistente até limpar o navegador"],
              ["reborn_cookie_consent_v1", "Essencial (localStorage)", "Salva sua decisão sobre cookies de análise e mídia", "Persistente até alterar ou limpar"],
              ["reborn_contact_last_sent", "Essencial (localStorage)", "Intervalo de 30s contra envio duplicado no formulário", "Local no navegador"],
              ["reborn_intro_seen", "Essencial (sessionStorage)", "Evita repetir a animação de abertura na mesma aba", "Fim da sessão"],
              ["Google Analytics 4 (_ga*)", "Analítico (opcional)", "Mede tráfego e eventos apenas se você clicar em Aceitar", "Conforme política do Google (só após aceite)"],
              ["YouTube No-Cookie (blog)", "Mídia externa (opcional)", "Reproduz vídeos sob demanda apenas ao clicar no player", "Sob demanda (bloqueado em Apenas essenciais)"],
            ],
          },
        },
        {
          id: "compartilhamento",
          heading: "4. Compartilhamento com provedores técnicos",
          paragraphs: [
            "Não vendemos, alugamos nem cedemos dados pessoais a terceiros para publicidade. Para manter o site no ar e entregar e-mails do formulário, utilizamos provedores de infraestrutura estritamente necessários:",
          ],
          list: [
            "<strong>Vercel:</strong> hospedagem do site, entrega de conteúdo (CDN), proteção de borda e métricas agregadas sem cookies.",
            "<strong>Resend:</strong> serviço responsável apenas pela entrega técnica das mensagens do formulário /api/contact para a caixa de entrada da equipe.",
            "<strong>Sanity CDN (cdn.sanity.io):</strong> entrega otimizada de imagens e artigos editoriais do blog.",
            "<strong>Google LLC (Google Analytics 4):</strong> ativado somente quando você autoriza cookies analíticos no banner de consentimento.",
            "<strong>YouTube (youtube-nocookie.com):</strong> carregado exclusivamente quando você clica para assistir a um vídeo incorporado no blog e não restringiu mídias externas.",
          ],
        },
        {
          id: "direitos-seguranca",
          heading: "5. Segurança, retenção e seus direitos na LGPD",
          paragraphs: [
            "Todo o tráfego ocorre exclusivamente sobre HTTPS com HSTS, política restritiva de Content Security Policy (CSP), proteção contra clickjacking e isolamento de origem. As mensagens encaminhadas por e-mail são mantidas apenas pelo tempo necessário para tratar o contato ou parceria institucional.",
            "Nos termos do art. 18 da LGPD, você pode solicitar a confirmação da existência de tratamento, acesso aos dados, correção, eliminação ou revogação do consentimento a qualquer momento enviando um e-mail para reborn.moviema@gmail.com ou pelo botão de preferências de cookies abaixo.",
          ],
        },
      ],
    },
    en: {
      path: "/en/privacy",
      altPath: "/privacidade",
      title: "Privacy Policy | Reborn · MOVIEMA Robotics",
      description:
        "How Reborn (MOVIEMA / IEMA São Luís Centro) handles contact form submissions, browser storage, cookies, and analytics.",
      eyebrow: "Transparency & LGPD",
      h1: 'Privacy <span class="text-ember">Policy</span>',
      lead: "This policy explains clearly what technical and personal data is processed when you browse the Reborn website, read our blog, or send a message through our contact form.",
      updatedLabel: "Last updated: December 3, 2026",
      badgeLabel: "Brazilian LGPD Aligned (Law 13.709/2018)",
      otherDocLabel: "Read Terms of Use",
      otherDocHref: "/en/terms",
      contactCtaLabel: "Go to contact form",
      contactCtaHref: "/en/#contato",
      cookieBtnLabel: "Manage cookie preferences",
      calloutTitle: "Institutional Identification",
      calloutBody:
        "Reborn is a non-commercial student competitive robotics team affiliated with IEMA (Instituto Estadual de Educação, Ciência e Tecnologia do Maranhão) — São Luís Centro Campus, through the MOVIEMA extension project in São Luís (MA), Brazil.",
      sections: [
        {
          id: "controller",
          heading: "1. Who operates this website and how to reach us",
          paragraphs: [
            "The website reborniema.vercel.app is maintained by the Reborn robotics team (IEMA São Luís Centro / MOVIEMA) for institutional, educational, and scientific outreach purposes.",
            "If you have questions about privacy or wish to exercise your data rights (access, correction, deletion, or consent withdrawal), please contact us via:",
          ],
          list: [
            'Privacy & general contact email: <a href="mailto:reborn.moviema@gmail.com">reborn.moviema@gmail.com</a>',
            'Website contact form: <a href="/en/#contato">reborniema.vercel.app/en/#contato</a>',
            'Official Instagram: <a href="https://www.instagram.com/reborn.iemaslz/" target="_blank" rel="noopener noreferrer">@reborn.iemaslz</a>',
          ],
        },
        {
          id: "data-collected",
          heading: "2. What data we collect and why",
          paragraphs: [
            "We collect only the minimum information required to answer messages you choose to send and to understand aggregate website performance:",
          ],
          list: [
            "<strong>Contact form (/en/#contato):</strong> name, email address, selected topic, and message. Used strictly to reply to sponsorship inquiries, technical partnerships, press requests, or student applications.",
            "<strong>API anti-spam safeguards (/api/contact):</strong> minimum fill-time check, hidden honeypot field, and temporary in-memory rate limiting by IP address and message hash to prevent spam. Submissions are not stored in a website database.",
            "<strong>Cookieless aggregate metrics (Vercel Web Analytics):</strong> privacy-first page view and interaction counts without tracking cookies or cross-site identifiers.",
            "<strong>Google Analytics 4 (opt-in only):</strong> if you click <em>Accept</em> on the cookie banner, Google Analytics 4 runs with Google Consent Mode v2 and IP anonymization to measure traffic sources and general interactions. Personal form data (name, email, or message text) is never sent to analytics.",
          ],
        },
        {
          id: "cookies-storage",
          heading: "3. Cookies and browser storage",
          paragraphs: [
            "Essential browser storage keeps your theme preference and privacy choice working. Analytics cookies and embedded YouTube videos respect your consent settings:",
          ],
          table: {
            headers: ["Key / Technology", "Category", "Purpose", "Retention"],
            rows: [
              ["reborn_theme", "Essential (localStorage)", "Remembers light or dark theme preference", "Until browser storage is cleared"],
              ["reborn_cookie_consent_v1", "Essential (localStorage)", "Stores your cookie and media consent preference", "Until updated or cleared"],
              ["reborn_contact_last_sent", "Essential (localStorage)", "30-second client cooldown to prevent duplicate form posts", "Local to browser"],
              ["reborn_intro_seen", "Essential (sessionStorage)", "Avoids replaying the opening animation in the same tab", "Session end"],
              ["Google Analytics 4 (_ga*)", "Analytics (opt-in)", "Measures traffic and events only after clicking Accept", "Per Google policy (only after opt-in)"],
              ["YouTube No-Cookie (blog)", "External media (opt-in)", "Loads embedded video only when you click play", "On demand (blocked under Essential only)"],
            ],
          },
        },
        {
          id: "sharing",
          heading: "4. Infrastructure and service providers",
          paragraphs: [
            "We never sell or rent personal data for advertising. We rely only on essential infrastructure providers:",
          ],
          list: [
            "<strong>Vercel:</strong> static hosting, CDN edge security, serverless contact endpoint, and cookieless web analytics.",
            "<strong>Resend:</strong> transactional email delivery forwarding contact form submissions to the team inbox.",
            "<strong>Sanity CDN (cdn.sanity.io):</strong> editorial blog image and media delivery.",
            "<strong>Google LLC (Google Analytics 4):</strong> activated only when you accept analytics cookies.",
            "<strong>YouTube (youtube-nocookie.com):</strong> loaded only when you click play on a blog video and have not restricted external media.",
          ],
        },
        {
          id: "rights-security",
          heading: "5. Security, retention, and your rights",
          paragraphs: [
            "All connections are enforced over HTTPS with HSTS, strict Content Security Policy (CSP), anti-clickjacking headers, and referrer protection. Contact emails are retained only as long as needed to handle your inquiry.",
            "You may request access, correction, deletion, or withdraw consent at any time by emailing reborn.moviema@gmail.com or using the cookie preferences button below.",
          ],
        },
      ],
    },
  },
  terms: {
    pt: {
      path: "/termos",
      altPath: "/en/terms",
      title: "Termos de Uso | Reborn · Robótica MOVIEMA",
      description:
        "Termos de uso do site oficial, blog técnico Academia Reborn e formulário de contato da equipe de robótica Reborn (MOVIEMA / IEMA).",
      eyebrow: "Regras de Uso & Propriedade",
      h1: 'Termos de <span class="text-ember">Uso</span>',
      lead: "Condições gerais para navegação no site oficial da equipe Reborn, uso dos materiais educativos da Academia Reborn e envio de mensagens pelos canais de contato.",
      updatedLabel: "Última atualização: 03 de dezembro de 2026",
      badgeLabel: "Site Institucional & Educacional",
      otherDocLabel: "Ler Política de Privacidade",
      otherDocHref: "/privacidade",
      contactCtaLabel: "Falar com a equipe",
      contactCtaHref: "/#contato",
      cookieBtnLabel: "Preferências de cookies",
      calloutTitle: "Natureza não comercial",
      calloutBody:
        "A Reborn é uma equipe estudantil de robótica vinculada ao IEMA São Luís Centro e ao projeto de extensão MOVIEMA. Este site não realiza venda online de produtos ou serviços pagos, destinando-se exclusivamente à divulgação técnica, competições e parcerias institucionais.",
      sections: [
        {
          id: "aceitacao",
          heading: "1. Aceitação e finalidade do site",
          paragraphs: [
            "Ao acessar e navegar por reborniema.vercel.app, você concorda com estes Termos de Uso e com a nossa Política de Privacidade. Caso não concorde com alguma condição, recomendamos não utilizar o formulário de contato ou os recursos interativos.",
            "O portal reúne informações sobre projetos de robótica (Carros Autônomos, Resgate, Sumô e Drones), histórico de competições, parcerias de patrocínio e guias técnicos publicados no blog.",
          ],
        },
        {
          id: "conteudo-educacional",
          heading: "2. Propriedade intelectual e conteúdo da Academia Reborn",
          paragraphs: [
            "Textos, fotografias autorais, identidade visual, marca e emblema da Reborn pertencem à equipe e seus respectivos autores ou parceiros citados.",
            "Os guias educativos e exemplos de código publicados na seção Academia Reborn podem ser estudados e referenciados para fins acadêmicos, estudantis e de pesquisa, desde que mantida a atribuição à equipe Reborn (reborniema.vercel.app). É proibida a reprodução comercial sem autorização prévia.",
          ],
        },
        {
          id: "uso-adequado",
          heading: "3. Conduta no formulário de contato e segurança",
          paragraphs: [
            "Ao utilizar o formulário de contato (/#contato), o usuário compromete-se a:",
          ],
          list: [
            "Fornecer informações verdadeiras e pertinentes a patrocínio, parcerias, imprensa ou participação na equipe.",
            "Não enviar spam, conteúdo ofensivo, ilícito, malicioso ou disparos automatizados.",
            "Não tentar contornar limites de requisição, cabeçalhos de segurança ou infraestrutura do servidor.",
          ],
        },
        {
          id: "isencao-links",
          heading: "4. Links externos e isenção de responsabilidade técnica",
          paragraphs: [
            "O site contém links para portais externos (como Instagram, YouTube, IEMA, FIRA Brasil, OMR e patrocinadores). A Reborn não controla nem se responsabiliza pelo conteúdo ou pelas práticas de privacidade desses domínios.",
            "Os tutoriais, arquiteturas e referências técnicas compartilhadas no blog têm caráter estritamente informativo e educacional; a equipe não se responsabiliza por danos físicos ou materiais decorrentes de montagens replicadas por terceiros.",
          ],
        },
        {
          id: "legislacao-contato",
          heading: "5. Alterações, legislação aplicável e contato",
          paragraphs: [
            "Estes Termos podem ser atualizados a qualquer momento para refletir melhorias no site ou mudanças regulatórias. A versão vigente permanece sempre acessível nesta URL.",
            "Estes Termos são regidos pelas leis da República Federativa do Brasil. Em caso de dúvidas, escreva para reborn.moviema@gmail.com ou utilize nosso formulário em /#contato.",
          ],
        },
      ],
    },
    en: {
      path: "/en/terms",
      altPath: "/termos",
      title: "Terms of Use | Reborn · MOVIEMA Robotics",
      description:
        "Terms of use for the official Reborn robotics team website, Reborn Academy technical guides, and contact channels.",
      eyebrow: "Usage Guidelines & Rights",
      h1: 'Terms of <span class="text-ember">Use</span>',
      lead: "General conditions for browsing the official Reborn website, using educational materials from Reborn Academy, and submitting messages through our contact channels.",
      updatedLabel: "Last updated: December 3, 2026",
      badgeLabel: "Institutional & Educational Site",
      otherDocLabel: "Read Privacy Policy",
      otherDocHref: "/en/privacy",
      contactCtaLabel: "Contact the team",
      contactCtaHref: "/en/#contato",
      cookieBtnLabel: "Cookie preferences",
      calloutTitle: "Non-commercial purpose",
      calloutBody:
        "Reborn is a student robotics team affiliated with IEMA São Luís Centro and the MOVIEMA extension project. This website does not process online sales or paid subscriptions; it is dedicated to engineering outreach, competition reporting, and institutional sponsorships.",
      sections: [
        {
          id: "acceptance",
          heading: "1. Acceptance and purpose",
          paragraphs: [
            "By accessing reborniema.vercel.app, you agree to these Terms of Use and our Privacy Policy. If you do not agree with any provision, please refrain from submitting forms or using interactive features.",
            "This site presents our robotics platforms (Autonomous Cars, Rescue, Sumo, and Drones), competition records, sponsorship opportunities, and technical blog guides.",
          ],
        },
        {
          id: "intellectual-property",
          heading: "2. Intellectual property and Reborn Academy content",
          paragraphs: [
            "Original articles, team photography, visual identity, and the Reborn emblem belong to the team and credited contributors or partners.",
            "Educational guides and code snippets published under Reborn Academy may be studied and referenced for academic or non-commercial learning purposes with attribution to Reborn (reborniema.vercel.app). Commercial redistribution without prior permission is prohibited.",
          ],
        },
        {
          id: "acceptable-use",
          heading: "3. Contact form conduct and security",
          paragraphs: ["When using the contact form (/en/#contato), you agree to:"],
          list: [
            "Provide accurate contact details relevant to sponsorships, partnerships, press, or team inquiries.",
            "Refrain from sending spam, abusive, unlawful, or automated bulk submissions.",
            "Avoid attempting to bypass rate limits, security headers, or serverless endpoints.",
          ],
        },
        {
          id: "external-links",
          heading: "4. External links and technical disclaimer",
          paragraphs: [
            "This website links to external websites (such as Instagram, YouTube, IEMA, FIRA Brazil, OMR, and sponsor pages). Reborn is not responsible for the content or privacy practices of external websites.",
            "Technical guides and robotics notes are provided for educational reference only; Reborn assumes no liability for hardware or software builds replicated by third parties.",
          ],
        },
        {
          id: "governing-law",
          heading: "5. Updates, governing law, and contact",
          paragraphs: [
            "We may update these Terms at any time to reflect site improvements or legal updates. The current version is always published at this URL.",
            "These Terms are governed by the laws of the Federative Republic of Brazil. For inquiries, contact reborn.moviema@gmail.com or use /en/#contato.",
          ],
        },
      ],
    },
  },
};
