import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";

/** Server page with static form - wire to FastAPI password reset when ready */
export default function ForgotPasswordPage() {
  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Reset password</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-slate-400">
          Enter your email and we&apos;ll send a reset link. (Placeholder - FastAPI auth TBD.)
        </p>
        <Input label="Email" type="email" name="email" />
        <Button className="w-full">Send reset link</Button>
        <p className="text-center text-sm text-slate-400">
          <Link href="/login" className="font-medium text-brand-hover hover:text-white">
            Back to sign in
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
