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
            className="px-4 py-2 text-sm text-white bg-red-500 rounded hover:bg-red-600"
        >
            Logout
        </button>
    )
}