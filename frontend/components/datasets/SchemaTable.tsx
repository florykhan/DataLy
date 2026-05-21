import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/Table";
import type { ColumnInfo } from "@/types/dataset";

export function SchemaTable({ columns }: { columns: ColumnInfo[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Schema</CardTitle>
      </CardHeader>
      <CardContent className="p-0 pb-4">
        <Table>
          <TableHead>
            <TableRow>
              <TableHeaderCell>Column</TableHeaderCell>
              <TableHeaderCell>Type</TableHeaderCell>
              <TableHeaderCell>Missing</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {columns.map((col) => (
              <TableRow key={col.name}>
                <TableCell className="font-medium text-slate-900">{col.name}</TableCell>
                <TableCell>
                  <Badge variant="info">{col.dtype}</Badge>
                </TableCell>
                <TableCell>
                  {col.missing_count} ({col.missing_pct}%)
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
