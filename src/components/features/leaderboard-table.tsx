import { Trophy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatHandicap } from "@/lib/utils";

type LeaderboardRow = {
  id: string;
  scoreToPar: number;
  totalStrokes: number;
  totalPutts: number;
  user: {
    id: string;
    name: string;
    handicap?: string | null;
  };
};

export function LeaderboardTable({ entries }: { entries: LeaderboardRow[] }) {
  if (!entries.length) {
    return (
      <div className="rounded-3xl border border-dashed border-[var(--border)] bg-[var(--card)] p-8 text-center text-sm text-[var(--muted-foreground)]">
        No verified rounds yet. Be first to submit a scorecard.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--card)]">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-20">Rank</TableHead>
            <TableHead>Player</TableHead>
            <TableHead>Handicap</TableHead>
            <TableHead>To Par</TableHead>
            <TableHead>Strokes</TableHead>
            <TableHead>Putts</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.map((entry, index) => (
            <TableRow key={entry.id}>
              <TableCell>
                <span className="inline-flex items-center gap-2 font-semibold">
                  {index < 3 ? <Trophy className="h-4 w-4 text-[var(--primary)]" /> : null}
                  #{index + 1}
                </span>
              </TableCell>
              <TableCell className="font-semibold">{entry.user.name}</TableCell>
              <TableCell>{formatHandicap(entry.user.handicap)}</TableCell>
              <TableCell>
                <Badge variant={entry.scoreToPar <= 0 ? "success" : "secondary"}>
                  {entry.scoreToPar > 0 ? `+${entry.scoreToPar}` : entry.scoreToPar}
                </Badge>
              </TableCell>
              <TableCell>{entry.totalStrokes}</TableCell>
              <TableCell>{entry.totalPutts}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
