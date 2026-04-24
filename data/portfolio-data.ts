export type Language = "pt" | "en";

export type Skill = {
  name: string;
  level: 1 | 2 | 3 | 4 | 5;
};

export type SkillGroup = {
  key: "salesforce" | "frontend" | "tools";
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

export const portfolioData = {
  profile: {
    name: "Alex Oliveira",
    title: {
      pt: "Desenvolvedor Salesforce",
      en: "Salesforce Developer",
    },
    summary: {
      pt: "Eu desenvolvo solucoes Salesforce e produtos web com foco em performance, clareza tecnica e experiencia de negocio. Combino arquitetura robusta com design orientado a resultados.",
      en: "I build Salesforce solutions and web products with a focus on performance, technical clarity, and business-driven experience. I combine strong architecture with outcome-oriented design.",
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
  },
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
  skillGroups: [
    {
      key: "salesforce",
      title: {
        pt: "Salesforce",
        en: "Salesforce",
      },
      skills: [
        { name: "Apex", level: 5 },
        { name: "LWC", level: 5 },
        { name: "Flow", level: 4 },
        { name: "SOQL", level: 5 },
      ],
    },
    {
      key: "frontend",
      title: {
        pt: "Frontend",
        en: "Frontend",
      },
      skills: [
        { name: "React", level: 4 },
        { name: "Next.js", level: 4 },
        { name: "TypeScript", level: 4 },
        { name: "Tailwind", level: 5 },
      ],
    },
    {
      key: "tools",
      title: {
        pt: "Ferramentas",
        en: "Tools",
      },
      skills: [
        { name: "GitHub Actions", level: 4 },
        { name: "Jest", level: 3 },
        { name: "Figma", level: 4 },
        { name: "Postman", level: 4 },
      ],
    },
  ] as SkillGroup[],
  projects: [
    {
      id: "revops-console",
      name: "RevOps Console",
      image: "/projects/revops-console.svg",
      description: {
        pt: "Painel de operacoes comerciais com automacoes Salesforce e visao de KPIs em tempo real para equipes de revenue.",
        en: "Sales operations dashboard with Salesforce automations and real-time KPI visibility for revenue teams.",
      },
      tech: ["LWC", "Apex", "React", "Node.js"],
      projectUrl: "#",
      githubUrl: "#",
    },
    {
      id: "service-accelerator",
      name: "Service Accelerator",
      image: "/projects/service-accelerator.svg",
      description: {
        pt: "Portal de atendimento com base de conhecimento integrada, roteamento inteligente e experiencia omnichannel.",
        en: "Service portal with integrated knowledge base, smart routing, and omnichannel experience.",
      },
      tech: ["Experience Cloud", "Flow", "TypeScript", "Tailwind"],
      projectUrl: "#",
      githubUrl: "#",
    },
    {
      id: "partner-hub",
      name: "Partner Hub",
      image: "/projects/partner-hub.svg",
      description: {
        pt: "Ambiente digital para parceiros com onboarding guiado, trilhas de certificacao e dashboards executivos.",
        en: "Digital partner environment with guided onboarding, certification tracks, and executive dashboards.",
      },
      tech: ["Next.js", "Prisma", "Salesforce API", "Vercel"],
      projectUrl: "#",
      githubUrl: "#",
    },
  ] as Project[],
  whatsapp: {
    number: "5511999999999",
  },
};
