"use client";

import { useEffect, useState } from "react";
import { Download, FileText, X } from "lucide-react";
import type { PostAttachment } from "@/interfaces/feed.interface";
import { attachmentKind, formatBytes, loadFile } from "@/lib/profile/attachments";
import { cn } from "@/lib/utils";

/**
 * Resolves an attachment's bytes: server URL (post_media.file_url) when the
 * backend has it, otherwise the legacy IndexedDB blob for local-only drafts
 * (loaded into a temporary object URL, revoked on cleanup).
 */
function useAttachmentUrl(attachment: PostAttachment) {
  const remote = attachment.url;
  const [local, setLocal] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (remote) return; // server-backed: the URL is already the answer
    let cancelled = false;
    let objectUrl: string | undefined;
    loadFile(attachment.id)
      .then((blob) => {
        if (cancelled) return;
        if (!blob) {
          setMissing(true);
          return;
        }
        objectUrl = URL.createObjectURL(blob);
        setLocal(objectUrl);
      })
      .catch(() => !cancelled && setMissing(true));
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [attachment.id, remote]);

  if (remote) return { url: remote, missing: false };
  return { url: local, missing };
}

function Unavailable({ name }: { name: string }) {
  return (
    <div className="flex aspect-video items-center justify-center rounded-xl border border-dashed border-gray-300 px-3 text-center text-xs text-black/50 dark:border-white/15 dark:text-white/40">
      {name} isn’t available in this browser
    </div>
  );
}

function MediaItem({ attachment, single }: { attachment: PostAttachment; single: boolean }) {
  const { url, missing } = useAttachmentUrl(attachment);
  const [open, setOpen] = useState(false);
  const kind = attachmentKind(attachment.type);

  if (missing) return <Unavailable name={attachment.name} />;
  if (!url) {
    return <div className="aspect-video animate-pulse rounded-xl bg-gray-200 dark:bg-white/10" aria-hidden />;
  }

  const frame = cn("w-full rounded-xl bg-black/5 object-contain dark:bg-white/5", single ? "max-h-96" : "aspect-video object-cover");
  if (kind !== "image") {
    return <video src={url} controls preload="metadata" playsInline aria-label={attachment.name} className={cn(frame, "bg-black")} />;
  }
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Open photo ${attachment.name}`}
        className="block w-full cursor-zoom-in"
      >
        {/* Blob URLs can't go through next/image. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={attachment.name} className={frame} loading="lazy" decoding="async" />
      </button>
      {open && <Lightbox url={url} name={attachment.name} onClose={() => setOpen(false)} />}
    </>
  );
}

/** Full-screen photo viewer. Click outside, press Esc or use the close button to leave. */
function Lightbox({ url, name, onClose }: { url: string; name: string; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={name}
      onClick={onClose}
      className="fixed inset-0 z-[100] flex cursor-zoom-out items-center justify-center bg-black/90 p-4"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close photo"
        className="absolute right-4 top-4 flex size-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
      >
        <X className="h-5 w-5" />
      </button>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt={name} className="max-h-full max-w-full object-contain" onClick={(e) => e.stopPropagation()} />
    </div>
  );
}

function FileItem({ attachment }: { attachment: PostAttachment }) {
  const { url, missing } = useAttachmentUrl(attachment);

  return (
    <a
      href={url ?? undefined}
      download={attachment.name}
      aria-disabled={!url}
      className={cn(
        "flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm dark:border-white/10 dark:bg-white/5",
        url ? "hover:bg-gray-100 dark:hover:bg-white/10" : "pointer-events-none opacity-60",
      )}
    >
      <FileText className="h-4 w-4 shrink-0 text-black/60 dark:text-white/50" />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium text-black dark:text-white">{attachment.name}</span>
        <span className="block text-xs text-black/50 dark:text-white/40">
          {missing ? "Not available in this browser" : formatBytes(attachment.size)}
        </span>
      </span>
      {url && <Download className="h-4 w-4 shrink-0 text-black/60 dark:text-white/50" />}
    </a>
  );
}

/** Square preview of a stored photo, for the profile's Photos card. */
export function AttachmentThumb({ attachment }: { attachment: PostAttachment }) {
  const { url, missing } = useAttachmentUrl(attachment);
  const box = "aspect-square w-full bg-gray-200 dark:bg-white/10";
  if (missing) return <div className={box} />;
  if (!url) return <div className={cn(box, "animate-pulse")} aria-hidden />;
  return (
    // Blob URLs can't go through next/image.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt={attachment.name} className={cn(box, "object-cover")} loading="lazy" decoding="async" />
  );
}

/** Photos and videos in a grid, other files as download rows. */
export function PostAttachments({ attachments }: { attachments: PostAttachment[] }) {
  const media = attachments.filter((a) => attachmentKind(a.type) !== "file");
  const files = attachments.filter((a) => attachmentKind(a.type) === "file");
  if (attachments.length === 0) return null;

  return (
    <div className="space-y-2">
      {media.length > 0 && (
        <div className={cn("grid gap-2", media.length > 1 && "grid-cols-2")}>
          {media.map((a) => (
            <MediaItem key={a.id} attachment={a} single={media.length === 1} />
          ))}
        </div>
      )}
      {files.map((a) => (
        <FileItem key={a.id} attachment={a} />
      ))}
    </div>
  );
}
