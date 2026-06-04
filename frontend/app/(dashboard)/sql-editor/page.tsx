import { Topbar } from "@/components/layout/Topbar";
import { SqlEditor } from "@/components/sql/SqlEditor";

export default function SqlLabPage() {
  return (
    <>
      <Topbar title="SQL Editor" subtitle="Query and explore data" />
      <div className="p-6">
        <SqlEditor />
      </div>
    </>
  );
}
