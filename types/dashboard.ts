export type DashboardSection = "profile" | "skills" | "projects";

export type Profile = {
  id: string;
  name: string;
  title: string;
  titleEn: string;
  bio: string;
  bioEn: string;
  profileImageUrl: string;
  linkedInUrl: string;
  githubUrl: string;
  trailheadUrl: string;
  email: string;
  phone: string;
  whatsappPhone: string;
  yearsExperience: number;
  location: string;
};

export type Skill = {
  id: string;
  name: string;
  nameEn: string;
  level: string;
  category: string;
  profileId: string;
  displayOrder: number;
};

export type Project = {
  id: string;
  name: string;
  nameEn: string;
  description: string;
  descriptionEn: string;
  shortDescription: string;
  shortDescriptionEn: string;
  slug: string;
  architectureNotes: string;
  techStack: string[];
  imageUrl: string;
  githubUrl: string;
  projectUrl: string;
  isFeatured: boolean;
  profileId: string;
};

export type DashboardData = {
  profile: Profile;
  skills: Skill[];
  projects: Project[];
};
