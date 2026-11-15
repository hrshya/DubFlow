export type JobStatus = {
  status:
    | "queued"
    | "downloading"
    | "downloading_audio"
    | "processing_ai"
    | "transcribing"
    | "translating"
    | "localizing"
    | "synthesizing"
    | "assembling"
    | "recompiling"
    | "completed"
    | "failed";
  output_url: string | null;
  error: string | null;
  captions_url?: string | null;
  duration?: number | null;
};

export type SubtitleFormat = "SRT" | "VTT" | "TXT" | "JSON";

export type DubJobRecord = {
  job_id: string;
  status: JobStatus["status"];
  output_url: string | null;
  error: string | null;
  title: string;
  youtube_url: string;
  target_language: string;
  created_at: number | null;
  captions_url: string | null;
  duration: number | null;
};

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

async function parseResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || `API request failed with status ${response.status}`);
  }
  return response.json() as Promise<T>;
}

export async function startJob(
  type: "dub" | "subtitle",
  youtubeUrl: string,
  userId: string,
  targetLanguage = "hi-IN",
  subtitleFormat?: SubtitleFormat,
  title?: string,
): Promise<{ job_id: string }> {
  const body: {
    youtube_url: string;
    user_id: string;
    target_language: string;
    subtitle_format?: SubtitleFormat;
    title?: string;
  } = {
    youtube_url: youtubeUrl,
    user_id: userId,
    target_language: targetLanguage,
  };
  if (type === "subtitle" && subtitleFormat) {
    body.subtitle_format = subtitleFormat;
  }
  if (type === "dub" && title) {
    body.title = title;
  }

  const response = await fetch(`${API_BASE_URL}/api/${type}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return parseResponse(response);
}

export async function startSubtitleUpload(
  file: File,
  userId: string,
  targetLanguage: string,
  subtitleFormat: SubtitleFormat,
): Promise<{ job_id: string }> {
  const body = new FormData();
  body.set("file", file);
  body.set("user_id", userId);
  body.set("target_language", targetLanguage);
  body.set("subtitle_format", subtitleFormat);

  const response = await fetch(`${API_BASE_URL}/api/subtitle/upload`, {
    method: "POST",
    body,
  });
  return parseResponse(response);
}

export async function getJobStatus(
  jobId: string,
  userId: string,
): Promise<JobStatus> {
  const params = new URLSearchParams({ user_id: userId });
  const response = await fetch(
    `${API_BASE_URL}/api/status/${encodeURIComponent(jobId)}?${params}`,
  );
  return parseResponse(response);
}

export async function getUserDubs(userId: string): Promise<DubJobRecord[]> {
  const params = new URLSearchParams({ user_id: userId });
  const response = await fetch(`${API_BASE_URL}/api/dubs?${params}`);
  return parseResponse(response);
}

export function getOutputUrl(outputPath: string): string {
  return new URL(outputPath, API_BASE_URL).toString();
}

export function getDubCaptionsUrl(
  outputPath: string,
  captionsPath?: string | null,
): string {
  if (captionsPath) return getOutputUrl(captionsPath);

  const videoUrl = new URL(getOutputUrl(outputPath));
  videoUrl.pathname = videoUrl.pathname.replace(
    /\/[^/]+$/,
    "/localized_segments.json",
  );
  videoUrl.search = "";
  videoUrl.hash = "";
  return videoUrl.toString();
}
