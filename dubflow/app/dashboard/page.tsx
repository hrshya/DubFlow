
"use client";

import { useMemo } from "react";
import { DubJobCard } from "@/components/DubJobCard";
import { useDubJobs } from "@/lib/use-dub-jobs";

export default function Dashboard() {
  const { jobs, isLoaded, storageError } = useDubJobs();
  const dubbedJobs = useMemo(
    () => jobs.filter((job) => job.status === "completed"),
    [jobs],
  );

  return (
    <main className="flex flex-col gap-6 px-4 md:px-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Find and download your completed dubbed videos.
        </p>
      </div>

      {storageError && <p role="alert" className="text-sm text-destructive">{storageError}</p>}

      <section className="space-y-3" aria-label="Dubbed videos">
        <h2 className="text-lg font-semibold">Dubbed videos</h2>
        {!isLoaded ? (
          <p className="text-sm text-muted-foreground">Loading your videos…</p>
        ) : dubbedJobs.length === 0 ? (
          <p className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
            Your completed dubbed videos will appear here.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {dubbedJobs.map((job) => <DubJobCard key={job.id} job={job} />)}
          </div>
        )}
      </section>
    </main>
  );
}
