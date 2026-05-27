import { Topbar } from "@/components/layout/Topbar";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function DatasetDetailPage({ params }: Props) {
  const { id } = await params;

  return (
    <>
    <Topbar title={`Dataset ${id}`} subtitle={`Dataset · ID: ${id}`} />
    </>
  );
}
