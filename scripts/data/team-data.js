// Dados estruturados dos 5 subsistemas do robô e dos 12 integrantes (PT-BR / EN)

export const SUBSYSTEM_ORDER = ["software", "mecanica", "eletronica", "orientacao", "gestao"];

export const SUBSYSTEMS = {
  software: {
    code: "SYS-01",
    accent: "var(--reb-action)",
    project: "auto",
    pt: {
      name: "Software & IA",
      headline: "Percepção, visão computacional e controle em tempo real",
      desc: "Pipelines OpenCV a 60 fps, malhas PID, fusão IMU para drones e dashboards de telemetria.",
      projectLabel: "Carros Autônomos Pro",
    },
    en: {
      name: "Software & AI",
      headline: "Perception, computer vision, and real-time control",
      desc: "60 fps OpenCV pipelines, PID loops, IMU flight fusion for drones, and live telemetry dashboards.",
      projectLabel: "Autonomous Cars Pro",
    },
  },
  mecanica: {
    code: "SYS-02",
    accent: "var(--reb-material-amber)",
    project: "rescue",
    pt: {
      name: "Mecânica",
      headline: "Chassi modular, tração de alto torque e impacto",
      desc: "Modelagem CAD, impressão 3D, usinagem, suspensão para rampas da OMR e geometria de Sumô.",
      projectLabel: "Resgate Autônomo",
    },
    en: {
      name: "Mechanics",
      headline: "Modular chassis, high-torque drivetrain, and impact",
      desc: "CAD modeling, 3D printing, machining, OMR ramp drivetrains, and Sumo structural wedges.",
      projectLabel: "Autonomous Rescue",
    },
  },
  eletronica: {
    code: "SYS-03",
    accent: "var(--reb-action)",
    project: "auto",
    pt: {
      name: "Eletrônica",
      headline: "PCBs próprias, sensores redundantes e potência LiPo",
      desc: "Placas embarcadas, drivers de motor de alta corrente, sensores ópticos IR e chicotes blindados.",
      projectLabel: "Carros Autônomos Pro",
    },
    en: {
      name: "Electronics",
      headline: "Custom PCBs, redundant sensors, and LiPo power",
      desc: "Embedded boards, high-current motor drivers, IR optical arrays, and clean wiring harnesses.",
      projectLabel: "Autonomous Cars Pro",
    },
  },
  orientacao: {
    code: "SYS-04",
    accent: "var(--reb-material-amber)",
    project: "auto",
    pt: {
      name: "Orientação",
      headline: "Direção técnica, pesquisa aplicada e estratégia de arena",
      desc: "Formação da bancada, mentoria competitiva e leitura tática em campeonatos nacionais.",
      projectLabel: "Carros Autônomos Pro",
    },
    en: {
      name: "Mentorship",
      headline: "Technical direction, applied research, and arena strategy",
      desc: "Lab mentorship, competitive coaching, and tactical decisions at national finals.",
      projectLabel: "Autonomous Cars Pro",
    },
  },
  gestao: {
    code: "SYS-05",
    accent: "var(--reb-material-amber)",
    project: "drone",
    pt: {
      name: "Gestão & Ops",
      headline: "Expedições nacionais, documentação e parcerias",
      desc: "Logística de viagem e competições, cronograma da temporada, parcerias e portfólios técnicos.",
      projectLabel: "Drones Autônomos",
    },
    en: {
      name: "Management & Ops",
      headline: "National expeditions, documentation, and partnerships",
      desc: "Competition logistics, season scheduling, partnerships, and engineering portfolios.",
      projectLabel: "Autonomous Drones",
    },
  },
};
