export type Language = "pt" | "en";

export type Skill = {
  name: string;
  level: 1 | 2 | 3 | 4 | 5;
};

export type SkillGroup = {
  key: string;
  title: Record<Language, string>;
  skills: Skill[];
};

export type Project = {
  id: string;
  name: string;
  image: string;
  description: Record<Language, string>;
  tech: string[];
  projectUrl: string;
  githubUrl: string;
};

export const portfolioUiText = {
  labels: {
    skillsSection: {
      pt: "Skills & Expertise",
      en: "Skills & Expertise",
    },
    projectsSection: {
      pt: "Projetos",
      en: "Projects",
    },
    languageSwitcher: {
      pt: "Idioma",
      en: "Language",
    },
    send: {
      pt: "Enviar",
      en: "Send",
    },
    whatsappPlaceholder: {
      pt: "Digite uma mensagem...",
      en: "Type a message...",
    },
    whatsappIntro: {
      pt: "Ola! Vi seu portfolio e gostaria de conversar.",
      en: "Hello! I saw your portfolio and would like to connect.",
    },
    viewProject: {
      pt: "Ver projeto",
      en: "View project",
    },
  },
  cta: {
    viewProjects: {
      pt: "Ver projetos",
      en: "View projects",
    },
    contact: {
      pt: "Fale comigo",
      en: "Contact me",
    },
  },
};
