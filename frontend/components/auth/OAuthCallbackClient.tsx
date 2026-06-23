"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle} from "@/components/ui/Card";
import { completeOAuthSignIn, getSession, signOut } from "@/lib/auth";

export function OAuthCallbackClient() {
    const router = useRouter();
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
        const token = hash.get("token");

        if (!token) {
            setError("OAuth token is missing");
            return;
        }

        completeOAuthSignIn(token);
        window.history.replaceState(null, "", "/oauth/callback");

        getSession()
            .then((user) => {
                if (!user) {
                    signOut();
                    setError("Could not load your profile");
                    return;
                }

                router.replace("/workspaces");
            })
            .catch(() => {
                signOut();
                setError("Could not complete sign-in");
            });
    }, [router]);

    return (
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>{error ? "Sign-in failed" : "Signing you in"}</CardTitle>
          </CardHeader>
    
          <CardContent>
            {error ? (
              <div className="space-y-4">
                <p className="text-sm text-rose-400">{error}</p>
                <Link href="/login" className="text-sm font-medium text-brand-hover hover:text-white">
                  Back to sign in
                </Link>
              </div>
            ) : (
              <p className="text-sm text-slate-400">Please wait…</p>
            )}
          </CardContent>
        </Card>
      );
}