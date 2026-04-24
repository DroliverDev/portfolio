import { FolderKanban } from "lucide-react";
import { ProjectCard } from "@/components/ProjectCard";
import type { Language, Project } from "@/data/portfolio-data";

type ProjectsSectionProps = {
  language: Language;
  title: string;
  viewProjectLabel: string;
  projects: Project[];
};

export function ProjectsSection({
  language,
  title,
  viewProjectLabel,
  projects,
}: ProjectsSectionProps) {
  return (
    <section id="projects" className="px-6 py-20 sm:px-10 lg:px-16">
      <div className="mx-auto w-full max-w-6xl space-y-10">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-slate-200 text-slate-700">
            <FolderKanban size={18} />
          </span>
          <h2 className="text-3xl font-semibold text-slate-900 sm:text-4xl">{title}</h2>
        </div>

        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              language={language}
              viewProjectLabel={viewProjectLabel}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
