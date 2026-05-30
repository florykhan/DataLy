import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/Table";

interface Props {
  rows: Record<string, unknown>[];
}

export function DatasetPreviewTable({ rows }: Props) {
  if (!rows.length) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Preview</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-slate-500">No preview rows available.</p>
        </CardContent>
      </Card>
    );
  }

  const columns = Object.keys(rows[0]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Data preview</CardTitle>
      </CardHeader>
      <CardContent className="p-0 pb-4">
        <Table>
          <TableHead>
            <TableRow>
              {columns.map((col) => (
                <TableHeaderCell key={col}>{col}</TableHeaderCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row, i) => (
              <TableRow key={i}>
                {columns.map((col) => (
                  <TableCell key={col}>{String(row[col] ?? "")}</TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
