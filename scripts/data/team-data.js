// Dados estruturados dos grupos da equipe (Competidores e Coordenadores) — Fonte: Dossiê Oficial REBORN (PT-BR / EN)

export const SUBSYSTEM_ORDER = ["competidores", "coordenadores"];

export const SUBSYSTEMS = {
  competidores: {
    code: "TEAM-01",
    accent: "var(--reb-action)",
    project: "auto",
    pt: {
      name: "Competidores",
      headline: "Jovens universitários e ex-alunos do IEMA na linha de frente das arenas",
      desc: "Onze competidores em formação nas áreas de tecnologia, engenharia e ciência que desenvolvem e operam os robôs da Liga Universitária Reborn.",
      projectLabel: "Carros Autônomos Pro",
    },
    en: {
      name: "Competitors",
      headline: "University students and IEMA alumni on the arena front line",
      desc: "Eleven competitors across technology, engineering, and science programs building and operating the Liga Universitária Reborn robots.",
      projectLabel: "Autonomous Cars Pro",
    },
  },
  coordenadores: {
    code: "TEAM-02",
    accent: "var(--reb-material-amber)",
    project: "auto",
    pt: {
      name: "Coordenadores",
      headline: "Coordenação acadêmica, robótica educacional e pesquisa aplicada",
      desc: "Mestres e especialistas em Engenharia da Computação e Educação que orientam a formação técnica e estratégica da equipe.",
      projectLabel: "Carros Autônomos Pro",
    },
    en: {
      name: "Coordinators",
      headline: "Academic coordination, educational robotics, and applied research",
      desc: "Computer Engineering specialists and Master's researchers guiding technical training and arena strategy.",
      projectLabel: "Autonomous Cars Pro",
    },
  },
};
