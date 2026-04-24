"use client";

import { useEffect, useMemo, useState } from "react";
import { FadeInSection } from "@/components/FadeInSection";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";
import { HeroSection } from "@/components/HeroSection";
import { ProjectsSection } from "@/components/ProjectsSection";
import { SkillsSection } from "@/components/SkillsSection";
import { type Language, portfolioUiText } from "@/data/portfolio-data";
import { dashboardApi } from "@/services/dashboardApi";
import { getData, saveData } from "@/services/localStorageService";
import type { Profile, Project as DashboardProject, Skill as DashboardSkill } from "@/types/dashboard";

function SectionDivider() {
  return (
    <div className="px-6 sm:px-10 lg:px-16" aria-hidden="true">
      <div className="mx-auto w-full max-w-6xl">
        <svg viewBox="0 0 1200 120" className="h-auto w-full text-slate-200" fill="none">
          <path
            d="M0 58C179 116 290 15 482 50C700 89 895 121 1200 34"
            stroke="currentColor"
            strokeWidth="1.6"
          />
        </svg>
      </div>
    </div>
  );
}

export default function Home() {
  const [language, setLanguage] = useState<Language>("pt");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [skills, setSkills] = useState<DashboardSkill[] | null>(null);
  const [projects, setProjects] = useState<DashboardProject[] | null>(null);

  useEffect(() => {
    let active = true;

    async function loadSections() {
      const cached = getData();
      const hasCachedData =
        Boolean(cached.profile?.name) || cached.skills.length > 0 || cached.projects.length > 0;

      if (hasCachedData) {
        if (!active) {
          return;
        }

        setProfile(cached.profile);
        setSkills(cached.skills);
        setProjects(cached.projects);
        return;
      }

      try {
        const [profileResponse, skillsResponse, projectsResponse] = await Promise.all([
          dashboardApi.getProfile(),
          dashboardApi.getSkills(),
          dashboardApi.getProjects(),
        ]);

        if (!active) {
          return;
        }

        setProfile(profileResponse);
        setSkills(skillsResponse);
        setProjects(projectsResponse);

        saveData({
          ...cached,
          profile: profileResponse,
          skills: skillsResponse,
          projects: projectsResponse,
          dirty: { profile: false, skills: false, projects: false },
          lastSyncedAt: new Date().toISOString(),
        });
      } catch {
        if (!active) {
          return;
        }

        setProfile(cached.profile);
        setSkills(cached.skills);
        setProjects(cached.projects);
      }
    }

    loadSections();

    return () => {
      active = false;
    };
  }, []);

  const publicProfile = useMemo(() => {
    const source = profile ?? {
      name: "",
      title: "",
      titleEn: "",
      bio: "",
      bioEn: "",
      profileImageUrl: "",
    };

    return {
      name: source.name || "",
      title: {
        pt: source.title || "",
        en: source.titleEn || source.title || "",
      },
      summary: {
        pt: source.bio || "",
        en: source.bioEn || source.bio || "",
      },
      imageUrl: source.profileImageUrl || "/profile.webp",
      cta: portfolioUiText.cta,
    };
  }, [profile]);

  const publicSkillGroups = useMemo(() => {
    const sourceSkills = Array.isArray(skills) ? skills : [];
    if (sourceSkills.length === 0) {
      return [];
    }

    const grouped = sourceSkills.reduce<Record<string, DashboardSkill[]>>((accumulator, skill) => {
      const key = (skill.category || "").trim() || "Other";
      accumulator[key] = accumulator[key] ? [...accumulator[key], skill] : [skill];
      return accumulator;
    }, {});

    return Object.entries(grouped).map(([category, items]) => ({
      key: category.toLowerCase().replace(/\s+/g, "-"),
      title: {
        pt: category,
        en: category,
      },
      skills: items.map((skill) => ({
        name: language === "en" ? skill.nameEn || skill.name : skill.name,
        level: (() => {
          const parsed = Number(skill.level);
          if (!Number.isNaN(parsed)) {
            return Math.max(1, Math.min(5, parsed)) as 1 | 2 | 3 | 4 | 5;
          }
          return 3;
        })(),
      })),
    }));
  }, [language, skills]);

  const publicProjects = useMemo(() => {
    const sourceProjects = Array.isArray(projects) ? projects : [];
    if (sourceProjects.length === 0) {
      return [];
    }

    return sourceProjects.map((project) => ({
      id: project.id,
      name: language === "en" ? project.nameEn || project.name : project.name,
      image: project.imageUrl || "/profile.webp",
      description: {
        pt: project.description,
        en: project.descriptionEn || project.description,
      },
      tech: project.techStack,
      projectUrl: project.projectUrl || "#",
      githubUrl: project.githubUrl || "#",
    }));
  }, [language, projects]);

  return (
    <div className="relative min-h-screen overflow-hidden bg-[radial-gradient(circle_at_10%_8%,rgba(0,21,64,0.12),transparent_28%),radial-gradient(circle_at_85%_35%,rgba(15,23,42,0.05),transparent_36%),linear-gradient(180deg,#f8fafc_0%,#f5f7fb_44%,#f8fafc_100%)]">
      <main className="pb-28">
        <FadeInSection>
          <HeroSection
            language={language}
            onLanguageChange={setLanguage}
            profile={publicProfile}
            languageLabel={portfolioUiText.labels.languageSwitcher}
          />
        </FadeInSection>

        <SectionDivider />

        <FadeInSection>
          <SkillsSection
            language={language}
            sectionTitle={portfolioUiText.labels.skillsSection[language]}
            groups={publicSkillGroups}
          />
        </FadeInSection>

        <SectionDivider />

        <FadeInSection>
          <ProjectsSection
            language={language}
            title={portfolioUiText.labels.projectsSection[language]}
            viewProjectLabel={portfolioUiText.labels.viewProject[language]}
            projects={publicProjects}
          />
        </FadeInSection>
      </main>

      {profile?.whatsappPhone ? (
        <FloatingWhatsApp
          language={language}
          phoneNumber={profile.whatsappPhone}
          sendLabel={portfolioUiText.labels.send[language]}
          placeholder={portfolioUiText.labels.whatsappPlaceholder[language]}
          defaultMessage={portfolioUiText.labels.whatsappIntro[language]}
        />
      ) : null}
    </div>
  );
}
