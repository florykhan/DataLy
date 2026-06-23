import { Topbar } from "@/components/layout/Topbar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { getSession } from "@/lib/auth";

export default async function SettingsPage() {
  const user = await getSession();

  return (
    <>
      <Topbar title="Settings" subtitle="Workspace and account preferences" />
      <div className="max-w-2xl space-y-6 p-4 sm:p-6 animate-fade-in">
        <Card>
          <CardHeader>
            <CardTitle>Profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input label="Name" defaultValue={user?.name ?? ""} readOnly />
            <Input label="Email" defaultValue={user?.email ?? ""} readOnly />
            <p className="text-xs text-slate-500">
              Profile updates will use FastAPI user endpoints when auth is implemented.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>API connection</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-400">
              Backend URL:{" "}
              <code className="rounded-md border border-white/[0.07] bg-black/30 px-1.5 py-0.5 font-mono text-xs text-emerald-300">
                {process.env.NEXT_PUBLIC_API_BASE_URL ?? "not configured"}
              </code>
            </p>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
