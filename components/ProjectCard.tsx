import Image from "next/image";
import { ArrowUpRight, GitFork } from "lucide-react";
import type { Language, Project } from "@/data/portfolio-data";

type ProjectCardProps = {
  project: Project;
  language: Language;
  viewProjectLabel: string;
};

export function ProjectCard({ project, language, viewProjectLabel }: ProjectCardProps) {
  return (
    <article className="group overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-200/70 transition duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-slate-300/60">
      <div className="overflow-hidden border-b border-slate-100">
        <Image
          src={project.image}
          alt={`${project.name} preview`}
          width={1200}
          height={800}
          className="h-52 w-full object-cover transition duration-500 group-hover:scale-105"
        />
      </div>

      <div className="space-y-5 p-6">
        <div className="space-y-2">
          <h3 className="text-xl font-semibold text-slate-900">{project.name}</h3>
          <p className="text-sm leading-7 text-slate-600">{project.description[language]}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {project.tech.map((tech) => (
            <span
              key={`${project.id}-${tech}`}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-600"
            >
              {tech}
            </span>
          ))}
        </div>

        <div className="flex flex-wrap gap-3">
          <a
            href={project.projectUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition duration-300 hover:bg-slate-700"
          >
            {viewProjectLabel}
            <ArrowUpRight size={15} />
          </a>
          <a
            href={project.githubUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition duration-300 hover:border-[#001540] hover:text-[#001540]"
          >
            GitHub
            <GitFork size={15} />
          </a>
        </div>
      </div>
    </article>
  );
}
