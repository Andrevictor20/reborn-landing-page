// Posts iniciais da Reborn (usados automaticamente enquanto nenhum post for publicado no Sanity)
// Seguem exatamente a mesma estrutura Portable Text retornada pela API do Sanity.

export const BLOG_SEED_POSTS = [
  {
    slug: "ouro-fira-brasil-2026-carro-autonomo",
    title: "Ouro no FIRA Brasil 2026: como calibramos o carro autônomo em Conde (PB)",
    featured: true,
    pillar: "noticias",
    category: "competicoes",
    level: null,
    publishedAt: "2026-11-24T18:00:00.000Z",
    excerpt:
      "Conquistamos o 1º lugar nacional em Carros Autônomos Pro (Liga Universitária) no FIRA Brasil 2026. Veja os bastidores da calibração de pista, visão computacional e o registro oficial do pódio.",
    coverImage: {
      url: "/assets/images/blog/cover-fira-2026.svg",
      alt: "Diagrama de pista autônoma e telemetria celebrando o 1º lugar da Reborn no FIRA Brasil 2026",
      caption: "Telemetria de pista · Carros Autônomos Pro (Conde, PB)",
    },
    author: {
      name: "Lucas Andrade",
      area: "Software & IA",
      role: "Visão Computacional & Navegação Autônoma",
      initials: "LA",
      bio: "Desenvolve pipelines de visão computacional em tempo real, controle PID e telemetria para os carros autônomos da Reborn no IEMA São Luís Centro.",
      instagram: "@reborn.iemaslz",
    },
    tags: ["FIRA Brasil 2026", "Carros Autônomos", "Visão Computacional", "Pódio Nacional"],
    body: [
      {
        _type: "block",
        style: "normal",
        children: [
          {
            _type: "span",
            text: "Entre os dias 17 e 19 de novembro, levamos a bandeira do Maranhão e do projeto MOVIEMA até Conde, na Paraíba, para disputar o FIRA Brasil Nacional 2026. Depois de meses de testes na bancada do IEMA São Luís Centro, voltamos para casa com o ",
          },
          {_type: "span", text: "1º lugar em Carros Autônomos Pro (Liga Universitária)", marks: ["strong"]},
          {_type: "span", text: " e o prêmio de Professor Destaque para o Prof. Wanderson Aguiar."},
        ],
      },
      {
        _type: "callout",
        tone: "resultado",
        title: "Resultado oficial · FIRA Brasil Nacional 2026",
        text: "1º lugar em Carros Autônomos Pro (Liga Universitária) · Delegação Reborn / MOVIEMA · Prof. Wanderson Aguiar eleito Professor Destaque do evento.",
      },
      {
        _type: "block",
        style: "h2",
        children: [{_type: "span", text: "O maior desafio da pista nacional: variação de iluminação"}],
      },
      {
        _type: "block",
        style: "normal",
        children: [
          {
            _type: "span",
            text: "Quem compete em visão computacional sabe: o código que funciona perfeitamente sob as lâmpadas do laboratório quase nunca se comporta igual no ginásio oficial. Logo no primeiro treino livre, identificamos reflexos especulares nas faixas brancas da pista e sombras móveis próximas às curvas fechadas.",
          },
        ],
      },
      {
        _type: "block",
        style: "normal",
        children: [
          {
            _type: "span",
            text: "A virada veio quando migramos a segmentação de limiar fixo para um pipeline adaptativo no espaço HSV combinado com região de interesse dinâmica (ROI) e suavização de centroide. Isso reduziu oscilações bruscas de direção e permitiu aumentar a velocidade média nas retas sem perder precisão nas curvas de 90°.",
          },
        ],
      },
      {
        _type: "instagramEmbed",
        url: "https://www.instagram.com/reborn.iemaslz/p/Df9zCrZm1PB/",
        caption: "Registro oficial do título nacional no Instagram da equipe (@reborn.iemaslz).",
      },
      {
        _type: "block",
        style: "h2",
        children: [{_type: "span", text: "O que levamos de aprendizado para o MRC Brasil 2026"}],
      },
      {
        _type: "block",
        style: "normal",
        children: [
          {
            _type: "span",
            text: "Além do troféu, cada bateria cronometrada gerou logs de erro lateral e velocidade que agora alimentam nossa preparação para os próximos desafios nacionais. Seguimos evoluindo mecânica, eletrônica embarcada e software de forma integrada.",
          },
        ],
      },
    ],
  },
  {
    slug: "diario-de-viagem-delegacao-reborn-paraiba",
    title: "Diário de viagem: bastidores da delegação Reborn na Paraíba",
    featured: false,
    pillar: "noticias",
    category: "viagem",
    level: null,
    publishedAt: "2026-11-22T20:00:00.000Z",
    excerpt:
      "Da arrumação das maletas de ferramentas em São Luís até os últimos ajustes na madrugada antes das baterias finais em Conde (PB). Um relato completo da expedição.",
    coverImage: {
      url: "/assets/images/blog/cover-viagem-paraiba.svg",
      alt: "Mapa estilizado da expedição Reborn de São Luís (MA) até Conde (PB)",
      caption: "Expedição Nacional · São Luís (MA) → Conde (PB)",
    },
    author: {
      name: "Beatriz Costa",
      area: "Gestão",
      role: "Coordenação de Temporada & Logística",
      initials: "BC",
      bio: "Coordena cronogramas, logística de expedições, documentação de patrocinadores e rotina operacional da equipe Reborn.",
      instagram: "@reborn.iemaslz",
    },
    tags: ["Relatório de Viagem", "Conde PB", "MOVIEMA", "Patrocinadores"],
    body: [
      {
        _type: "block",
        style: "normal",
        children: [
          {
            _type: "span",
            text: "Uma competição nacional começa muito antes do apito inicial na arena. Entre planilhas de logística, checklist de baterias LiPo em bolsas antichamas, peças sobressalentes impressas em 3D e alinhamento com nossos patrocinadores, cada detalhe garante que o robô chegue pronto para correr.",
          },
        ],
      },
      {
        _type: "block",
        style: "h2",
        children: [{_type: "span", text: "Checklist de embarque e rotina de pit-stop"}],
      },
      {
        _type: "block",
        style: "normal",
        children: [
          {
            _type: "span",
            text: "Na bagagem técnica levamos dois chassis completos, sensores de reserva, ferro de solda portátil, multímetro, jogo de chaves hexagonais e scripts de calibração rápida. Na arena, dividimos a equipe entre pista, bancada de reparo imediato e análise de vídeo.",
          },
        ],
      },
      {
        _type: "instagramEmbed",
        url: "https://www.instagram.com/reborn.iemaslz/reel/DgD1T5Xp6b4/",
        caption: "Reel com os melhores momentos dos dias da Reborn na etapa nacional na Paraíba.",
      },
      {
        _type: "block",
        style: "h2",
        children: [{_type: "span", text: "Agradecimento a quem tornou a expedição possível"}],
      },
      {
        _type: "block",
        style: "normal",
        children: [
          {
            _type: "span",
            text: "Nossa viagem só aconteceu graças ao suporte da Fundação Sousândrade (FSADU), dos patrocinadores oficiais SKA, Oxygeni Hub e Vereador Cleber Verde Filho, além da base institucional do MOVIEMA, IEMA São Luís Centro, SEDUC e Governo do Maranhão.",
          },
        ],
      },
      {
        _type: "instagramEmbed",
        url: "https://www.instagram.com/reborn.iemaslz/p/Df5s9FtiU2E/",
        caption: "A equipe em ação já nos primeiros momentos da arena em Conde (PB).",
      },
    ],
  },
  {
    slug: "guia-competicoes-robotica-fira-omr-mrc",
    title: "Como funciona o FIRA Brasil, a OMR e o MRC: guia completo para iniciantes",
    featured: false,
    pillar: "academia",
    category: "guia-competicoes",
    level: "iniciante",
    publishedAt: "2026-11-12T15:00:00.000Z",
    excerpt:
      "Nunca participou de um campeonato de robótica? Entenda as regras, arenas, modalidades (Autônomos, Resgate, Sumô e Drones) e como uma equipe se prepara do zero.",
    coverImage: {
      url: "/assets/images/blog/cover-guia-competicoes.svg",
      alt: "Diagrama comparativo das competições FIRA Brasil, OMR e MRC Brasil",
      caption: "Academia Reborn · Guia de Competições",
    },
    author: {
      name: "Prof. Wanderson Aguiar",
      area: "Orientação",
      role: "Professor Orientador · Destaque FIRA Brasil 2026",
      initials: "WA",
      bio: "Professor orientador da equipe Reborn no IEMA São Luís Centro e reconhecido como Professor Destaque do FIRA Brasil 2026.",
      instagram: "@reborn.iemaslz",
    },
    tags: ["FIRA Brasil", "OMR", "MRC Brasil", "Iniciantes", "Competições"],
    body: [
      {
        _type: "block",
        style: "normal",
        children: [
          {
            _type: "span",
            text: "Muita gente olha os robôs correndo numa arena e imagina que é preciso saber tudo de engenharia antes de começar. Na prática, competições estudantis existem justamente para ensinar engenharia resolvendo desafios reais com regras claras.",
          },
        ],
      },
      {
        _type: "block",
        style: "h2",
        children: [{_type: "span", text: "1. FIRA Brasil — Carros Autônomos e Desafios de IA"}],
      },
      {
        _type: "block",
        style: "normal",
        children: [
          {
            _type: "span",
            text: "A FIRA (Federation of International Robot-sports Association) reúne modalidades que simulam desafios reais da indústria, como Carros Autônomos (Autonomous Cars). O robô precisa reconhecer faixas, placas de trânsito, semáforos, obstáculos e estacionar sem nenhum controle remoto humano.",
          },
        ],
      },
      {
        _type: "callout",
        tone: "regra",
        title: "Regra de ouro das categorias autônomas",
        text: "Depois do comando de largada, nenhuma intervenção humana ou teleoperação é permitida. Toda decisão de direção, frenagem e desvio precisa acontecer embarcada no robô.",
      },
      {
        _type: "block",
        style: "h2",
        children: [{_type: "span", text: "2. OMR (Olimpíada Maranhense de Robótica) — Resgate e Sumô"}],
      },
      {
        _type: "block",
        style: "normal",
        children: [
          {
            _type: "span",
            text: "Na OMR, disputamos categorias como Resgate OMR Up (onde o robô segue trajetórias complexas, vence rampas, redutores de velocidade e resgata vítimas na zona de evacuação) e Sumô de Robôs. Boas colocações garantem credenciais para eventos nacionais, como nossa vaga no MRC Brasil 2026.",
          },
        ],
      },
      {
        _type: "block",
        style: "h2",
        children: [{_type: "span", text: "3. Como funciona um dia de campeonato passo a passo"}],
      },
      {
        _type: "block",
        style: "normal",
        listItem: "number",
        children: [{_type: "span", text: "Inspeção técnica: juízes conferem dimensões, peso, segurança elétrica e ausência de comunicação proibida."}],
      },
      {
        _type: "block",
        style: "normal",
        listItem: "number",
        children: [{_type: "span", text: "Treinos livres e calibração: momento de ajustar sensores para a luz e o atrito reais da arena oficial."}],
      },
      {
        _type: "block",
        style: "normal",
        listItem: "number",
        children: [{_type: "span", text: "Baterias classificatórias e finais: cada equipe faz múltiplas rodadas; consistência vence velocidade descontrolada."}],
      },
      {
        _type: "block",
        style: "h2",
        children: [{_type: "span", text: "Por onde começar se você é estudante?"}],
      },
      {
        _type: "block",
        style: "normal",
        children: [
          {
            _type: "span",
            text: "Escolha uma frente que desperte sua curiosidade — mecânica (CAD e impressão 3D), eletrônica (sensores e circuitos), software (lógica, Arduino/Python) ou gestão — e comece construindo um seguidor de linha simples. O resto evolui naturalmente em equipe.",
          },
        ],
      },
    ],
  },
  {
    slug: "controle-pid-na-pratica-robotica",
    title: "Controle PID na prática: estabilizando seguidores de linha e carros autônomos",
    featured: false,
    pillar: "academia",
    category: "robotica-pratica",
    level: "intermediario",
    publishedAt: "2026-11-05T14:30:00.000Z",
    excerpt:
      "Entenda sem mistério o que significam Kp, Ki e Kd, veja um exemplo funcional em Python/C++ e aprenda o passo a passo que usamos na bancada para calibrar o robô sem oscilar.",
    coverImage: {
      url: "/assets/images/blog/cover-controle-pid.svg",
      alt: "Curva de resposta PID calibrada comparada a uma curva oscilatória",
      caption: "Academia Reborn · Controle & Software Embarcado",
    },
    author: {
      name: "Sofia Almeida",
      area: "Software & IA",
      role: "Telemetria, Firmware & Simulação",
      initials: "SA",
      bio: "Atua em firmware C++, dashboards de telemetria e algoritmos de controle para robôs autônomos na Reborn.",
      instagram: "@reborn.iemaslz",
    },
    tags: ["Controle PID", "Python", "Arduino", "Algoritmos", "Intermediário"],
    body: [
      {
        _type: "block",
        style: "normal",
        children: [
          {
            _type: "span",
            text: "Quando você programa seu primeiro robô seguidor de linha com ",
          },
          {_type: "span", text: "if / else", marks: ["code"]},
          {
            _type: "span",
            text: " (se viu preto à esquerda, vira para a esquerda), ele anda em zigue-zague e sai da pista assim que você aumenta a velocidade. É exatamente aí que entra o ",
          },
          {_type: "span", text: "Controlador PID (Proporcional, Integral e Derivativo)", marks: ["strong"]},
          {_type: "span", text: "."},
        ],
      },
      {
        _type: "block",
        style: "h2",
        children: [{_type: "span", text: "O papel de cada termo (P, I e D)"}],
      },
      {
        _type: "block",
        style: "normal",
        listItem: "bullet",
        children: [
          {_type: "span", text: "Proporcional (Kp): ", marks: ["strong"]},
          {_type: "span", text: "reage ao tamanho do erro atual. Quanto mais longe do centro da pista, mais forte a correção."},
        ],
      },
      {
        _type: "block",
        style: "normal",
        listItem: "bullet",
        children: [
          {_type: "span", text: "Derivativo (Kd): ", marks: ["strong"]},
          {_type: "span", text: "age como um amortecedor. Mede o quão rápido o erro está mudando e freia a correção antes que o robô passe do ponto."},
        ],
      },
      {
        _type: "block",
        style: "normal",
        listItem: "bullet",
        children: [
          {_type: "span", text: "Integral (Ki): ", marks: ["strong"]},
          {_type: "span", text: "acumula pequenos erros constantes ao longo do tempo (por exemplo, um motor ligeiramente mais forte que o outro)."},
        ],
      },
      {
        _type: "block",
        style: "h2",
        children: [{_type: "span", text: "Implementação limpa em Python (fácil de portar para C++/Arduino)"}],
      },
      {
        _type: "codeBlock",
        filename: "pid_controller.py",
        language: "python",
        code: `class PIDController:
    def __init__(self, kp: float, ki: float, kd: float, limit: float = 1.0):
        self.kp = kp
        self.ki = ki
        self.kd = kd
        self.limit = limit
        self.integral = 0.0
        self.prev_error = 0.0

    def compute(self, error: float, dt: float) -> float:
        if dt <= 0:
            return 0.0
        self.integral += error * dt
        derivative = (error - self.prev_error) / dt
        self.prev_error = error

        output = (self.kp * error) + (self.ki * self.integral) + (self.kd * derivative)
        return max(-self.limit, min(self.limit, output))`,
      },
      {
        _type: "callout",
        tone: "dica",
        title: "Dica de Bancada: como sintonizar sem dor de cabeça",
        text: "Comece sempre com Ki = 0 e Kd = 0. Suba o Kp aos poucos até o robô começar a oscilar de leve nas retas. Depois adicione Kd (geralmente entre 3x e 10x menor ou proporcional ao tempo de ciclo) para matar a oscilação. Só use Ki se houver desvio constante.",
      },
      {
        _type: "block",
        style: "h2",
        children: [{_type: "span", text: "Próximo passo na trilha"}],
      },
      {
        _type: "block",
        style: "normal",
        children: [
          {
            _type: "span",
            text: "Para evitar saturação em curvas muito fechadas, vale aplicar um limite no termo integral (anti-windup) e registrar os logs de erro em CSV para enxergar o gráfico da resposta do seu robô.",
          },
        ],
      },
    ],
  },
  {
    slug: "treinos-de-drones-e-preparacao-mrc-2026",
    title: "Bastidores da bancada: testes de drones e preparação rumo ao MRC Brasil 2026",
    featured: false,
    pillar: "noticias",
    category: "eventos",
    level: null,
    publishedAt: "2026-10-18T17:00:00.000Z",
    excerpt:
      "Nossa frente de drones está em testes intensivos de estabilidade e controle de voo no IEMA São Luís Centro, enquanto o time de Resgate ajusta tração para o MRC Brasil 2026.",
    coverImage: {
      url: "/assets/images/blog/cover-drones-mrc.svg",
      alt: "Ilustração técnica de drone quadricóptero em telemetria de teste",
      caption: "Frente de Drones & Preparação MRC Brasil 2026",
    },
    author: {
      name: "Thiago Nogueira",
      area: "Software & IA",
      role: "Controle de Voo Autônomo & Drones",
      initials: "TN",
      bio: "Responsável por controladoras de voo, fusão IMU e rotinas de decolagem autônoma na frente de drones da Reborn.",
      instagram: "@reborn.iemaslz",
    },
    tags: ["Drones", "Treinos", "MRC Brasil 2026", "IEMA São Luís"],
    body: [
      {
        _type: "block",
        style: "normal",
        children: [
          {
            _type: "span",
            text: "A temporada não para após os pódios. Na bancada do IEMA São Luís Centro, estamos operando duas frentes em paralelo: a evolução dos testes de voo da nossa divisão de drones e o refinamento mecânico e eletrônico do robô de Resgate credenciado para o MRC Brasil 2026.",
          },
        ],
      },
      {
        _type: "instagramEmbed",
        url: "https://www.instagram.com/reborn.iemaslz/reel/DeIAEy5JIY1/",
        caption: "Equipe de drones da Reborn em testes práticos na bancada e em campo.",
      },
      {
        _type: "block",
        style: "h2",
        children: [{_type: "span", text: "Como acompanhar treinos e workshops abertos"}],
      },
      {
        _type: "block",
        style: "normal",
        children: [
          {
            _type: "span",
            text: "Estudantes do IEMA e interessados em conhecer o laboratório do projeto MOVIEMA podem acompanhar os chamados de treinos e demonstrações aqui na aba Eventos & Treinos do blog ou enviando mensagem direta no nosso Instagram oficial @reborn.iemaslz.",
          },
        ],
      },
      {
        _type: "callout",
        tone: "atencao",
        title: "Segurança nos testes de voo",
        text: "Todos os ensaios de motores em bancada são executados sem hélices montadas durante a calibração de ESCs, e os voos de teste ocorrem em área delimitada com supervisão dos orientadores.",
      },
    ],
  },
];
