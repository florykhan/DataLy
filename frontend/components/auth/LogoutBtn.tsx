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
            className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:opacity-90"
        >
            Logout
        </button>
    )
}