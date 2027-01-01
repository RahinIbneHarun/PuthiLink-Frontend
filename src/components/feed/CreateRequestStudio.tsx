"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Eraser,
  FileUp,
  Magnet,
  Share2,
  Upload,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { toast } from "sonner";
import { useGetFeedQuery } from "@/features/feed/feedApi";
import { useCreateLearningRequestMutation } from "@/features/learning-requests/learningRequestsApi";
import { useCreatePostMutation } from "@/features/posts/postsApi";
import { cn } from "@/lib/utils";

type StudioMode = "post" | "request";
type HighlighterColor = "green" | "blue" | "red" | "off";

const HIGHLIGHT_STYLES: Record<Exclude<HighlighterColor, "off">, string> = {
  green: "rgba(34, 197, 94, 0.32)",
  blue: "rgba(59, 130, 246, 0.32)",
  red: "rgba(239, 68, 68, 0.32)",
};

const inputCls =
  "w-full rounded-lg border border-border bg-background px-3.5 py-2 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

const smallInputCls =
  "w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

export function CreateRequestStudio() {
  const router = useRouter();
  const params = useSearchParams();
  const initialMode: StudioMode = params.get("mode") === "request" ? "request" : "post";

  const [mode, setMode] = useState<StudioMode>(initialMode);
  const [createPost, { isLoading: posting }] = useCreatePostMutation();
  const [createRequest, { isLoading: requesting }] = useCreateLearningRequestMutation();
  const { data: feedPage } = useGetFeedQuery({ page: 1 });

  const dynamicTopics = useMemo(() => {
    const set = new Set<string>();
    for (const item of feedPage?.items ?? []) {
      if (item.topic?.trim()) set.add(item.topic.trim());
    }
    return Array.from(set).sort();
  }, [feedPage]);

  // Post fields (backed by POST /api/posts)
  const [title, setTitle] = useState("");
  const [postType, setPostType] = useState<"ACADEMIC" | "NON_ACADEMIC">("ACADEMIC");
  const [chapter, setChapter] = useState("");
  const [lesson, setLesson] = useState("");
  const [topic, setTopic] = useState("");
  const [content, setContent] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [error, setError] = useState("");

  // Optional academic layout metadata (future backend fields)
  const [pageOrder, setPageOrder] = useState("roman");
  const [pageFrom, setPageFrom] = useState("");
  const [pageTo, setPageTo] = useState("");
  const [chFrom, setChFrom] = useState("");
  const [chTo, setChTo] = useState("");
  const [lsnFrom, setLsnFrom] = useState("");
  const [lsnTo, setLsnTo] = useState("");
  const [tier, setTier] = useState<"free" | "paid" | "premium">("free");

  // Request fields (backed by POST /api/learning-requests)
  const [reqTopic, setReqTopic] = useState("");
  const [reqChapter, setReqChapter] = useState("");
  const [reqLesson, setReqLesson] = useState("");
  const [reqDesc, setReqDesc] = useState("");

  // Canvas highlighter & zoom state
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [highlighter, setHighlighter] = useState<HighlighterColor>("green");
  const [hasStrokes, setHasStrokes] = useState(false);
  const [zoom, setZoom] = useState(1);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);

  const zoomIn = () => setZoom((z) => Math.min(3, Math.round((z + 0.25) * 100) / 100));
  const zoomOut = () => setZoom((z) => Math.max(0.5, Math.round((z - 0.25) * 100) / 100));
  const resetZoom = () => setZoom(1);

  const activeFile = files[activeIndex] ?? null;
  const activeIsImage = Boolean(activeFile?.type.startsWith("image/"));
  const activeIsPdf = Boolean(
    activeFile &&
      (activeFile.type === "application/pdf" ||
        activeFile.name.toLowerCase().endsWith(".pdf")),
  );

  // PDF rendering state (pdfjs-dist rendered onto the same canvas)
  const pdfDocRef = useRef<import("pdfjs-dist").PDFDocumentProxy | null>(null);
  const [pdfPage, setPdfPage] = useState(1);
  const [pdfPageCount, setPdfPageCount] = useState(0);
  const [pdfError, setPdfError] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfFallbackUrl, setPdfFallbackUrl] = useState<string | null>(null);

  const drawPdfPage = async (
    doc: import("pdfjs-dist").PDFDocumentProxy,
    pageNum: number,
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const page = await doc.getPage(pageNum);
    const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    const renderScale = Math.min(4, Math.max(3, dpr * 2));
    const viewport = page.getViewport({ scale: renderScale });

    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvas, canvasContext: ctx, viewport }).promise;
    setHasStrokes(false);
  };

  const redrawBase = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (activeIsPdf && pdfDocRef.current && !pdfError) {
      void drawPdfPage(pdfDocRef.current, pdfPage);
      return;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setHasStrokes(false);

    if (!activeFile || !activeFile.type.startsWith("image/")) return;

    const url = URL.createObjectURL(activeFile);
    const img = new window.Image();
    img.onload = () => {
      canvas.width = Math.max(1, Math.min(2000, img.naturalWidth || 900));
      canvas.height = Math.max(1, Math.min(2000, img.naturalHeight || 620));
      const scale = Math.min(canvas.width / img.width, canvas.height / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      const x = (canvas.width - w) / 2;
      const y = (canvas.height - h) / 2;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, x, y, w, h);
      URL.revokeObjectURL(url);
    };
    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
  };

  useEffect(() => {
    let cancelled = false;
    let fallbackObjectUrl: string | null = null;

    if (!activeIsPdf || !activeFile) {
      pdfDocRef.current = null;
      redrawBase();
      return;
    }

    (async () => {
      setPdfLoading(true);
      setPdfError(false);
      setPdfFallbackUrl(null);
      try {
        const pdfjsLib = await import("pdfjs-dist");
        pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        const data = await activeFile.arrayBuffer();
        const doc = await pdfjsLib.getDocument({ data }).promise;
        if (cancelled) {
          void doc.loadingTask?.destroy?.();
          return;
        }
        pdfDocRef.current = doc;
        setPdfPageCount(doc.numPages);
        setPdfPage(1);
        await drawPdfPage(doc, 1);
      } catch {
        if (!cancelled) {
          fallbackObjectUrl = URL.createObjectURL(activeFile);
          setPdfFallbackUrl(fallbackObjectUrl);
          setPdfError(true);
        }
      } finally {
        if (!cancelled) setPdfLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      if (fallbackObjectUrl) URL.revokeObjectURL(fallbackObjectUrl);
      if (pdfDocRef.current) {
        void pdfDocRef.current.loadingTask?.destroy?.();
        pdfDocRef.current = null;
      }
    };
    // Redraw / reload whenever the active file changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFile]);

  useEffect(() => {
    if (!activeIsPdf || !pdfDocRef.current || pdfError) return;
    void drawPdfPage(pdfDocRef.current, pdfPage);
    // Re-render only when the active PDF page changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pdfPage]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (highlighter === "off") return;
    const pt = getCanvasPoint(e);
    if (!pt) return;
    drawingRef.current = true;
    lastPointRef.current = pt;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || highlighter === "off") return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const pt = getCanvasPoint(e);
    const prev = lastPointRef.current;
    if (!canvas || !ctx || !pt || !prev) return;

    ctx.save();
    ctx.strokeStyle = HIGHLIGHT_STYLES[highlighter];
    ctx.lineWidth = Math.max(16, Math.round(canvas.width * 0.02));
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    ctx.restore();

    lastPointRef.current = pt;
    if (!hasStrokes) setHasStrokes(true);
  };

  const onPointerUp = () => {
    drawingRef.current = false;
    lastPointRef.current = null;
  };

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []).slice(0, 5);
    if (!picked.length) return;
    setFiles(picked);
    setActiveIndex(0);
    setPdfPage(1);
    setPdfPageCount(0);
    setPdfError(false);
    setPdfLoading(false);
    setPdfFallbackUrl(null);
    e.target.value = "";
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Page link copied");
    } catch {
      toast.error("Couldn't copy link");
    }
  };

  const buildUploadFiles = async (): Promise<File[]> => {
    const canvas = canvasRef.current;
    if (!hasStrokes || !canvas || (activeFile && !activeIsImage && !activeIsPdf)) {
      return files;
    }

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/png"),
    );
    if (!blob) return files;

    const baseName = activeFile ? activeFile.name.replace(/\.[^.]+$/, "") : "canvas-note";
    const annotated = new File([blob], `${baseName}-annotated.png`, { type: "image/png" });
    if (files.length === 0) return [annotated];
    if (activeIsPdf) return [annotated, ...files].slice(0, 5);
    return files.map((f, i) => (i === activeIndex ? annotated : f));
  };

  const submitPost = async () => {
    setError("");
    const trimmedTitle = title.trim();
    const trimmedTopic = topic.trim();
    const trimmedContent = content.trim();
    if (!trimmedTitle || !trimmedTopic || !trimmedContent) {
      setError("Title, topic, and content are required.");
      return;
    }

    try {
      const uploadFiles = await buildUploadFiles();
      await createPost({
        title: trimmedTitle,
        content: trimmedContent,
        postType,
        topic: trimmedTopic,
        ...(chapter.trim() ? { chapter: chapter.trim() } : {}),
        ...(lesson.trim() ? { lesson: lesson.trim() } : {}),
        visibility: "public",
        ...(uploadFiles.length ? { files: uploadFiles } : {}),
      }).unwrap();

      toast.success("Uploaded to Newsfeed");
      router.push("/feed");
    } catch {
      setError("Couldn't publish post. Please try again.");
    }
  };

  const submitRequest = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    if (!reqTopic.trim() || !reqDesc.trim()) {
      setError("Topic and description are required.");
      return;
    }

    try {
      await createRequest({
        topic: reqTopic.trim(),
        ...(reqChapter.trim() ? { chapter: reqChapter.trim() } : {}),
        ...(reqLesson.trim() ? { lesson: reqLesson.trim() } : {}),
        description: reqDesc.trim(),
      }).unwrap();

      toast.success("Learning request submitted");
      router.push("/feed");
    } catch {
      setError("Couldn't submit learning request. Please try again.");
    }
  };

  const pageOrderLabel =
    pageOrder === "roman" ? "Roman (I)" : pageOrder === "dot" ? "Dot (1.0)" : "Numeric (1)";

  return (
    <div className="w-full space-y-5">
      {/* Top action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <Link
          href="/feed"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
        >
          <ArrowLeft className="size-3.5" />
          Back to Newsfeed
        </Link>

        <h1 className="font-serif text-2xl font-normal tracking-tight sm:text-3xl">
          Create &amp; Request Post
        </h1>

        <div className="inline-flex items-center gap-1 rounded-lg border border-border bg-card p-1">
          <button
            type="button"
            onClick={() => {
              setError("");
              setMode("post");
            }}
            className={cn(
              "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
              mode === "post"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            Post (Draw &amp; Edit)
          </button>
          <button
            type="button"
            onClick={() => {
              setError("");
              setMode("request");
            }}
            className={cn(
              "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
              mode === "request"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            Request Post
          </button>
        </div>
      </div>

      {mode === "post" ? (
        <section className="theme-card space-y-5 p-5 sm:p-6">
          {/* Card header */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-serif text-2xl font-normal text-foreground">
                Draw &amp; Editing Page
              </h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Upload PDF, Image, PPTX, or PPT, highlight with RGB pens, and declare chapters &amp; page numbers.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
              >
                <Share2 className="size-3.5" />
                Share
              </button>
              <button
                type="button"
                disabled={posting}
                onClick={submitPost}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
              >
                <Upload className="size-3.5" />
                {posting ? "Uploading..." : "Upload to Newsfeed"}
              </button>
            </div>
          </div>

          {/* Toolbar strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/40 px-3.5 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted">
                <FileUp className="size-3.5 text-primary" />
                PDF / Image / PPTX / PPT
                <input
                  type="file"
                  multiple
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.pptx,.ppt"
                  onChange={handleFiles}
                  className="sr-only"
                />
              </label>

              <button
                type="button"
                disabled
                title="Coming in a future update"
                className="inline-flex h-8 cursor-not-allowed items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-medium text-muted-foreground opacity-70"
              >
                <Magnet className="size-3.5" />
                Magnet (Future)
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">Highlighter:</span>
              {(["green", "blue", "red"] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setHighlighter((cur) => (cur === c ? "off" : c))}
                  aria-pressed={highlighter === c}
                  className={cn(
                    "rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize transition-colors",
                    c === "green" &&
                      (highlighter === c
                        ? "border-emerald-600 bg-emerald-100 text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-200"
                        : "border-border bg-card text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300"),
                    c === "blue" &&
                      (highlighter === c
                        ? "border-blue-600 bg-blue-100 text-blue-900 dark:bg-blue-900/50 dark:text-blue-200"
                        : "border-border bg-card text-blue-700 hover:bg-blue-50 dark:text-blue-300"),
                    c === "red" &&
                      (highlighter === c
                        ? "border-red-600 bg-red-100 text-red-900 dark:bg-red-900/50 dark:text-red-200"
                        : "border-border bg-card text-red-700 hover:bg-red-50 dark:text-red-300"),
                  )}
                >
                  {c}
                </button>
              ))}
              {hasStrokes && (
                <button
                  type="button"
                  onClick={redrawBase}
                  className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  <Eraser className="size-3" />
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* 2-column workspace */}
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(340px,1fr)]">
            {/* Left — Canvas Preview */}
            <div className="flex flex-col rounded-xl border border-border bg-muted/30 p-3">
              <div
                onWheel={(e) => {
                  if (!e.ctrlKey && !e.metaKey) return;
                  e.preventDefault();
                  if (e.deltaY < 0) zoomIn();
                  else zoomOut();
                }}
                className="relative max-h-[75vh] overflow-auto rounded-lg border border-border bg-white"
              >
                <canvas
                  ref={canvasRef}
                  width={900}
                  height={620}
                  onPointerDown={onPointerDown}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  onPointerLeave={onPointerUp}
                  style={{ width: `${zoom * 100}%`, maxWidth: "none" }}
                  className={cn(
                    "block h-auto touch-none",
                    highlighter !== "off" ? "cursor-crosshair" : "cursor-default",
                  )}
                />
                {!activeFile && !hasStrokes && (
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-muted-foreground">
                    <p className="text-sm font-medium">Canvas preview</p>
                    <p className="mt-1 text-xs">
                      Upload an image or PDF to preview and highlight directly, or sketch on this blank sheet.
                    </p>
                  </div>
                )}
                {activeIsPdf && pdfLoading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-card/90 text-xs text-muted-foreground">
                    Rendering PDF preview…
                  </div>
                )}
                {activeIsPdf && pdfError && pdfFallbackUrl && (
                  <iframe
                    src={pdfFallbackUrl}
                    title={activeFile?.name ?? "PDF preview"}
                    className="absolute inset-0 h-full w-full bg-white"
                  />
                )}
                {activeFile && !activeIsImage && !activeIsPdf && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-card/95 p-6 text-center">
                    <FileUp className="size-8 text-primary" />
                    <p className="mt-2 max-w-full truncate text-sm font-semibold text-foreground">
                      {activeFile.name}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {(activeFile.size / 1024).toFixed(0)} KB · attached on upload (browsers cannot render PowerPoint files inline without backend conversion).
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-1">
                <p className="font-mono text-xs text-muted-foreground">
                  {activeIsPdf && pdfPageCount > 0
                    ? `Page ${pdfPage} of ${pdfPageCount} • ${pageOrderLabel}`
                    : `Page ${files.length ? activeIndex + 1 : 1} of ${files.length || 1} • ${pageOrderLabel}`}
                </p>

                <div className="flex items-center gap-2">
                  <div className="inline-flex items-center overflow-hidden rounded-md border border-border bg-card">
                    <button
                      type="button"
                      onClick={zoomOut}
                      disabled={zoom <= 0.5}
                      aria-label="Zoom out"
                      className="px-2 py-1 text-foreground hover:bg-muted disabled:opacity-40"
                    >
                      <ZoomOut className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={resetZoom}
                      title="Reset zoom to 100%"
                      className="border-x border-border px-2 py-1 font-mono text-[11px] text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      {Math.round(zoom * 100)}%
                    </button>
                    <button
                      type="button"
                      onClick={zoomIn}
                      disabled={zoom >= 3}
                      aria-label="Zoom in"
                      className="px-2 py-1 text-foreground hover:bg-muted disabled:opacity-40"
                    >
                      <ZoomIn className="size-3.5" />
                    </button>
                  </div>

                  {activeIsPdf && pdfPageCount > 1 ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={pdfPage <= 1}
                        onClick={() => setPdfPage((p) => Math.max(1, p - 1))}
                        className="rounded border border-border bg-card px-2 py-0.5 text-xs disabled:opacity-40"
                      >
                        Prev
                      </button>
                      <button
                        type="button"
                        disabled={pdfPage >= pdfPageCount}
                        onClick={() => setPdfPage((p) => Math.min(pdfPageCount, p + 1))}
                        className="rounded border border-border bg-card px-2 py-0.5 text-xs disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  ) : (
                    files.length > 1 && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={activeIndex <= 0}
                          onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                          className="rounded border border-border bg-card px-2 py-0.5 text-xs disabled:opacity-40"
                        >
                          Prev
                        </button>
                        <button
                          type="button"
                          disabled={activeIndex >= files.length - 1}
                          onClick={() => setActiveIndex((i) => Math.min(files.length - 1, i + 1))}
                          className="rounded border border-border bg-card px-2 py-0.5 text-xs disabled:opacity-40"
                        >
                          Next
                        </button>
                      </div>
                    )
                  )}
                </div>
              </div>
            </div>

            {/* Right — Metadata Form */}
            <div className="space-y-3">
              <div>
                <label htmlFor="studio-title" className="mb-1 block text-xs font-medium text-foreground">
                  Title *
                </label>
                <input
                  id="studio-title"
                  type="text"
                  required
                  maxLength={200}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Passive Cooling in Terracotta Courtyards"
                  className={inputCls}
                />
              </div>

              <div>
                <label htmlFor="studio-category" className="mb-1 block text-xs font-medium text-foreground">
                  Category
                </label>
                <select
                  id="studio-category"
                  value={postType}
                  onChange={(e) => setPostType(e.target.value as "ACADEMIC" | "NON_ACADEMIC")}
                  className={inputCls}
                >
                  <option value="ACADEMIC">Academic</option>
                  <option value="NON_ACADEMIC">Non-Academic</option>
                </select>
              </div>

              <input
                type="text"
                value={chapter}
                onChange={(e) => setChapter(e.target.value)}
                placeholder="Chapter Name (full or not)"
                aria-label="Chapter Name"
                className={inputCls}
              />

              <input
                type="text"
                value={lesson}
                onChange={(e) => setLesson(e.target.value)}
                placeholder="Lesson Name (full or not)"
                aria-label="Lesson Name"
                className={inputCls}
              />

              <div className="space-y-1.5">
                <input
                  type="text"
                  required
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Topic * (full or not)"
                  aria-label="Topic"
                  className={inputCls}
                />
                {dynamicTopics.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {dynamicTopics.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTopic(t)}
                        className={cn(
                          "rounded-full border px-2 py-0.5 text-[11px] transition-colors",
                          topic.trim().toLowerCase() === t.toLowerCase()
                            ? "border-transparent bg-primary text-primary-foreground"
                            : "border-border text-muted-foreground hover:bg-muted hover:text-foreground",
                        )}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <textarea
                rows={3}
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write notes, summary, or explanation... *"
                aria-label="Post content"
                className={inputCls}
              />

              {/* Page & range metadata (future backend persistence) */}
              <div className="grid grid-cols-[1.4fr_1fr_1fr] items-center gap-2">
                <select
                  value={pageOrder}
                  onChange={(e) => setPageOrder(e.target.value)}
                  aria-label="Page Order"
                  className={smallInputCls}
                >
                  <option value="roman">Page Order: Roman</option>
                  <option value="numeric">Page Order: Numeric</option>
                  <option value="dot">Page Order: Dot</option>
                </select>
                <input
                  value={pageFrom}
                  onChange={(e) => setPageFrom(e.target.value)}
                  placeholder="From"
                  aria-label="Page from"
                  className={smallInputCls}
                />
                <input
                  value={pageTo}
                  onChange={(e) => setPageTo(e.target.value)}
                  placeholder="To"
                  aria-label="Page to"
                  className={smallInputCls}
                />
              </div>

              <div className="grid grid-cols-[auto_1fr_1fr_auto_1fr_1fr] items-center gap-1.5 text-xs">
                <span className="text-muted-foreground">Ch:</span>
                <input value={chFrom} onChange={(e) => setChFrom(e.target.value)} placeholder="From" className={smallInputCls} />
                <input value={chTo} onChange={(e) => setChTo(e.target.value)} placeholder="To" className={smallInputCls} />
                <span className="pl-1 text-muted-foreground">Lsn:</span>
                <input value={lsnFrom} onChange={(e) => setLsnFrom(e.target.value)} placeholder="From" className={smallInputCls} />
                <input value={lsnTo} onChange={(e) => setLsnTo(e.target.value)} placeholder="To" className={smallInputCls} />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2">
                <span className="text-xs font-medium text-muted-foreground">Tier (Ad Future):</span>
                <div className="flex items-center gap-1">
                  {(["free", "paid", "premium"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTier(t)}
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize transition-colors",
                        tier === t
                          ? "bg-primary text-primary-foreground"
                          : "border border-border bg-card text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <p className="text-xs text-destructive" role="alert">
                  {error}
                </p>
              )}
            </div>
          </div>
        </section>
      ) : (
        <section className="theme-card mx-auto max-w-2xl space-y-5 p-6">
          <div>
            <h2 className="font-serif text-2xl font-normal text-foreground">
              Request a Learning Post
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Ask creators to publish notes, slides, or explanations on a topic.
            </p>
          </div>

          <form onSubmit={submitRequest} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="req-studio-topic" className="text-xs font-medium text-foreground">
                Topic *
              </label>
              <input
                id="req-studio-topic"
                required
                value={reqTopic}
                onChange={(e) => setReqTopic(e.target.value)}
                placeholder="e.g. Data Structures"
                className={inputCls}
              />
              {dynamicTopics.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-1">
                  {dynamicTopics.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setReqTopic(t)}
                      className={cn(
                        "rounded-full border px-2 py-0.5 text-[11px] transition-colors",
                        reqTopic.trim().toLowerCase() === t.toLowerCase()
                          ? "border-transparent bg-primary text-primary-foreground"
                          : "border-border text-muted-foreground hover:bg-muted hover:text-foreground",
                      )}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="req-studio-chapter" className="text-xs font-medium text-foreground">
                  Chapter
                </label>
                <input
                  id="req-studio-chapter"
                  value={reqChapter}
                  onChange={(e) => setReqChapter(e.target.value)}
                  placeholder="e.g. Graph Algorithms"
                  className={inputCls}
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="req-studio-lesson" className="text-xs font-medium text-foreground">
                  Lesson
                </label>
                <input
                  id="req-studio-lesson"
                  value={reqLesson}
                  onChange={(e) => setReqLesson(e.target.value)}
                  placeholder="e.g. Dijkstra Algorithm"
                  className={inputCls}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="req-studio-desc" className="text-xs font-medium text-foreground">
                Description *
              </label>
              <textarea
                id="req-studio-desc"
                required
                rows={4}
                value={reqDesc}
                onChange={(e) => setReqDesc(e.target.value)}
                placeholder="Describe what notes or explanation you're looking for..."
                className={inputCls}
              />
            </div>

            {error && (
              <p className="text-xs text-destructive" role="alert">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2">
              <Link
                href="/feed"
                className="inline-flex h-9 items-center rounded-lg border border-border px-4 text-xs font-medium hover:bg-muted"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={requesting}
                className="inline-flex h-9 items-center rounded-lg bg-primary px-5 text-xs font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60"
              >
                {requesting ? "Submitting..." : "Submit Request"}
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
