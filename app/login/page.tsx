"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, signInWithEmailAndPassword } from "firebase/auth";
import { ArrowLeft, Lock, Mail } from "lucide-react";
import { auth } from "@/lib/firebase";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        router.replace("/dashboard");
        return;
      }

      setIsCheckingSession(false);
    });

    return () => unsubscribe();
  }, [router]);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      await signInWithEmailAndPassword(auth, email, password);
      router.replace("/dashboard");
    } catch {
      setError("Email ou senha invalidos.");
      setIsLoading(false);
    }
  };

  if (isCheckingSession) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
        <p className="text-sm font-medium text-slate-600">Verificando sessao...</p>
      </main>
    );
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_15%_8%,rgba(0,21,64,0.12),transparent_30%),linear-gradient(180deg,#f8fafc_0%,#f5f7fb_50%,#f8fafc_100%)] px-6 py-16">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-300/40">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-[#001540]"
        >
          <ArrowLeft size={16} />
          Voltar ao portfolio
        </Link>

        <header className="mb-6 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#001540]">Area Restrita</p>
          <h1 className="text-3xl font-semibold text-slate-900">Login</h1>
          <p className="text-sm text-slate-600">Acesse seu dashboard com email e senha.</p>
        </header>

        <form onSubmit={onSubmit} className="space-y-4">
          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Email</span>
            <div className="flex items-center gap-2 rounded-xl border border-slate-300 px-3">
              <Mail size={16} className="text-slate-500" />
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                className="w-full bg-transparent py-3 text-sm text-slate-800 outline-none"
                placeholder="seuemail@empresa.com"
              />
            </div>
          </label>

          <label className="block space-y-1">
            <span className="text-sm font-medium text-slate-700">Senha</span>
            <div className="flex items-center gap-2 rounded-xl border border-slate-300 px-3">
              <Lock size={16} className="text-slate-500" />
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                className="w-full bg-transparent py-3 text-sm text-slate-800 outline-none"
                placeholder="••••••••"
              />
            </div>
          </label>

          {error ? <p className="text-sm font-medium text-red-600">{error}</p> : null}

          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex w-full items-center justify-center rounded-xl bg-[#001540] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#0a2757] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isLoading ? "Entrando..." : "Entrar"}
          </button>
        </form>

        <p className="mt-5 text-xs text-slate-500">Sem cadastro aberto. Solicite acesso ao administrador.</p>
      </section>
    </main>
  );
}
