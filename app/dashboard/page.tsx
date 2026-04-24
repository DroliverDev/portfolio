"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { LogOut, UserCircle2 } from "lucide-react";
import { auth } from "@/lib/firebase";

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [isChecking, setIsChecking] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (sessionUser) => {
      if (!sessionUser) {
        router.replace("/login");
        return;
      }

      setUser(sessionUser);
      setIsChecking(false);
    });

    return () => unsubscribe();
  }, [router]);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    await signOut(auth);
    router.replace("/login");
  };

  if (isChecking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
        <p className="text-sm font-medium text-slate-600">Carregando dashboard...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,#f8fafc_0%,#f5f7fb_48%,#f8fafc_100%)] px-6 py-10 sm:px-10">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
        <header className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm shadow-slate-300/40">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#001540]">Area Logada</p>
              <h1 className="text-3xl font-semibold text-slate-900">Dashboard</h1>
              <p className="text-sm text-slate-600">Gerencie informacoes internas do seu portfolio.</p>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-[#001540] hover:text-[#001540] disabled:cursor-not-allowed disabled:opacity-70"
            >
              <LogOut size={16} />
              {isLoggingOut ? "Saindo..." : "Sair"}
            </button>
          </div>
        </header>

        <section className="grid gap-5 md:grid-cols-3">
          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Usuario logado</p>
            <div className="mt-3 flex items-center gap-2 text-slate-800">
              <UserCircle2 size={18} />
              <span className="text-sm font-semibold">{user?.email}</span>
            </div>
          </article>

          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Status da sessao</p>
            <p className="mt-3 text-sm font-semibold text-emerald-700">Ativa e autenticada</p>
          </article>

          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Acesso rapido</p>
            <Link
              href="/"
              className="mt-3 inline-flex text-sm font-semibold text-[#001540] transition hover:text-[#0a2757]"
            >
              Voltar ao portfolio
            </Link>
          </article>
        </section>
      </div>
    </main>
  );
}
