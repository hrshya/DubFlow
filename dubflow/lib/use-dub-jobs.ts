"use client";

import { useCallback, useEffect, useState } from "react";
import {
  getJobStatus,
  getUserDubs,
  type DubJobRecord,
  type JobStatus,
} from "@/lib/backend-jobs";
import { getOrCreateUserId } from "@/lib/user-id";

const STORAGE_KEY = "dubflow.dubJobs";

const JOB_STATUSES: JobStatus["status"][] = [
  "queued",
  "downloading",
  "downloading_audio",
  "processing_ai",
  "transcribing",
  "translating",
  "localizing",
  "synthesizing",
  "assembling",
  "recompiling",
  "completed",
  "failed",
];

export type DubJob = {
  id: string;
  userId: string;
  videoId: string;
  youtubeUrl: string;
  title: string;
  language: string;
  createdAt: number;
  status: JobStatus["status"];
  output_url: string | null;
  error: string | null;
  pollError?: string | null;
  captionsUrl: string | null;
  duration: number | null;
};

function isDubJob(value: unknown): value is DubJob {
  if (!value || typeof value !== "object") return false;
  const job = value as Record<string, unknown>;
  return (
    typeof job.id === "string" &&
    typeof job.userId === "string" &&
    typeof job.videoId === "string" &&
    typeof job.youtubeUrl === "string" &&
    typeof job.title === "string" &&
    typeof job.language === "string" &&
    typeof job.createdAt === "number" &&
    JOB_STATUSES.includes(job.status as JobStatus["status"]) &&
    (typeof job.output_url === "string" || job.output_url === null) &&
    (typeof job.error === "string" || job.error === null) &&
    (typeof job.captionsUrl === "string" || job.captionsUrl === null || job.captionsUrl === undefined) &&
    (typeof job.duration === "number" || job.duration === null || job.duration === undefined)
  );
}

function readSavedJobs(): DubJob[] {
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (!saved) return [];

  const parsed: unknown = JSON.parse(saved);
  if (!Array.isArray(parsed) || !parsed.every(isDubJob)) {
    throw new Error("Saved dubbing projects could not be read. Clear this browser's saved project data and try again.");
  }
  return parsed.map((job) => ({
    ...job,
    captionsUrl: job.captionsUrl ?? null,
    duration: job.duration ?? null,
  }));
}

function getVideoId(url: string): string {
  return url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([^#&?]+)/)?.[1] ?? "";
}

function fromBackendJob(record: DubJobRecord, userId: string): DubJob {
  return {
    id: record.job_id,
    userId,
    videoId: getVideoId(record.youtube_url),
    youtubeUrl: record.youtube_url,
    title: record.title || "Dubbed video",
    language: record.target_language,
    createdAt: record.created_at
      ? record.created_at * 1000
      : Date.now(),
    status: record.status,
    output_url: record.output_url,
    error: record.error,
    pollError: null,
    captionsUrl: record.captions_url ?? null,
    duration: record.duration ?? null,
  };
}

export function useDubJobs() {
  const [jobs, setJobs] = useState<DubJob[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(async () => {
      if (cancelled) return;
      try {
        const savedJobs = readSavedJobs();
        const userId = getOrCreateUserId();
        setJobs(savedJobs);
        const records = await getUserDubs(userId);
        if (cancelled) return;
        const mergedJobs = new Map(
          savedJobs.map((job) => [job.id, job]),
        );
        for (const record of records) {
          mergedJobs.set(
            record.job_id,
            fromBackendJob(record, userId),
          );
        }
        setJobs(
          [...mergedJobs.values()].sort(
            (left, right) => right.createdAt - left.createdAt,
          ),
        );
      } catch (error) {
        setStorageError(
          error instanceof Error
            ? `Could not load all dubbing projects: ${error.message}`
            : "Could not load all dubbing projects.",
        );
      } finally {
        if (!cancelled) setIsLoaded(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isLoaded || storageError) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(jobs));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not save dubbing projects.";
      queueMicrotask(() => setStorageError(message));
    }
  }, [isLoaded, jobs, storageError]);

  useEffect(() => {
    if (!isLoaded) return;
    const pendingJobs = jobs.filter(
      (job) => job.status !== "completed" && job.status !== "failed",
    );
    if (pendingJobs.length === 0) return;

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      const results = await Promise.all(
        pendingJobs.map(async (job) => {
          try {
            return {
              id: job.id,
              status: await getJobStatus(job.id, job.userId),
              pollError: null,
            };
          } catch (error) {
            return {
              id: job.id,
              pollError: error instanceof Error ? error.message : "Could not check job status.",
            };
          }
        }),
      );

      if (cancelled) return;
      setJobs((currentJobs) => {
        let changed = false;
        const updatedJobs = currentJobs.map((job) => {
          const result = results.find((entry) => entry.id === job.id);
          if (!result) return job;

          if (result.status) {
            const { status } = result;
            if (
              job.status === status.status &&
              job.output_url === status.output_url &&
              job.error === status.error &&
              job.pollError === null
            ) {
              return job;
            }
            changed = true;
            return {
              ...job,
              ...status,
              pollError: null,
              captionsUrl: status.captions_url ?? job.captionsUrl,
              duration: status.duration ?? job.duration,
            };
          }

          if (job.pollError === result.pollError) return job;
          changed = true;
          return { ...job, pollError: result.pollError };
        });
        return changed ? updatedJobs : currentJobs;
      });

      timer = setTimeout(poll, 2000);
    };

    timer = setTimeout(poll, 1000);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isLoaded, jobs]);

  const addJob = useCallback((job: DubJob) => {
    setJobs((currentJobs) => [job, ...currentJobs.filter((current) => current.id !== job.id)]);
  }, []);

  return { jobs, addJob, isLoaded, storageError };
}
