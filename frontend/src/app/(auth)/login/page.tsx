import Link from "next/link";
import { AuthForm } from "@/components/auth/AuthForm";

export default function LoginPage() {
  return (
    <>
      <AuthForm mode="login" />
      <p className="mt-4 text-center text-sm text-slate-300">
        <Link href="/forgot-password" className="hover:text-white">
          Forgot password?
        </Link>
      </p>
    </>
  );
}
