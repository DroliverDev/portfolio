export type DashboardSection = "profile" | "skills" | "projects";

export type Profile = {
  name: string;
  title: string;
  summary: string;
  imageUrl: string;
};

export type Skill = {
  id: string;
  name: string;
  name_en: string;
  level: 1 | 2 | 3 | 4 | 5;
  category: string;
};

export type Project = {
  id: string;
  name: string;
  description: string;
  techStack: string[];
  imageUrl: string;
  githubUrl: string;
  liveUrl: string;
};

export type DashboardData = {
  profile: Profile;
  skills: Skill[];
  projects: Project[];
};
