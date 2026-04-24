import { BriefcaseBusiness } from "lucide-react";
import { SkillBar } from "@/components/SkillBar";
import type { Language, SkillGroup } from "@/data/portfolio-data";

type SkillsSectionProps = {
  language: Language;
  sectionTitle: string;
  groups: SkillGroup[];
};

export function SkillsSection({ language, sectionTitle, groups }: SkillsSectionProps) {
  return (
    <section id="skills" className="px-6 py-20 sm:px-10 lg:px-16">
      <div className="mx-auto w-full max-w-6xl space-y-10">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#e8f0f7] text-[#001540]">
            <BriefcaseBusiness size={18} />
          </span>
          <h2 className="text-3xl font-semibold text-slate-900 sm:text-4xl">{sectionTitle}</h2>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {groups.map((group) => (
            <article
              key={group.key}
              className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm shadow-slate-200/60"
            >
              <h3 className="mb-5 text-lg font-semibold text-slate-800">{group.title[language]}</h3>
              <div className="space-y-3">
                {group.skills.map((skill) => (
                  <SkillBar key={`${group.key}-${skill.name}`} name={skill.name} level={skill.level} />
                ))}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
