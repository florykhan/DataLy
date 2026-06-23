"use client";

import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";

export function LogoutBtn() 
{
    const router = useRouter();
    const { signOut } = useAuth();

    async function handleLogout() {
        await signOut();

        router.refresh();
        router.push("/login");
    }

    return (
        <button
            onClick={handleLogout}
            className="rounded-lg border border-white/10 bg-white/[0.04] px-3.5 py-2 text-sm font-medium text-slate-300 transition-colors hover:border-white/20 hover:bg-white/[0.08] hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 focus-visible:ring-offset-2 focus-visible:ring-offset-app"
        >
            Logout
        </button>
    )
}