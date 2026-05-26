// import { notFound } from "next/navigation";
// import { Topbar } from "@/components/layout/Topbar";
// import { DatasetPreviewTable } from "@/components/datasets/DatasetPreviewTable";
// import { DatasetStatsCards } from "@/components/datasets/DatasetStatsCards";
// import { MissingValuesPanel } from "@/components/datasets/MissingValuesPanel";
// import { SchemaTable } from "@/components/datasets/SchemaTable";
// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
// import { getDataset } from "@/services/datasetService";

// interface Props {
//   params: Promise<{ id: string }>;
// }

// export default async function DatasetDetailPage({ params }: Props) {
//   const { id } = await params;
//   const dataset = await getDataset(id);

//   if (!dataset) notFound();

//   return (
//     <>
//       <Topbar title={dataset.name} subtitle={`Dataset · ${dataset.id}`} />
//       <div className="space-y-6 p-6">
//         <DatasetStatsCards
//           rowCount={dataset.row_count}
//           columnCount={dataset.column_count}
//           status={dataset.status}
//         />

//         <div className="grid gap-6 lg:grid-cols-2">
//           <MissingValuesPanel columns={dataset.columns} />
//           <Card>
//             <CardHeader>
//               <CardTitle>Summary statistics</CardTitle>
//             </CardHeader>
//             <CardContent>
//               <pre className="max-h-64 overflow-auto rounded bg-slate-50 p-3 text-xs text-slate-700">
//                 {JSON.stringify(dataset.summary_stats, null, 2)}
//               </pre>
//             </CardContent>
//           </Card>
//         </div>

//         <SchemaTable columns={dataset.columns} />
//         <DatasetPreviewTable rows={dataset.preview} />

//         {dataset.chart_recommendations.length > 0 && (
//           <Card>
//             <CardHeader>
//               <CardTitle>Recommended charts</CardTitle>
//             </CardHeader>
//             <CardContent>
//               <ul className="list-inside list-disc text-sm text-slate-700">
//                 {dataset.chart_recommendations.map((c, i) => (
//                   <li key={i}>
//                     <strong>{c.chart_type}</strong> — {c.reason}
//                   </li>
//                 ))}
//               </ul>
//             </CardContent>
//           </Card>
//         )}
//       </div>
//     </>
//   );
// }
