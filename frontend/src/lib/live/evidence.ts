"use client";
import { api, type S } from "./api";

const TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"] as const;
type Stage = S["UploadUrlRequest"]["stage"];

/** Uploads one photo straight to the evidence bucket and returns its evidence id. */
export async function uploadEvidence(collectionId: string, stage: Stage, file: File): Promise<string> {
  const type = TYPES.find((t) => t === file.type);
  if (!type) throw new Error("Use a JPEG, PNG or WebP photo, or a PDF.");
  if (file.size > 10 * 1024 * 1024) throw new Error("The file is larger than 10 MB.");
  const grant = await api.post<S["UploadUrlOut"]>(`/v1/collections/${collectionId}/evidence`, { stage, content_type: type });
  const form = new FormData();
  Object.entries(grant.fields as Record<string, string>).forEach(([k, v]) => form.append(k, v));
  form.append("file", file);
  const res = await fetch(grant.url, { method: "POST", body: form }).catch(() => null);
  if (!res || !res.ok) throw new Error("The photo upload failed. Try again.");
  return grant.evidence_id;
}
