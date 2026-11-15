"use client";

import { useState } from "react";
import { FaYoutube } from "react-icons/fa";
import { DubJobCard } from "@/components/DubJobCard";
import { YouTubeDubModal } from "@/components/YoutubeModel";
import { startJob } from "@/lib/backend-jobs";
import { getOrCreateUserId } from "@/lib/user-id";
import { useDubJobs } from "@/lib/use-dub-jobs";

export default function DubbingPage() {
  const [isYouTubeDubModalOpen, setIsYouTubeDubModalOpen] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { jobs, addJob, isLoaded, storageError } = useDubJobs();

  const createDub = async ({
    videoId,
    url,
    language,
    title,
  }: {
    videoId: string;
    url: string;
    language: string;
    title: string;
  }) => {
    setRequestError(null);
    setIsSubmitting(true);
    try {
      const userId = getOrCreateUserId();
      const { job_id } = await startJob("dub", url, userId, language, undefined, title);
      const createdAt = Date.now();
      addJob({
        id: job_id,
        userId,
        videoId,
        youtubeUrl: url,
        title: title.trim() || `Dub Project (${videoId})`,
        language,
        createdAt,
        status: "queued",
        output_url: null,
        error: null,
        captionsUrl: null,
        duration: null,
      });
      setIsYouTubeDubModalOpen(false);
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : "Could not start dubbing.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex flex-col gap-6 px-4 md:px-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dubbing</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Create a dubbed version of a YouTube video.
        </p>
      </div>

      <div>
        <button
          type="button"
          onClick={() => setIsYouTubeDubModalOpen(true)}
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <FaYoutube aria-hidden="true" className="h-4 w-4" />
          New YouTube Dub
        </button>
      </div>

      {requestError && <p role="alert" className="text-sm text-destructive">{requestError}</p>}
      {storageError && <p role="alert" className="text-sm text-destructive">{storageError}</p>}

      <section className="space-y-3" aria-label="Dubbing projects">
        <h2 className="text-lg font-semibold">Your dubbing projects</h2>
        {!isLoaded ? (
          <p className="text-sm text-muted-foreground">Loading your projects…</p>
        ) : jobs.length === 0 ? (
          <p className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
            Your dubbing projects will appear here.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {jobs.map((job) => <DubJobCard key={job.id} job={job} />)}
          </div>
        )}
      </section>

      <YouTubeDubModal
        isOpen={isYouTubeDubModalOpen}
        onClose={() => setIsYouTubeDubModalOpen(false)}
        onSuccess={createDub}
        isSubmitting={isSubmitting}
      />
    </main>
  );
}
