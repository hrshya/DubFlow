"use client";

import Link from "next/link";
import { useState } from "react";
import { AlertCircle, CheckCircle2, Download, LoaderCircle } from "lucide-react";
import { FaYoutube } from "react-icons/fa";
import { getOutputUrl, type JobStatus } from "@/lib/backend-jobs";
import type { DubJob } from "@/lib/use-dub-jobs";

const STATUS_DETAILS: Record<JobStatus["status"], { label: string; detail: string }> = {
  queued: { label: "Queued", detail: "Waiting to start" },
  downloading: { label: "Downloading", detail: "Fetching the YouTube video" },
  downloading_audio: { label: "Extracting audio", detail: "Preparing the audio track" },
  processing_ai: { label: "Preparing", detail: "Setting up the dubbing workflow" },
  transcribing: { label: "Transcribing", detail: "Recognizing the spoken words" },
  translating: { label: "Translating", detail: "Translating the transcript" },
  localizing: { label: "Localizing", detail: "Adapting the translation" },
  synthesizing: { label: "Generating voices", detail: "Creating the dubbed speech" },
  assembling: { label: "Assembling", detail: "Combining video and dubbed audio" },
  recompiling: { label: "Finalizing", detail: "Finishing the dubbed video" },
  completed: { label: "Dubbed", detail: "Your video is ready" },
  failed: { label: "Failed", detail: "Dubbing could not be completed" },
};

const PROCESS_STEPS: JobStatus["status"][] = [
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
];

const LANGUAGE_NAMES: Record<string, string> = {
  "hi-IN": "Hindi",
  "ta-IN": "Tamil",
  "te-IN": "Telugu",
  "mr-IN": "Marathi",
  "bn-IN": "Bengali",
  "kn-IN": "Kannada",
  "gu-IN": "Gujarati",
  "ml-IN": "Malayalam",
  "pa-IN": "Punjabi",
};

export function DubJobCard({ job }: { job: DubJob }) {
  const [thumbnailFailed, setThumbnailFailed] = useState(false);
  const isComplete = job.status === "completed";
  const isFailed = job.status === "failed";
  const currentStep = PROCESS_STEPS.indexOf(job.status);
  const progress = isComplete
    ? 100
    : isFailed || currentStep < 0
      ? 0
      : Math.round((currentStep / (PROCESS_STEPS.length - 1)) * 100);
  const status = STATUS_DETAILS[job.status];

  if (isComplete && job.output_url) {
    const outputUrl = getOutputUrl(job.output_url);
    const thumbnailUrl = job.videoId
      ? `https://img.youtube.com/vi/${job.videoId}/hqdefault.jpg`
      : null;

    const durationLabel = job.duration
      ? `${Math.floor(job.duration / 60)}:${String(Math.floor(job.duration % 60)).padStart(2, "0")}`
      : null;

    return (
      <article className="group overflow-hidden rounded-2xl border bg-card shadow-sm transition-shadow hover:shadow-md">
        <Link
          href={`/dashboard/dubbing/${encodeURIComponent(job.id)}`}
          aria-label={`Watch ${job.title}`}
          className="relative block aspect-video overflow-hidden bg-zinc-900"
        >
          {thumbnailUrl && !thumbnailFailed ? (
            <img
              src={thumbnailUrl}
              alt={`${job.title} thumbnail`}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              onError={() => setThumbnailFailed(true)}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-zinc-800 to-zinc-950">
              <span className="text-sm font-medium text-white/70">DubFlow video</span>
            </div>
          )}
          {job.captionsUrl && (
            <span className="absolute right-3 top-3 rounded bg-black/75 px-2 py-1 text-xs font-semibold text-white">
              CC
            </span>
          )}
          {durationLabel && (
            <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 text-xs font-semibold text-white">
              {durationLabel}
            </span>
          )}
        </Link>

        <div className="flex items-start gap-3 p-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-100">
            <FaYoutube aria-hidden="true" className="h-5 w-5 text-red-600" />
          </span>
          <div className="min-w-0 flex-1">
            <Link
              href={`/dashboard/dubbing/${encodeURIComponent(job.id)}`}
              className="line-clamp-2 font-semibold leading-snug hover:text-primary"
            >
              {job.title}
            </Link>
            <p className="mt-1 text-sm text-muted-foreground">
              DubFlow · {LANGUAGE_NAMES[job.language] ?? job.language}
            </p>
            <span className="mt-2 inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">
              Dubbed
            </span>
          </div>
          <a
            href={outputUrl}
            download
            aria-label={`Download ${job.title}`}
            className="shrink-0 rounded-md p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Download className="h-4 w-4" />
          </a>
        </div>
      </article>
    );
  }

  return (
    <article
      aria-live="polite"
      className="rounded-xl border bg-card p-4 shadow-sm"
    >
      <div className="flex items-start gap-3">
        <div
          aria-hidden="true"
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${
            isComplete
              ? "bg-emerald-100 text-emerald-700"
              : isFailed
                ? "bg-destructive/10 text-destructive"
                : "bg-primary/10 text-primary"
          }`}
        >
          {isComplete ? (
            <CheckCircle2 className="h-5 w-5" />
          ) : isFailed ? (
            <AlertCircle className="h-5 w-5" />
          ) : (
            <LoaderCircle className="h-5 w-5 animate-spin" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate font-medium">{job.title}</h2>
            {isComplete && (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">
                Dubbed
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {LANGUAGE_NAMES[job.language] ?? job.language} ·{" "}
            <a
              className="underline underline-offset-2"
              href={job.youtubeUrl}
              target="_blank"
              rel="noreferrer"
            >
              YouTube video
            </a>
          </p>
        </div>
      </div>

      <div className="mt-4 rounded-lg border bg-background p-3">
        <div className="flex items-center justify-between gap-3">
          <p className={`text-sm font-medium ${isFailed ? "text-destructive" : ""}`}>
            {status.label}
          </p>
          <span className="text-xs text-muted-foreground">
            {isComplete ? "100%" : isFailed ? "" : `${progress}%`}
          </span>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">{status.detail}</p>
        {!isComplete && !isFailed && (
          <div
            role="progressbar"
            aria-label={`Dubbing progress: ${status.label}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"
          >
            <div
              className="h-full rounded-full bg-primary transition-all duration-500"
              style={{ width: `${Math.max(progress, 4)}%` }}
            />
          </div>
        )}
        {job.pollError && (
          <p role="status" className="mt-2 text-xs text-destructive">
            Status refresh failed; retrying: {job.pollError}
          </p>
        )}
        {job.error && (
          <p role="alert" className="mt-2 text-xs text-destructive">{job.error}</p>
        )}
        {isComplete && job.output_url && (
          <a
            className="mt-3 inline-flex text-sm font-medium text-primary underline underline-offset-4"
            href={getOutputUrl(job.output_url)}
            download
          >
            Download dubbed video
          </a>
        )}
        {isComplete && !job.output_url && (
          <p className="mt-3 text-xs text-muted-foreground">
            The backend has not provided a downloadable video URL.
          </p>
        )}
      </div>
    </article>
  );
}
