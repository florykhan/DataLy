"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { signIn, signUp, getOAuthUrl } from "@/lib/auth";

type Mode = "login" | "signup";

const oauthProviders = [
  { provider: "google", label: "Continue with Google", mark: "G"},
  { provider: "github", label: "Continue with GitHub", mark: "GH"},
] as const

/** Client component - auth forms; FastAPI JWT not wired yet */
export function AuthForm({ mode, oauthError }: { mode: Mode, oauthError?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const visibleError = error ?? oauthError ?? null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (mode === "login") {
        await signIn(email, password);
      } else {
        await signUp(name, email, password);
      }
      router.push("/workspaces");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md shadow-elevated">
      <CardHeader>
        <CardTitle className="text-base">
          {mode === "login" ? "Sign in to DataLy" : "Create your account"}
        </CardTitle>
        <p className="mt-1 text-sm text-slate-400">
          {mode === "login"
            ? "Welcome back. Pick up where you left off."
            : "Spin up a workspace and start analyzing data."}
        </p>
      </CardHeader>

      <CardContent>
        <div className="space-y-2">
          {oauthProviders.map((item) => (
            <a
              key={item.provider}
              href={getOAuthUrl(item.provider)}
              className="flex h-10 w-full items-center justify-center gap-3 rounded-lg border border-white/10 bg-white/[0.03] px-4 text-sm font-medium text-slate-200 transition-colors hover:border-white/20 hover:bg-white/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 focus-visible:ring-offset-2 focus-visible:ring-offset-app"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-sm bg-white/10 text-[10px] font-bold text-slate-100">
                {item.mark}
              </span>
              {item.label}
            </a>
          ))}
        </div>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-white/10" />
          <span className="text-xs text-slate-500">or</span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
          )}

          <Input
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <Input
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "…" : mode === "login" ? "Sign in" : "Sign up"}
          </Button>

          {visibleError && (
            <p className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
              {visibleError}
            </p>
          )}
        </form>

        <p className="mt-5 text-center text-sm text-slate-400">
          {mode === "login" ? (
            <>
              No account?{" "}
              <Link href="/signup" className="font-medium text-brand-hover hover:text-white">
                Sign up
              </Link>
            </>
          ) : (
            <>
              Have an account?{" "}
              <Link href="/login" className="font-medium text-brand-hover hover:text-white">
                Sign in
              </Link>
            </>
          )}
        </p>
      </CardContent>
    </Card>
  );
}
