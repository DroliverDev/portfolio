"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { signOut } from "firebase/auth";
import {
  BriefcaseBusiness,
  FolderKanban,
  LoaderCircle,
  LogOut,
  RefreshCcw,
  Save,
  ShieldCheck,
  UserCircle2,
} from "lucide-react";
import { auth } from "@/lib/firebase";
import { SignalBars } from "@/components/dashboard/SignalBars";
import { Toast } from "@/components/dashboard/Toast";
import { dashboardApi } from "@/services/dashboardApi";
import {
  clearDirty,
  getData,
  saveData,
  updateSection,
} from "@/services/localStorageService";
import { syncAll } from "@/services/syncService";
import type { DashboardSection, Profile, Project, Skill } from "@/types/dashboard";

type DirtyFlags = {
  profile: boolean;
  skills: boolean;
  projects: boolean;
};

export default function DashboardPage() {
  const [activeSection, setActiveSection] = useState<DashboardSection>("profile");
  const [language, setLanguage] = useState<"pt" | "en">("pt");
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isConnectingSalesforce, setIsConnectingSalesforce] = useState(false);

  const [profile, setProfile] = useState<Profile>({
    id: "",
    name: "",
    title: "",
    titleEn: "",
    bio: "",
    bioEn: "",
    profileImageUrl: "",
    linkedInUrl: "",
    githubUrl: "",
    trailheadUrl: "",
    email: "",
    phone: "",
    whatsappPhone: "",
    yearsExperience: 0,
    location: "",
  });
  const [skills, setSkills] = useState<Skill[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [dirty, setDirty] = useState<DirtyFlags>({ profile: false, skills: false, projects: false });
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  const [showSkillModal, setShowSkillModal] = useState(false);
  const [editingSkill, setEditingSkill] = useState<Skill | null>(null);
  const [skillForm, setSkillForm] = useState<Omit<Skill, "id">>({
    name: "",
    nameEn: "",
    level: "3",
    category: "",
    profileId: "",
    displayOrder: 0,
  });

  const [showProjectModal, setShowProjectModal] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [projectForm, setProjectForm] = useState<Omit<Project, "id">>({
    name: "",
    nameEn: "",
    description: "",
    descriptionEn: "",
    shortDescription: "",
    shortDescriptionEn: "",
    slug: "",
    architectureNotes: "",
    techStack: [],
    imageUrl: "",
    githubUrl: "",
    projectUrl: "",
    isFeatured: false,
    profileId: "",
  });

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingSkill, setSavingSkill] = useState(false);
  const [savingProject, setSavingProject] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

  function showToast(type: "success" | "error", message: string) {
    setToast({ type, message });
    setTimeout(() => setToast(null), 2500);
  }

  function toBarsLevel(level: string) {
    const normalized = String(level).trim().toLowerCase();
    const map: Record<string, number> = {
      beginner: 1,
      basic: 2,
      intermediate: 3,
      advanced: 4,
      expert: 5,
      junior: 2,
      pleno: 3,
      senior: 4,
    };

    if (map[normalized]) {
      return map[normalized];
    }

    const parsed = Number(normalized);
    if (!Number.isNaN(parsed)) {
      return Math.max(1, Math.min(5, parsed));
    }

    return 3;
  }

  function hydrateFromStorage() {
    const local = getData();
    setProfile(local.profile);
    setSkills(local.skills);
    setProjects(local.projects);
    setDirty(local.dirty as DirtyFlags);
    setLastSyncedAt(local.lastSyncedAt);
  }

  function persistWholeState(next: {
    profile: Profile;
    skills: Skill[];
    projects: Project[];
    dirty: DirtyFlags;
    lastSyncedAt: string | null;
  }) {
    const saved = saveData(next);
    setProfile(saved.profile);
    setSkills(saved.skills);
    setProjects(saved.projects);
    setDirty(saved.dirty as DirtyFlags);
    setLastSyncedAt(saved.lastSyncedAt);
  }

  function updateProfileField<K extends keyof Profile>(field: K, value: Profile[K]) {
    const nextProfile = { ...profile, [field]: value };
    const next = updateSection("profile", nextProfile);

    setProfile(nextProfile);
    setDirty(next.dirty as DirtyFlags);
  }

  useEffect(() => {
    let active = true;

    async function load() {
      hydrateFromStorage();
      setIsLoading(false);

      const cached = getData();
      const hasCachedData =
        Boolean(cached.profile.name) || cached.skills.length > 0 || cached.projects.length > 0;

      if (hasCachedData) {
        return;
      }

      try {
        const [remoteProfile, remoteSkills, remoteProjects] = await Promise.all([
          dashboardApi.getProfile(),
          dashboardApi.getSkills(),
          dashboardApi.getProjects(),
        ]);

        if (!active) {
          return;
        }

        persistWholeState({
          profile: remoteProfile,
          skills: remoteSkills,
          projects: remoteProjects,
          dirty: { profile: false, skills: false, projects: false },
          lastSyncedAt: new Date().toISOString(),
        });
      } catch {
        showToast("error", "Modo offline ativo. Usando dados locais.");
      }
    }

    load();

    return () => {
      active = false;
    };
  }, []);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    await signOut(auth);
    window.location.href = "/login";
  };

  const sections = useMemo(
    () => [
      { id: "profile" as const, label: "Profile", icon: UserCircle2, dirty: dirty.profile },
      { id: "skills" as const, label: "Skills", icon: BriefcaseBusiness, dirty: dirty.skills },
      { id: "projects" as const, label: "Projects", icon: FolderKanban, dirty: dirty.projects },
    ],
    [dirty.profile, dirty.projects, dirty.skills]
  );

  const dirtyCount = Number(dirty.profile) + Number(dirty.skills) + Number(dirty.projects);

  const lastSyncedLabel = useMemo(() => {
    if (!lastSyncedAt) {
      return "Last synced: never";
    }

    const diffMs = Date.now() - new Date(lastSyncedAt).getTime();
    const minutes = Math.floor(diffMs / 60000);

    if (minutes < 1) {
      return "Last synced: just now";
    }
    if (minutes < 60) {
      return `Last synced: ${minutes} minute${minutes === 1 ? "" : "s"} ago`;
    }

    const hours = Math.floor(minutes / 60);
    return `Last synced: ${hours} hour${hours === 1 ? "" : "s"} ago`;
  }, [lastSyncedAt]);

  const handleManualSync = async () => {
    if (isSyncing) {
      return;
    }

    try {
      setIsSyncing(true);
      const result = await syncAll();
      setDirty(result.state.dirty as DirtyFlags);
      setLastSyncedAt(result.state.lastSyncedAt);

      showToast("success", `Dados atualizados do Salesforce: ${result.updatedSections.join(", ")}.`);
    } catch {
      showToast("error", "Falha de sincronizacao. Alteracoes locais foram mantidas.");
      hydrateFromStorage();
    } finally {
      setIsSyncing(false);
    }
  };

  const handleConnectSalesforce = async () => {
    if (isConnectingSalesforce) {
      return;
    }

    setIsConnectingSalesforce(true);

    try {
      const status = await dashboardApi.getAuthStatus();
      if (status.authenticated) {
        showToast("success", "Salesforce ja esta conectado.");
        setIsConnectingSalesforce(false);
        return;
      }
    } catch (error) {
      console.error("Failed to check auth status:", error);
    }

    const loginUrl =
      process.env.NEXT_PUBLIC_SALESFORCE_LOGIN_URL ||
      "https://us-central1-ict-digital.cloudfunctions.net/authLogin";
    window.location.href = loginUrl;
  };

  const saveProfileChanges = async () => {
    try {
      setSavingProfile(true);
      await dashboardApi.saveProfile(profile);
      const next = saveData({ ...clearDirty("profile"), lastSyncedAt: new Date().toISOString() });
      setDirty(next.dirty as DirtyFlags);
      setLastSyncedAt(next.lastSyncedAt);
      showToast("success", "Perfil salvo no Salesforce.");
    } catch {
      showToast("error", "Falha ao salvar perfil. Tente novamente.");
    } finally {
      setSavingProfile(false);
    }
  };

  function openCreateSkillModal() {
    setEditingSkill(null);
    setSkillForm({ name: "", nameEn: "", level: "3", category: "", profileId: "", displayOrder: 0 });
    setShowSkillModal(true);
  }

  function openEditSkillModal(skill: Skill) {
    setEditingSkill(skill);
    setSkillForm({
      name: skill.name,
      nameEn: skill.nameEn,
      level: skill.level,
      category: skill.category,
      profileId: skill.profileId,
      displayOrder: skill.displayOrder,
    });
    setShowSkillModal(true);
  }

  const submitSkill = async () => {
    try {
      setSavingSkill(true);
      const nextSkill: Skill = editingSkill
        ? { ...editingSkill, ...skillForm }
        : { id: `skill-${Date.now()}`, ...skillForm };

      if (editingSkill) {
        await dashboardApi.updateSkill(nextSkill);
      } else {
        await dashboardApi.createSkill(nextSkill);
      }

      const nextSkills = editingSkill
        ? skills.map((item) => (item.id === editingSkill.id ? nextSkill : item))
        : [nextSkill, ...skills];

      const next = saveData({ ...updateSection("skills", nextSkills), ...clearDirty("skills"), lastSyncedAt: new Date().toISOString() });
      setSkills(nextSkills);
      setDirty(next.dirty as DirtyFlags);
      setLastSyncedAt(next.lastSyncedAt);
      setShowSkillModal(false);
      showToast("success", editingSkill ? "Skill atualizada." : "Skill criada.");
    } catch {
      showToast("error", "Falha ao salvar skill. Tente novamente.");
    } finally {
      setSavingSkill(false);
    }
  };

  const removeSkill = async (id: string) => {
    try {
      await dashboardApi.deleteSkill(id);
      const nextSkills = skills.filter((skill) => skill.id !== id);
      const next = saveData({ ...updateSection("skills", nextSkills), ...clearDirty("skills"), lastSyncedAt: new Date().toISOString() });
      setSkills(nextSkills);
      setDirty(next.dirty as DirtyFlags);
      setLastSyncedAt(next.lastSyncedAt);
      showToast("success", "Skill removida.");
    } catch {
      showToast("error", "Falha ao remover skill. Tente novamente.");
    }
  };

  function openCreateProjectModal() {
    setEditingProject(null);
    setProjectForm({
      name: "",
      nameEn: "",
      description: "",
      descriptionEn: "",
      shortDescription: "",
      shortDescriptionEn: "",
      slug: "",
      architectureNotes: "",
      techStack: [],
      imageUrl: "",
      githubUrl: "",
      projectUrl: "",
      isFeatured: false,
      profileId: "",
    });
    setShowProjectModal(true);
  }

  function openEditProjectModal(project: Project) {
    setEditingProject(project);
    setProjectForm({
      name: project.name,
      nameEn: project.nameEn,
      description: project.description,
      descriptionEn: project.descriptionEn,
      shortDescription: project.shortDescription,
      shortDescriptionEn: project.shortDescriptionEn,
      slug: project.slug,
      architectureNotes: project.architectureNotes,
      techStack: project.techStack,
      imageUrl: project.imageUrl,
      githubUrl: project.githubUrl,
      projectUrl: project.projectUrl,
      isFeatured: project.isFeatured,
      profileId: project.profileId,
    });
    setShowProjectModal(true);
  }

  const submitProject = async () => {
    try {
      setSavingProject(true);
      const nextProject: Project = editingProject
        ? { ...editingProject, ...projectForm }
        : { id: `project-${Date.now()}`, ...projectForm };

      if (editingProject) {
        await dashboardApi.updateProject(nextProject);
      } else {
        await dashboardApi.createProject(nextProject);
      }

      const nextProjects = editingProject
        ? projects.map((item) => (item.id === editingProject.id ? nextProject : item))
        : [nextProject, ...projects];

      const next = saveData({ ...updateSection("projects", nextProjects), ...clearDirty("projects"), lastSyncedAt: new Date().toISOString() });
      setProjects(nextProjects);
      setDirty(next.dirty as DirtyFlags);
      setLastSyncedAt(next.lastSyncedAt);
      setShowProjectModal(false);
      showToast("success", editingProject ? "Projeto atualizado." : "Projeto criado.");
    } catch {
      showToast("error", "Falha ao salvar projeto. Tente novamente.");
    } finally {
      setSavingProject(false);
    }
  };

  const removeProject = async (id: string) => {
    try {
      await dashboardApi.deleteProject(id);
      const nextProjects = projects.filter((project) => project.id !== id);
      const next = saveData({ ...updateSection("projects", nextProjects), ...clearDirty("projects"), lastSyncedAt: new Date().toISOString() });
      setProjects(nextProjects);
      setDirty(next.dirty as DirtyFlags);
      setLastSyncedAt(next.lastSyncedAt);
      showToast("success", "Projeto removido.");
    } catch {
      showToast("error", "Falha ao remover projeto. Tente novamente.");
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
          <div className="mb-5 space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#001540]">Area Logada</p>
            <h1 className="text-2xl font-semibold text-slate-900">Dashboard</h1>
            <p className="text-sm text-slate-600">Modo offline-first com sincronizacao manual.</p>
            <div className="mt-2 inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
              <button
                type="button"
                onClick={() => setLanguage("pt")}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                  language === "pt" ? "bg-white text-[#001540] shadow-sm" : "text-slate-500 hover:text-slate-700"
                }`}
              >
                PT
              </button>
              <button
                type="button"
                onClick={() => setLanguage("en")}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                  language === "en" ? "bg-white text-[#001540] shadow-sm" : "text-slate-500 hover:text-slate-700"
                }`}
              >
                EN
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={handleManualSync}
            disabled={isSyncing}
            className="mb-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#001540] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0a2757] disabled:opacity-70"
          >
            {isSyncing ? <LoaderCircle size={15} className="animate-spin" /> : <RefreshCcw size={15} />}
            {isSyncing ? "Sincronizando..." : "Sync with Salesforce"}
          </button>

          <p className="text-xs font-medium text-slate-600">{lastSyncedLabel}</p>
          <p className="mt-1 text-xs font-medium text-slate-600">
            {dirtyCount > 0 ? `${dirtyCount} secoes com alteracoes pendentes` : "Sem alteracoes pendentes"}
          </p>

          <button
            type="button"
            onClick={handleConnectSalesforce}
            disabled={isConnectingSalesforce}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-[#001540] hover:text-[#001540]"
          >
            <ShieldCheck size={15} />
            {isConnectingSalesforce ? "Verificando..." : "Conectar Salesforce"}
          </button>

          <nav className="mt-4 space-y-2">
            {sections.map((section) => {
              const Icon = section.icon;
              const active = activeSection === section.id;

              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => setActiveSection(section.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-semibold transition ${
                    active
                      ? "bg-[#001540] text-white"
                      : "text-slate-700 hover:bg-slate-100 hover:text-[#001540]"
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Icon size={16} />
                    {section.label}
                  </span>
                  {section.dirty ? (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                      dirty
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          <div className="mt-7 space-y-2">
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
                <p className="text-sm text-slate-600">Edite localmente e sincronize quando quiser.</p>
              </header>

              <div className="grid gap-4 md:grid-cols-2">
                <label className="space-y-1">
                  <span className="text-sm font-medium text-slate-700">Name</span>
                  <input
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                    value={profile.name}
                    onChange={(event) => updateProfileField("name", event.target.value)}
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-sm font-medium text-slate-700">Title</span>
                  <input
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                    value={profile.title}
                    onChange={(event) => updateProfileField("title", event.target.value)}
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-sm font-medium text-slate-700">Title (EN)</span>
                  <input
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                    value={profile.titleEn}
                    onChange={(event) => updateProfileField("titleEn", event.target.value)}
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-sm font-medium text-slate-700">Location</span>
                  <input
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                    value={profile.location}
                    onChange={(event) => updateProfileField("location", event.target.value)}
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-sm font-medium text-slate-700">Bio (PT)</span>
                <textarea
                  rows={4}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                  value={profile.bio}
                  onChange={(event) => updateProfileField("bio", event.target.value)}
                />
              </label>

              <label className="block space-y-1">
                <span className="text-sm font-medium text-slate-700">Bio (EN)</span>
                <textarea
                  rows={4}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                  value={profile.bioEn}
                  onChange={(event) => updateProfileField("bioEn", event.target.value)}
                />
              </label>

              <div className="grid gap-4 md:grid-cols-2">
                <label className="space-y-1">
                  <span className="text-sm font-medium text-slate-700">Profile image URL</span>
                  <input
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                    value={profile.profileImageUrl}
                    onChange={(event) => updateProfileField("profileImageUrl", event.target.value)}
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-sm font-medium text-slate-700">Years experience</span>
                  <input
                    type="number"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                    value={profile.yearsExperience}
                    onChange={(event) =>
                      updateProfileField("yearsExperience", Number(event.target.value || 0))
                    }
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-sm font-medium text-slate-700">Email</span>
                  <input
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                    value={profile.email}
                    onChange={(event) => updateProfileField("email", event.target.value)}
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-sm font-medium text-slate-700">Phone</span>
                  <input
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                    value={profile.phone}
                    onChange={(event) => updateProfileField("phone", event.target.value)}
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-sm font-medium text-slate-700">WhatsApp</span>
                  <input
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                    value={profile.whatsappPhone}
                    onChange={(event) => updateProfileField("whatsappPhone", event.target.value)}
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-sm font-medium text-slate-700">LinkedIn URL</span>
                  <input
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                    value={profile.linkedInUrl}
                    onChange={(event) => updateProfileField("linkedInUrl", event.target.value)}
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-sm font-medium text-slate-700">GitHub URL</span>
                  <input
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                    value={profile.githubUrl}
                    onChange={(event) => updateProfileField("githubUrl", event.target.value)}
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-sm font-medium text-slate-700">Trailhead URL</span>
                  <input
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                    value={profile.trailheadUrl}
                    onChange={(event) => updateProfileField("trailheadUrl", event.target.value)}
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-sm font-medium text-slate-700">Profile ID</span>
                <input
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                  value={profile.id}
                  onChange={(event) => updateProfileField("id", event.target.value)}
                />
              </label>

              <button
                type="button"
                onClick={saveProfileChanges}
                disabled={savingProfile}
                className="inline-flex items-center gap-2 rounded-xl bg-[#001540] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0a2757] disabled:opacity-70"
              >
                <Save size={16} />
                {savingProfile ? "Sincronizando..." : "Save + Sync Profile"}
              </button>
            </div>
          ) : null}

          {activeSection === "skills" ? (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-semibold text-slate-900">Skills</h2>
                  <p className="text-sm text-slate-600">CRUD local com sincronizacao por operacao.</p>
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
                        {language === "en" ? skill.nameEn || skill.name : skill.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {skill.category} • order {skill.displayOrder}
                      </p>
                    </div>

                    <SignalBars level={toBarsLevel(skill.level)} />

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
                  <p className="text-sm text-slate-600">CRUD local com fallback offline.</p>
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
                    <h3 className="text-lg font-semibold text-slate-900">
                      {language === "en" ? project.nameEn || project.name : project.name}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">
                      {language === "en" ? project.shortDescriptionEn || project.shortDescription : project.shortDescription}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">slug: {project.slug}</p>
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
                value={skillForm.nameEn}
                onChange={(event) => setSkillForm((current) => ({ ...current, nameEn: event.target.value }))}
              />
              <input
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                placeholder="Category"
                value={skillForm.category}
                onChange={(event) => setSkillForm((current) => ({ ...current, category: event.target.value }))}
              />
              <label className="block space-y-1">
                <span className="text-sm text-slate-600">Level (text or 1-5)</span>
                <input
                  value={skillForm.level}
                  onChange={(event) =>
                    setSkillForm((current) => ({
                      ...current,
                      level: event.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-sm text-slate-600">Display order</span>
                <input
                  type="number"
                  value={skillForm.displayOrder}
                  onChange={(event) =>
                    setSkillForm((current) => ({
                      ...current,
                      displayOrder: Number(event.target.value || 0),
                    }))
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                />
              </label>
              <input
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                placeholder="Profile ID"
                value={skillForm.profileId}
                onChange={(event) =>
                  setSkillForm((current) => ({ ...current, profileId: event.target.value }))
                }
              />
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
                placeholder="Name (EN)"
                value={projectForm.nameEn}
                onChange={(event) =>
                  setProjectForm((current) => ({ ...current, nameEn: event.target.value }))
                }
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
                placeholder="Project URL"
                value={projectForm.projectUrl}
                onChange={(event) =>
                  setProjectForm((current) => ({ ...current, projectUrl: event.target.value }))
                }
              />
              <input
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                placeholder="Slug"
                value={projectForm.slug}
                onChange={(event) => setProjectForm((current) => ({ ...current, slug: event.target.value }))}
              />
              <input
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                placeholder="Profile ID"
                value={projectForm.profileId}
                onChange={(event) =>
                  setProjectForm((current) => ({ ...current, profileId: event.target.value }))
                }
              />
              <textarea
                rows={3}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                placeholder="Description (PT)"
                value={projectForm.description}
                onChange={(event) =>
                  setProjectForm((current) => ({ ...current, description: event.target.value }))
                }
              />
              <textarea
                rows={3}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                placeholder="Description (EN)"
                value={projectForm.descriptionEn}
                onChange={(event) =>
                  setProjectForm((current) => ({ ...current, descriptionEn: event.target.value }))
                }
              />
              <textarea
                rows={2}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                placeholder="Short description (PT)"
                value={projectForm.shortDescription}
                onChange={(event) =>
                  setProjectForm((current) => ({ ...current, shortDescription: event.target.value }))
                }
              />
              <textarea
                rows={2}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                placeholder="Short description (EN)"
                value={projectForm.shortDescriptionEn}
                onChange={(event) =>
                  setProjectForm((current) => ({ ...current, shortDescriptionEn: event.target.value }))
                }
              />
              <textarea
                rows={3}
                className="md:col-span-2 rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#001540]"
                placeholder="Architecture notes"
                value={projectForm.architectureNotes}
                onChange={(event) =>
                  setProjectForm((current) => ({ ...current, architectureNotes: event.target.value }))
                }
              />
              <label className="md:col-span-2 inline-flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={projectForm.isFeatured}
                  onChange={(event) =>
                    setProjectForm((current) => ({ ...current, isFeatured: event.target.checked }))
                  }
                />
                Featured project
              </label>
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
