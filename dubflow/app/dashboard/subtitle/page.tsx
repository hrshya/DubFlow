"use client";

import { useEffect, useState } from "react";
import { Captions, Plus } from "lucide-react";
import { SubtitleGeneratorModal } from "@/components/SubtitleModal";
import {
  getJobStatus,
  getOutputUrl,
  startJob,
  startSubtitleUpload,
} from "@/lib/backend-jobs";
import type { JobStatus, SubtitleFormat } from "@/lib/backend-jobs";
import { getOrCreateUserId } from "@/lib/user-id";

const LANGUAGE_NAMES: Record<string, string> = {
  "hi-IN": "Hindi",
  "ta-IN": "Tamil",
  "te-IN": "Telugu",
  "mr-IN": "Marathi",
  "bn-IN": "Bengali",
  "kn-IN": "Kannada",
  "gu-IN": "Gujarati",
  "en-IN": "English",
};

export default function SubtitlePage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [lastConfiguredProject, setLastConfiguredProject] = useState<{
    title: string;
    language: string;
    format: string;
  } | null>(null);
  const [activeJob, setActiveJob] = useState<{ id: string; userId: string } | null>(null);
  const [jobStatus, setJobStatus] = useState<JobStatus | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);

  useEffect(() => {
    if (!activeJob || jobStatus?.status === "completed" || jobStatus?.status === "failed") {
      return;
    }

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const status = await getJobStatus(activeJob.id, activeJob.userId);
        if (cancelled) return;
        setJobStatus(status);
        if (status.status !== "completed" && status.status !== "failed") {
          timer = setTimeout(poll, 2000);
        }
      } catch (error) {
        if (!cancelled) {
          setRequestError(error instanceof Error ? error.message : "Could not check job status.");
        }
      }
    };

    timer = setTimeout(poll, 1000);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [activeJob, jobStatus?.status]);

  const createSubtitle = async (data: {
    sourceType: "url";
    videoId: string;
    language: string;
    format: SubtitleFormat;
    title: string;
  } | {
    sourceType: "file";
    file: File;
    language: string;
    format: SubtitleFormat;
    title: string;
  }) => {
    setRequestError(null);
    setIsModalOpen(false);
    setActiveJob(null);
    setLastConfiguredProject({
      title: data.title,
      language: LANGUAGE_NAMES[data.language] ?? data.language,
      format: data.format,
    });

    setJobStatus({ status: "queued", output_url: null, error: null });
    try {
      const userId = getOrCreateUserId();
      const { job_id } = data.sourceType === "url"
        ? await startJob(
            "subtitle",
            `https://www.youtube.com/watch?v=${data.videoId}`,
            userId,
            data.language,
            data.format,
          )
        : await startSubtitleUpload(
            data.file,
            userId,
            data.language,
            data.format,
          );
      setActiveJob({ id: job_id, userId });
    } catch (error) {
      setJobStatus(null);
      setRequestError(error instanceof Error ? error.message : "Could not start subtitle generation.");
    }
  };

  return (
    <main className="flex flex-col gap-6 px-4 md:px-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Subtitles</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Create subtitles for a YouTube video or an uploaded video file.
        </p>
      </div>

      <div>
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <Plus aria-hidden="true" className="h-4 w-4" />
          New Subtitle Project
        </button>
      </div>

      {lastConfiguredProject && (
        <section
          aria-label="Last configured subtitle project"
          className="flex items-start gap-3 rounded-lg border bg-card p-4"
        >
          <Captions aria-hidden="true" className="mt-0.5 h-5 w-5 text-primary" />
          <div>
            <h2 className="font-medium">{lastConfiguredProject.title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {lastConfiguredProject.language} · {lastConfiguredProject.format}
            </p>
          </div>
        </section>
      )}
      {requestError && <p role="alert" className="text-sm text-destructive">{requestError}</p>}
      {jobStatus && (
        <section aria-live="polite" className="rounded-lg border bg-card p-4 text-sm">
          <p>Subtitle status: {jobStatus.status}</p>
          {jobStatus.error && <p role="alert" className="mt-1 text-destructive">{jobStatus.error}</p>}
          {jobStatus.output_url && (
            <a className="mt-2 inline-block text-primary underline" href={getOutputUrl(jobStatus.output_url)} download>
              Download subtitles
            </a>
          )}
        </section>
      )}

      <SubtitleGeneratorModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={createSubtitle}
      />
    </main>
  );
}
