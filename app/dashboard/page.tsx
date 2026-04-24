"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { signOut } from "firebase/auth";
import { BriefcaseBusiness, FolderKanban, LogOut, Save, UserCircle2 } from "lucide-react";
import { auth } from "@/lib/firebase";
import { SignalBars } from "@/components/dashboard/SignalBars";
import { Toast } from "@/components/dashboard/Toast";
import { dashboardApi } from "@/services/dashboardApi";
import type { DashboardSection, Profile, Project, Skill } from "@/types/dashboard";

export default function DashboardPage() {
  const [activeSection, setActiveSection] = useState<DashboardSection>("profile");
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [profile, setProfile] = useState<Profile>({
    name: "",
    title: "",
    summary: "",
    imageUrl: "",
  });
  const [skills, setSkills] = useState<Skill[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);

  const [showSkillModal, setShowSkillModal] = useState(false);
  const [editingSkill, setEditingSkill] = useState<Skill | null>(null);
  const [skillForm, setSkillForm] = useState<Omit<Skill, "id">>({
    name: "",
    name_en: "",
    level: 3,
    category: "",
  });

  const [showProjectModal, setShowProjectModal] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [projectForm, setProjectForm] = useState<Omit<Project, "id">>({
    name: "",
    description: "",
    techStack: [],
    imageUrl: "",
    githubUrl: "",
    liveUrl: "",
  });

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingSkill, setSavingSkill] = useState(false);
  const [savingProject, setSavingProject] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      setIsLoading(true);
      try {
        const [profileResponse, skillsResponse, projectsResponse] = await Promise.all([
          dashboardApi.getProfile(),
          dashboardApi.getSkills(),
          dashboardApi.getProjects(),
        ]);

        if (!isMounted) {
          return;
        }

        setProfile(profileResponse);
        setSkills(skillsResponse);
        setProjects(projectsResponse);
      } catch {
        showToast("error", "Falha ao carregar dados do dashboard.");
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadData();

    return () => {
      isMounted = false;
    };
  }, []);

  function showToast(type: "success" | "error", message: string) {
    setToast({ type, message });
    setTimeout(() => setToast(null), 2500);
  }

  function openCreateSkillModal() {
    setEditingSkill(null);
    setSkillForm({ name: "", name_en: "", level: 3, category: "" });
    setShowSkillModal(true);
  }

  function openEditSkillModal(skill: Skill) {
    setEditingSkill(skill);
    setSkillForm({
      name: skill.name,
      name_en: skill.name_en,
      level: skill.level,
      category: skill.category,
    });
    setShowSkillModal(true);
  }

  function openCreateProjectModal() {
    setEditingProject(null);
    setProjectForm({
      name: "",
      description: "",
      techStack: [],
      imageUrl: "",
      githubUrl: "",
      liveUrl: "",
    });
    setShowProjectModal(true);
  }

  function openEditProjectModal(project: Project) {
    setEditingProject(project);
    setProjectForm({
      name: project.name,
      description: project.description,
      techStack: project.techStack,
      imageUrl: project.imageUrl,
      githubUrl: project.githubUrl,
      liveUrl: project.liveUrl,
    });
    setShowProjectModal(true);
  }

  const handleLogout = async () => {
    setIsLoggingOut(true);
    await signOut(auth);
    window.location.href = "/login";
  };

  const sections = useMemo(
    () => [
      { id: "profile" as const, label: "Profile", icon: UserCircle2 },
      { id: "skills" as const, label: "Skills", icon: BriefcaseBusiness },
      { id: "projects" as const, label: "Projects", icon: FolderKanban },
    ],
    []
  );

  const saveProfile = async () => {
    try {
      setSavingProfile(true);
      const updated = await dashboardApi.saveProfile(profile);
      setProfile(updated);
      showToast("success", "Perfil atualizado com sucesso.");
    } catch {
      showToast("error", "Nao foi possivel salvar o perfil.");
    } finally {
      setSavingProfile(false);
    }
  };

  const submitSkill = async () => {
    try {
      setSavingSkill(true);
      if (editingSkill) {
        const updated = await dashboardApi.updateSkill({ id: editingSkill.id, ...skillForm });
        setSkills((current) => current.map((skill) => (skill.id === editingSkill.id ? updated : skill)));
        showToast("success", "Skill atualizada.");
      } else {
        const newSkill: Skill = {
          id: `skill-${Date.now()}`,
          ...skillForm,
        };
        const created = await dashboardApi.createSkill(newSkill);
        setSkills((current) => [created, ...current]);
        showToast("success", "Skill criada com sucesso.");
      }
      setShowSkillModal(false);
    } catch {
      showToast("error", "Falha ao salvar skill.");
    } finally {
      setSavingSkill(false);
    }
  };

  const removeSkill = async (id: string) => {
    try {
      await dashboardApi.deleteSkill(id);
      setSkills((current) => current.filter((skill) => skill.id !== id));
      showToast("success", "Skill removida.");
    } catch {
      showToast("error", "Nao foi possivel remover a skill.");
    }
  };

  const submitProject = async () => {
    try {
      setSavingProject(true);
      if (editingProject) {
        const updated = await dashboardApi.updateProject({ id: editingProject.id, ...projectForm });
        setProjects((current) =>
          current.map((project) => (project.id === editingProject.id ? updated : project))
        );
        showToast("success", "Projeto atualizado.");
      } else {
        const newProject: Project = {
          id: `project-${Date.now()}`,
          ...projectForm,
        };
        const created = await dashboardApi.createProject(newProject);
        setProjects((current) => [created, ...current]);
        showToast("success", "Projeto criado.");
      }
      setShowProjectModal(false);
    } catch {
      showToast("error", "Falha ao salvar projeto.");
    } finally {
      setSavingProject(false);
    }
  };

  const removeProject = async (id: string) => {
    try {
      await dashboardApi.deleteProject(id);
      setProjects((current) => current.filter((project) => project.id !== id));
      showToast("success", "Projeto removido.");
    } catch {
      showToast("error", "Nao foi possivel remover o projeto.");
    }
  };

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
        <p className="text-sm font-medium text-slate-600">Carregando dashboard...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,#f8fafc_0%,#f5f7fb_48%,#f8fafc_100%)] px-6 py-8 sm:px-10">
      {toast ? <Toast type={toast.type} message={toast.message} /> : null}

      <div className="mx-auto grid w-full max-w-7xl gap-6 lg:grid-cols-[280px_1fr]">
        <aside className="h-fit rounded-3xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-300/40">
          <div className="mb-6 space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#001540]">Area Logada</p>
            <h1 className="text-2xl font-semibold text-slate-900">Dashboard</h1>
            <p className="text-sm text-slate-600">Gerencie portfolio e conteudo.</p>
          </div>

          <nav className="space-y-2">
            {sections.map((section) => {
              const Icon = section.icon;
              const active = activeSection === section.id;

              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => setActiveSection(section.id)}
                  className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold transition ${
                    active
                      ? "bg-[#001540] text-white"
                      : "text-slate-700 hover:bg-slate-100 hover:text-[#001540]"
                  }`}
                >
                  <Icon size={16} />
                  {section.label}
                </button>
              );
            })}
          </nav>

          <div className="mt-8 space-y-2">
            <Link href="/" className="block text-sm font-semibold text-[#001540] hover:text-[#0a2757]">
              Voltar ao portfolio
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 transition hover:text-[#001540] disabled:opacity-70"
            >
              <LogOut size={15} />
              {isLoggingOut ? "Saindo..." : "Sair"}
            </button>
          </div>
        </aside>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm shadow-slate-300/40">
          {activeSection === "profile" ? (
            <div className="space-y-6">
              <header>
                <h2 className="text-2xl font-semibold text-slate-900">Profile</h2>
                <p className="text-sm text-slate-600">Atualize seus dados principais do portfolio.</p>
              </header>

              <div className="grid gap-4 md:grid-cols-2">
                <label className="space-y-1">
                  <span className="text-sm font-medium text-slate-700">Name</span>
                  <input
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                    value={profile.name}
                    onChange={(event) => setProfile((current) => ({ ...current, name: event.target.value }))}
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-sm font-medium text-slate-700">Title</span>
                  <input
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                    value={profile.title}
                    onChange={(event) => setProfile((current) => ({ ...current, title: event.target.value }))}
                  />
                </label>
              </div>

              <label className="space-y-1 block">
                <span className="text-sm font-medium text-slate-700">Summary</span>
                <textarea
                  rows={4}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                  value={profile.summary}
                  onChange={(event) => setProfile((current) => ({ ...current, summary: event.target.value }))}
                />
              </label>

              <label className="space-y-1 block">
                <span className="text-sm font-medium text-slate-700">Profile image URL</span>
                <input
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                  value={profile.imageUrl}
                  onChange={(event) => setProfile((current) => ({ ...current, imageUrl: event.target.value }))}
                />
              </label>

              <button
                type="button"
                onClick={saveProfile}
                disabled={savingProfile}
                className="inline-flex items-center gap-2 rounded-xl bg-[#001540] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0a2757] disabled:opacity-70"
              >
                <Save size={16} />
                {savingProfile ? "Salvando..." : "Salvar perfil"}
              </button>
            </div>
          ) : null}

          {activeSection === "skills" ? (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-semibold text-slate-900">Skills</h2>
                  <p className="text-sm text-slate-600">CRUD completo de skills com nivel e categoria.</p>
                </div>
                <button
                  type="button"
                  onClick={openCreateSkillModal}
                  className="rounded-xl bg-[#001540] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0a2757]"
                >
                  Add Skill
                </button>
              </div>

              <div className="space-y-3">
                {skills.map((skill) => (
                  <article
                    key={skill.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-slate-900">
                        {skill.name} / {skill.name_en}
                      </p>
                      <p className="text-xs text-slate-500">{skill.category}</p>
                    </div>

                    <SignalBars level={skill.level} />

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => openEditSkillModal(skill)}
                        className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-[#001540] hover:text-[#001540]"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSkill(skill.id)}
                        className="rounded-lg border border-red-300 px-3 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ) : null}

          {activeSection === "projects" ? (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-semibold text-slate-900">Projects</h2>
                  <p className="text-sm text-slate-600">Gerencie cards e links dos projetos.</p>
                </div>
                <button
                  type="button"
                  onClick={openCreateProjectModal}
                  className="rounded-xl bg-[#001540] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0a2757]"
                >
                  Add Project
                </button>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {projects.map((project) => (
                  <article key={project.id} className="rounded-xl border border-slate-200 p-4">
                    <h3 className="text-lg font-semibold text-slate-900">{project.name}</h3>
                    <p className="mt-1 text-sm text-slate-600">{project.description}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {project.techStack.map((tech) => (
                        <span
                          key={`${project.id}-${tech}`}
                          className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>

                    <div className="mt-4 flex gap-2">
                      <button
                        type="button"
                        onClick={() => openEditProjectModal(project)}
                        className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-[#001540] hover:text-[#001540]"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => removeProject(project.id)}
                        className="rounded-lg border border-red-300 px-3 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      </div>

      {showSkillModal ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/35 px-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-slate-900">
              {editingSkill ? "Edit Skill" : "Add Skill"}
            </h3>
            <div className="mt-4 space-y-3">
              <input
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                placeholder="Name (PT)"
                value={skillForm.name}
                onChange={(event) => setSkillForm((current) => ({ ...current, name: event.target.value }))}
              />
              <input
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                placeholder="Name (EN)"
                value={skillForm.name_en}
                onChange={(event) => setSkillForm((current) => ({ ...current, name_en: event.target.value }))}
              />
              <input
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                placeholder="Category"
                value={skillForm.category}
                onChange={(event) => setSkillForm((current) => ({ ...current, category: event.target.value }))}
              />
              <label className="block space-y-1">
                <span className="text-sm text-slate-600">Level (1-5)</span>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={skillForm.level}
                  onChange={(event) =>
                    setSkillForm((current) => ({
                      ...current,
                      level: Math.max(1, Math.min(5, Number(event.target.value || 1))) as Skill["level"],
                    }))
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                />
              </label>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowSkillModal(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={submitSkill}
                disabled={savingSkill}
                className="rounded-lg bg-[#001540] px-4 py-2 text-sm font-semibold text-white disabled:opacity-70"
              >
                {savingSkill ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {showProjectModal ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/35 px-4">
          <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-slate-900">
              {editingProject ? "Edit Project" : "Add Project"}
            </h3>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <input
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                placeholder="Name"
                value={projectForm.name}
                onChange={(event) => setProjectForm((current) => ({ ...current, name: event.target.value }))}
              />
              <input
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                placeholder="Image URL"
                value={projectForm.imageUrl}
                onChange={(event) => setProjectForm((current) => ({ ...current, imageUrl: event.target.value }))}
              />
              <input
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                placeholder="GitHub URL"
                value={projectForm.githubUrl}
                onChange={(event) => setProjectForm((current) => ({ ...current, githubUrl: event.target.value }))}
              />
              <input
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                placeholder="Live URL"
                value={projectForm.liveUrl}
                onChange={(event) => setProjectForm((current) => ({ ...current, liveUrl: event.target.value }))}
              />
              <textarea
                rows={3}
                className="md:col-span-2 rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                placeholder="Description"
                value={projectForm.description}
                onChange={(event) =>
                  setProjectForm((current) => ({ ...current, description: event.target.value }))
                }
              />
              <input
                className="md:col-span-2 rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                placeholder="Tech stack (comma separated)"
                value={projectForm.techStack.join(", ")}
                onChange={(event) =>
                  setProjectForm((current) => ({
                    ...current,
                    techStack: event.target.value
                      .split(",")
                      .map((item) => item.trim())
                      .filter(Boolean),
                  }))
                }
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowProjectModal(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={submitProject}
                disabled={savingProject}
                className="rounded-lg bg-[#001540] px-4 py-2 text-sm font-semibold text-white disabled:opacity-70"
              >
                {savingProject ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
