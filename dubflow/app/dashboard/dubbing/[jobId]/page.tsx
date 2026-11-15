"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { ArrowLeft, Captions, Download } from "lucide-react";
import {
  getDubCaptionsUrl,
  getOutputUrl,
  getUserDubs,
  type DubJobRecord,
} from "@/lib/backend-jobs";
import { getOrCreateUserId } from "@/lib/user-id";

type DubCaption = {
  start_time: number;
  end_time: number;
  translated_text: string;
};

export default function DubbedVideoPage() {
  return (
    <Suspense
      fallback={
        <p role="status" className="py-12 text-center text-sm text-muted-foreground">
          Loading dubbed video…
        </p>
      }
    >
      <DubbedVideoPlayer />
    </Suspense>
  );
}

function DubbedVideoPlayer() {
  const { jobId } = useParams<{ jobId: string }>();
  const [job, setJob] = useState<DubJobRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [playbackError, setPlaybackError] = useState(false);
  const [captionsEnabled, setCaptionsEnabled] = useState(false);
  const [captions, setCaptions] = useState<DubCaption[]>([]);
  const [captionsError, setCaptionsError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const textTrackRef = useRef<TextTrack | null>(null);

  useEffect(() => {
    let cancelled = false;
    void getUserDubs(getOrCreateUserId())
      .then((records) => {
        if (cancelled) return;
        const foundJob = records.find((record) => record.job_id === jobId);
        if (!foundJob || foundJob.status !== "completed" || !foundJob.output_url) {
          setLoadError("This dubbed video could not be found or is not ready yet.");
          return;
        }
        setJob(foundJob);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLoadError(error instanceof Error ? error.message : "Could not load this video.");
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [jobId]);

  const outputUrl = job?.output_url ? getOutputUrl(job.output_url) : null;
  const captionsUrl = job?.output_url
    ? getDubCaptionsUrl(job.output_url, job.captions_url)
    : null;
  const languageName = job?.target_language || "Dubbed";
  const sourceVideoId = job?.youtube_url.match(
    /(?:youtu\.be\/|v=|embed\/|shorts\/)([^#&?]+)/,
  )?.[1];

  useEffect(() => {
    if (!captionsUrl) {
      return;
    }

    const controller = new AbortController();
    void fetch(captionsUrl, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Could not load localized_segments.json (${response.status}).`);
        }
        const data: unknown = await response.json();
        if (
          !Array.isArray(data) ||
          !data.every(
            (segment): segment is DubCaption =>
              typeof segment === "object" &&
              segment !== null &&
              typeof (segment as DubCaption).start_time === "number" &&
              typeof (segment as DubCaption).end_time === "number" &&
              typeof (segment as DubCaption).translated_text === "string",
          )
        ) {
          throw new Error("The localized_segments.json file has an invalid format.");
        }
        setCaptions(data.filter((segment) => segment.end_time > segment.start_time));
        setCaptionsError(null);
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setCaptionsError(
          error instanceof Error ? error.message : "Could not load dubbed captions.",
        );
      });

    return () => {
      controller.abort();
    };
  }, [captionsUrl]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || captions.length === 0) return;

    const textTrack = video.addTextTrack(
      "subtitles",
      `${languageName} dubbed captions`,
      job?.target_language.split("-")[0] || "en",
    );
    textTrack.mode = "disabled";
    textTrackRef.current = textTrack;

    for (const caption of captions) {
      textTrack.addCue(
        new VTTCue(
          caption.start_time,
          caption.end_time,
          caption.translated_text,
        ),
      );
    }

    return () => {
      for (const cue of Array.from(textTrack.cues ?? [])) {
        textTrack.removeCue(cue);
      }
      textTrack.mode = "disabled";
      textTrackRef.current = null;
    };
  }, [captions, job?.target_language, languageName]);

  const toggleCaptions = () => {
    const enabled = !captionsEnabled;
    setCaptionsEnabled(enabled);
    if (textTrackRef.current) {
      textTrackRef.current.mode = enabled ? "showing" : "disabled";
    }
  };

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 md:px-6">
      <Link
        href="/dashboard"
        className="inline-flex w-fit items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        Back to dashboard
      </Link>

      {isLoading ? (
        <p role="status" className="py-12 text-center text-sm text-muted-foreground">
          Loading dubbed video…
        </p>
      ) : loadError ? (
        <p role="alert" className="rounded-lg border border-destructive/30 p-4 text-sm text-destructive">
          {loadError}
        </p>
      ) : job && outputUrl ? (
        <>
          <div className="overflow-hidden rounded-xl bg-black shadow-lg">
            <div className="relative aspect-video">
              <video
                ref={videoRef}
                className="h-full w-full"
                src={outputUrl}
                poster={
                  sourceVideoId
                    ? `https://img.youtube.com/vi/${sourceVideoId}/hqdefault.jpg`
                    : undefined
                }
                controls
                playsInline
                preload="metadata"
                onError={() => setPlaybackError(true)}
              >
              </video>
              {playbackError && (
                <p role="alert" className="absolute inset-x-4 bottom-16 rounded-md bg-black/80 p-3 text-center text-sm text-white">
                  The video could not be played. Try downloading it instead.
                </p>
              )}
            </div>
          </div>

          <section className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold tracking-tight">{job.title}</h1>
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">
                  Dubbed
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                DubFlow · {languageName}
              </p>
              {job.youtube_url && (
                <a
                  href={job.youtube_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-block text-sm text-primary underline underline-offset-4"
                >
                  Watch original on YouTube
                </a>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                disabled={captions.length === 0 || captionsError !== null}
                aria-pressed={captionsEnabled}
                onClick={toggleCaptions}
                className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Captions aria-hidden="true" className="h-4 w-4" />
                Captions {captionsEnabled ? "On" : "Off"}
              </button>
              {outputUrl && (
                <a
                  href={outputUrl}
                  download
                  className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors hover:bg-muted"
                >
                  <Download aria-hidden="true" className="h-4 w-4" />
                  Download
                </a>
              )}
            </div>
          </section>

          {!captionsUrl && (
            <p className="text-sm text-muted-foreground">
              localized_segments.json is not available for this video.
            </p>
          )}
          {captionsUrl && !captionsError && captions.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No timed captions were found in localized_segments.json.
            </p>
          )}
          {captionsError && (
            <p role="alert" className="text-sm text-destructive">{captionsError}</p>
          )}
        </>
      ) : null}
    </main>
  );
}
