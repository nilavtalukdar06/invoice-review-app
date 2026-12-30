import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const ROWS = 8;

export function TableSkeleton({ label }: { label: string }) {
  return (
    <Card role="status" aria-label={label}>
      <CardContent className="flex flex-col gap-4">
        {Array.from({ length: ROWS }, (_, row) => (
          <div key={row} className="flex gap-4">
            <Skeleton className="h-8 flex-3" />
            <Skeleton className="h-8 flex-2" />
            <Skeleton className="h-8 flex-1" />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
