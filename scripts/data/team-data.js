// Dados estruturados dos grupos da equipe (Competidores e Coordenadores) — Fonte: Dossiê Oficial REBORN (PT-BR / EN)

export const SUBSYSTEM_ORDER = ["competidores", "coordenadores"];

export const SUBSYSTEMS = {
  competidores: {
    code: "TEAM-01",
    accent: "var(--reb-action)",
    project: "auto",
    pt: {
      name: "Competidores",
      headline: "Jovens universitários e ex-alunos da escola pública na linha de frente",
      desc: "Onze competidores da Liga Universitária Reborn unindo curiosidade científica, pesquisa aplicada e protagonismo juvenil nas áreas STEM.",
      projectLabel: "Carros Autônomos Pro",
    },
    en: {
      name: "Competitors",
      headline: "University students and public-school alumni on the front line",
      desc: "Eleven competitors at Liga Universitária Reborn uniting scientific curiosity, applied research, and youth leadership across STEM fields.",
      projectLabel: "Autonomous Cars Pro",
    },
  },
  coordenadores: {
    code: "TEAM-02",
    accent: "var(--reb-material-amber)",
    project: "auto",
    pt: {
      name: "Coordenadores",
      headline: "Professores que transformam dedicação em conquistas",
      desc: "Mestres e especialistas em Engenharia da Computação e Educação que orientam os projetos, o MOVIEMA e a atuação competitiva da equipe.",
      projectLabel: "Carros Autônomos Pro",
    },
    en: {
      name: "Coordinators",
      headline: "Faculty mentors turning dedication into achievements",
      desc: "Computer Engineering and Education Master's researchers guiding our projects, MOVIEMA outreach, and competitive operations.",
      projectLabel: "Autonomous Cars Pro",
    },
  },
};
