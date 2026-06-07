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
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>{mode === "login" ? "Sign in" : "Create account"}</CardTitle>
      </CardHeader>

      <CardContent>
        <div className="space-y-2">
          {oauthProviders.map((item) => (
            <a
              key={item.provider}
              href={getOAuthUrl(item.provider)}
              className="flex h-10 w-full items-center justify-center gap-3 rounded-md border border-surface-border bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-sm bg-slate-900 text-[10px] font-bold text-white">
                {item.mark}
              </span>
              {item.label}
            </a>
          ))}
        </div>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-surface-border" />
          <span className="text-xs text-slate-400">or</span>
          <div className="h-px flex-1 bg-surface-border" />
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

          {visibleError && <p className="text-sm text-red-600">{visibleError}</p>}
        </form>

        <p className="mt-4 text-center text-sm text-slate-500">
          {mode === "login" ? (
            <>
              No account?{" "}
              <Link href="/signup" className="text-brand hover:underline">
                Sign up
              </Link>
            </>
          ) : (
            <>
              Have an account?{" "}
              <Link href="/login" className="text-brand hover:underline">
                Sign in
              </Link>
            </>
          )}
        </p>
      </CardContent>
    </Card>
  );
}
