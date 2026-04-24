"use client";

import { useState } from "react";
import { FadeInSection } from "@/components/FadeInSection";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";
import { HeroSection } from "@/components/HeroSection";
import { ProjectsSection } from "@/components/ProjectsSection";
import { SkillsSection } from "@/components/SkillsSection";
import { type Language, portfolioData } from "@/data/portfolio-data";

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

  return (
    <div className="relative min-h-screen overflow-hidden bg-[radial-gradient(circle_at_10%_8%,rgba(0,21,64,0.12),transparent_28%),radial-gradient(circle_at_85%_35%,rgba(15,23,42,0.05),transparent_36%),linear-gradient(180deg,#f8fafc_0%,#f5f7fb_44%,#f8fafc_100%)]">
      <main className="pb-28">
        <FadeInSection>
          <HeroSection
            language={language}
            onLanguageChange={setLanguage}
            profile={portfolioData.profile}
            languageLabel={portfolioData.labels.languageSwitcher}
          />
        </FadeInSection>

        <SectionDivider />

        <FadeInSection>
          <SkillsSection
            language={language}
            sectionTitle={portfolioData.labels.skillsSection[language]}
            groups={portfolioData.skillGroups}
          />
        </FadeInSection>

        <SectionDivider />

        <FadeInSection>
          <ProjectsSection
            language={language}
            title={portfolioData.labels.projectsSection[language]}
            viewProjectLabel={portfolioData.labels.viewProject[language]}
            projects={portfolioData.projects}
          />
        </FadeInSection>
      </main>

      <FloatingWhatsApp
        language={language}
        phoneNumber={portfolioData.whatsapp.number}
        sendLabel={portfolioData.labels.send[language]}
        placeholder={portfolioData.labels.whatsappPlaceholder[language]}
        defaultMessage={portfolioData.labels.whatsappIntro[language]}
      />
    </div>
  );
}
