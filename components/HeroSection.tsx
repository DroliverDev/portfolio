import Image from "next/image";
import { ArrowDownRight, Languages, Mail } from "lucide-react";
import type { Language } from "@/data/portfolio-data";

type HeroSectionProps = {
  language: Language;
  onLanguageChange: (language: Language) => void;
  profile: {
    name: string;
    title: Record<Language, string>;
    summary: Record<Language, string>;
    imageUrl?: string;
    cta: {
      viewProjects: Record<Language, string>;
      contact: Record<Language, string>;
    };
  };
  languageLabel: Record<Language, string>;
};

export function HeroSection({
  language,
  onLanguageChange,
  profile,
  languageLabel,
}: HeroSectionProps) {
  return (
    <section className="relative overflow-hidden px-6 pb-20 pt-8 sm:px-10 lg:px-16">
      <div className="absolute inset-x-0 -top-32 -z-10 h-64 bg-gradient-to-br from-[#e8f0f7]/40 via-slate-100 to-transparent blur-3xl" />
      <div className="mx-auto grid w-full max-w-6xl gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/70 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-600 backdrop-blur">
              <span className="h-2 w-2 rounded-full bg-[#001540]" />
              Salesforce + Frontend
            </span>
            <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white p-1">
              <span className="inline-flex items-center gap-1 px-2 text-xs font-semibold text-slate-500">
                <Languages size={14} />
                {languageLabel[language]}
              </span>
              <button
                type="button"
                onClick={() => onLanguageChange("pt")}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  language === "pt"
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                PT
              </button>
              <button
                type="button"
                onClick={() => onLanguageChange("en")}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  language === "en"
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                EN
              </button>
            </div>
          </div>

          <div className="space-y-6">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#001540]">
              {profile.title[language]}
            </p>
            <h1 className="max-w-2xl text-4xl font-semibold leading-tight text-slate-900 sm:text-5xl lg:text-6xl">
              {profile.name}
            </h1>
            <p className="max-w-2xl text-base leading-8 text-slate-600 sm:text-lg">
              {profile.summary[language]}
            </p>
          </div>

          <div className="flex flex-wrap gap-4">
            <a
              href="#projects"
              className="group inline-flex items-center gap-2 rounded-full bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-sm transition duration-300 hover:bg-slate-700"
            >
              {profile.cta.viewProjects[language]}
              <ArrowDownRight
                size={16}
                className="transition group-hover:translate-y-0.5 group-hover:translate-x-0.5"
              />
            </a>
            <a
              href="#contact"
              className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 shadow-sm transition duration-300 hover:border-[#001540] hover:text-[#001540]"
            >
              <Mail size={16} />
              {profile.cta.contact[language]}
            </a>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-sm">
          <div className="absolute inset-0 -z-10 translate-x-5 translate-y-5 rounded-[2.25rem] bg-gradient-to-br from-[#e8f0f7]/70 to-slate-200/50 blur-sm" />
          <div className="relative overflow-hidden rounded-[2.25rem] border border-white/70 bg-white p-3 shadow-xl shadow-slate-300/40">
            <Image
              src={profile.imageUrl || "/profile.webp"}
              alt="Profile photo"
              width={520}
              height={520}
              className="h-auto w-full rounded-[1.8rem] object-cover"
              priority
            />
          </div>
        </div>
      </div>
    </section>
  );
}
