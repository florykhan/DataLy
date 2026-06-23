import { Topbar } from "@/components/layout/Topbar";
import { SqlEditor } from "@/components/sql/SqlEditor";

type Props = {
  searchParams?: Promise<{
    dataset?: string;
    workspaceId?: string;
  }>;
};

function parseWorkspaceId(val?: string) {
  if (!val) return null;

  const workspaceId = Number(val);
  return Number.isInteger(workspaceId) && workspaceId > 0 ? workspaceId : null;
}

export default async function SqlLabPage({ searchParams }: Props) {
  const params = await searchParams;

  return (
    <>
      <Topbar title="SQL Editor" subtitle="Query and explore data" />
      <div className="p-4 sm:p-6 animate-fade-in">
        <SqlEditor 
        initialDatasetName={params?.dataset}
        initialWorkspaceId={parseWorkspaceId(params?.workspaceId)}/>
      </div>
    </>
  );
}
