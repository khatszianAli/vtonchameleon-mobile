export interface StageMetric {
  name: string
  duration_ms: number
  metrics: Record<string, number>
}

export interface GarmentPreflightSuccess {
  status: "accepted"
  width: number
  height: number
  bytes_out: number
  content_type: string
  sha256: string
  background_provider: string
  content_provider: string
  alpha_confidence: number
  laplacian_variance: number
  brightness_mean: number
  total_duration_ms: number
  stages: StageMetric[]
  preview_data_url?: string | null
}

export interface GarmentPreflightReject {
  status: "rejected"
  code: string
  stage: string
  message: string
  detail?: string | null
}

export type PreflightStatus =
  | { state: "idle" }
  | { state: "checking" }
  | { state: "accepted"; previewDataUrl?: string }
  | { state: "rejected"; code: string; message: string }
  | { state: "error"; message: string }
