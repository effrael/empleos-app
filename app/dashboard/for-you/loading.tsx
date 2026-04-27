import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function JobCardSkeleton() {
  return (
    <Card>
      <div className="flex flex-row items-start gap-4 px-4 py-3">
        <Skeleton className="w-12 h-12 rounded-lg shrink-0" />
        <div className="flex-1 min-w-0 space-y-2">
          <Skeleton className="h-3 w-1/3" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-3 w-1/4" />
          <Skeleton className="h-3 w-1/5" />
        </div>
        <Skeleton className="h-8 w-24 shrink-0" />
      </div>
    </Card>
  );
}

export default function Loading() {
  return (
    <div className="flex flex-col gap-3 px-4 lg:px-6">
      {Array.from({ length: 6 }).map((_, i) => (
        <JobCardSkeleton key={i} />
      ))}
    </div>
  );
}
