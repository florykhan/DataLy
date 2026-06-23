"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { createDashboard } from "@/services/dashboardService";
import type { DatasetSummary } from "@/types/dataset";

export function NewDashboardForm({ datasets }: { datasets: DatasetSummary[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [datasetId, setDatasetId] = useState(datasets[0]?.id ?? "");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const dash = await createDashboard(name, datasetId);
    router.push(`/dashboards/${dash.id}`);
  };

  return (
    <Card className="max-w-lg">
      <CardHeader>
        <CardTitle>Dashboard details</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-300">Dataset</label>
            <select
              className="field [&>option]:bg-app-raised [&>option]:text-slate-200"
              value={datasetId}
              onChange={(e) => setDatasetId(e.target.value)}
            >
              {datasets.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <Button type="submit" disabled={loading}>
            Create dashboard
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
