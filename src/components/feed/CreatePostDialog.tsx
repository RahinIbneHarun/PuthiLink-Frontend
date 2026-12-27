"use client";

import { useEffect, useMemo, useState } from "react";
import { ImagePlus, PenSquare, X } from "lucide-react";
import { toast } from "sonner";
import { useGetFeedQuery } from "@/features/feed/feedApi";
import { useCreatePostMutation } from "@/features/posts/postsApi";
import { cn } from "@/lib/utils";

const inputCls =
  "w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

/** Button + centered modal dialog to create a post (POST /posts). */
export function CreatePostDialog() {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [postType, setPostType] = useState<"ACADEMIC" | "NON_ACADEMIC">("ACADEMIC");
  const [topic, setTopic] = useState("");
  const [chapter, setChapter] = useState("");
  const [lesson, setLesson] = useState("");
  const [content, setContent] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState("");

  const [createPost, { isLoading }] = useCreatePostMutation();
  const { data: feedPage } = useGetFeedQuery({ page: 1 });

  const dynamicTopics = useMemo(() => {
    const set = new Set<string>();
    for (const item of feedPage?.items ?? []) {
      if (item.topic?.trim()) set.add(item.topic.trim());
    }
    return Array.from(set).sort();
  }, [feedPage]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []).slice(0, 5);
    setFiles(picked);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    const trimmedTitle = title.trim();
    const trimmedTopic = topic.trim();
    const trimmedContent = content.trim();
    if (!trimmedTitle || !trimmedTopic || !trimmedContent) {
      setError("Title, topic, and content are required.");
      return;
    }

    try {
      await createPost({
        title: trimmedTitle,
        content: trimmedContent,
        postType,
        topic: trimmedTopic,
        ...(chapter.trim() ? { chapter: chapter.trim() } : {}),
        ...(lesson.trim() ? { lesson: lesson.trim() } : {}),
        visibility: "public",
        ...(files.length ? { files } : {}),
      }).unwrap();

      toast.success("Post published");
      setTitle("");
      setTopic("");
      setChapter("");
      setLesson("");
      setContent("");
      setFiles([]);
      setOpen(false);
    } catch {
      setError("Couldn't publish post. Please try again.");
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
      >
        <PenSquare className="size-4" />
        Create Post
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-post-title"
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
              <h2 id="create-post-title" className="text-base font-semibold">
                Create a Post
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close modal"
                className="inline-flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              <div className="space-y-1.5">
                <label htmlFor="post-title" className="text-xs font-medium text-foreground">
                  Title *
                </label>
                <input
                  id="post-title"
                  type="text"
                  required
                  maxLength={200}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Understanding React Hooks"
                  className={inputCls}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="post-type" className="text-xs font-medium text-foreground">
                    Post Type *
                  </label>
                  <select
                    id="post-type"
                    value={postType}
                    onChange={(e) => setPostType(e.target.value as "ACADEMIC" | "NON_ACADEMIC")}
                    className={inputCls}
                  >
                    <option value="ACADEMIC">Academic</option>
                    <option value="NON_ACADEMIC">Non-Academic</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="post-topic" className="text-xs font-medium text-foreground">
                    Topic *
                  </label>
                  <input
                    id="post-topic"
                    type="text"
                    required
                    maxLength={150}
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g. Web Development"
                    className={inputCls}
                  />
                </div>
              </div>

              {dynamicTopics.length > 0 && (
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Existing topics">
                  {dynamicTopics.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTopic(t)}
                      aria-pressed={topic.trim().toLowerCase() === t.toLowerCase()}
                      className={cn(
                        "rounded-full border px-2.5 py-0.5 text-xs transition-colors",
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

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="post-chapter" className="text-xs font-medium text-foreground">
                    Chapter
                  </label>
                  <input
                    id="post-chapter"
                    type="text"
                    maxLength={150}
                    value={chapter}
                    onChange={(e) => setChapter(e.target.value)}
                    placeholder="e.g. React"
                    className={inputCls}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="post-lesson" className="text-xs font-medium text-foreground">
                    Lesson
                  </label>
                  <input
                    id="post-lesson"
                    type="text"
                    maxLength={150}
                    value={lesson}
                    onChange={(e) => setLesson(e.target.value)}
                    placeholder="e.g. useState"
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="post-content" className="text-xs font-medium text-foreground">
                  Content *
                </label>
                <textarea
                  id="post-content"
                  required
                  rows={4}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Write your notes, explanation, or update..."
                  className={inputCls}
                />
              </div>

              <div className="space-y-1.5">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border px-3.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
                  <ImagePlus className="size-4" />
                  <span>{files.length ? `${files.length} image(s) selected` : "Attach images (up to 5)"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={handleFiles}
                    className="sr-only"
                  />
                </label>
              </div>

              {error && (
                <p className="text-xs text-destructive" role="alert">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="inline-flex h-9 items-center rounded-full border border-border px-4 text-xs font-medium hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="inline-flex h-9 items-center rounded-full bg-primary px-5 text-xs font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60"
                >
                  {isLoading ? "Publishing..." : "Publish"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
