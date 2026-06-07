import Link from "next/link";
import { AuthForm } from "@/components/auth/AuthForm";

type LoginPageProps = {
  searchParams: Promise<{
    oauth_error?: string;
  }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;

  return (
    <>
      <AuthForm mode="login" oauthError={params.oauth_error} />
      <p className="mt-4 text-center text-sm text-slate-300">
        <Link href="/forgot-password" className="hover:text-white">
          Forgot password?
        </Link>
      </p>
    </>
  );
}
