"use client";

import { useEffect, useMemo, useState } from "react";
import { HelpCircle, X } from "lucide-react";
import { toast } from "sonner";
import { useGetFeedQuery } from "@/features/feed/feedApi";
import { useCreateLearningRequestMutation } from "@/features/learning-requests/learningRequestsApi";
import { cn } from "@/lib/utils";

const inputCls =
  "w-full rounded-lg border border-border bg-background px-3.5 py-2.5 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

/** Button + centered modal dialog to create a learning request (POST /learning-requests). */
export function RequestPostDialog() {
  const [open, setOpen] = useState(false);
  const [topic, setTopic] = useState("");
  const [chapter, setChapter] = useState("");
  const [lesson, setLesson] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  const [createRequest, { isLoading }] = useCreateLearningRequestMutation();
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

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    const trimmedTopic = topic.trim();
    const trimmedDesc = description.trim();
    if (!trimmedTopic || !trimmedDesc) {
      setError("Topic and description are required.");
      return;
    }

    try {
      await createRequest({
        topic: trimmedTopic,
        ...(chapter.trim() ? { chapter: chapter.trim() } : {}),
        ...(lesson.trim() ? { lesson: lesson.trim() } : {}),
        description: trimmedDesc,
      }).unwrap();

      toast.success("Learning request submitted");
      setTopic("");
      setChapter("");
      setLesson("");
      setDescription("");
      setOpen(false);
    } catch {
      setError("Couldn't submit learning request. Please try again.");
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
      >
        <HelpCircle className="size-4 text-primary" />
        Request Post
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
            aria-labelledby="request-post-title"
            className="w-full max-w-lg rounded-xl border border-border bg-card p-6 text-card-foreground shadow-xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
              <h2 id="request-post-title" className="font-serif text-xl font-normal">
                Request a Learning Post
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
                <label htmlFor="req-topic" className="text-xs font-medium text-foreground">
                  Topic *
                </label>
                <input
                  id="req-topic"
                  type="text"
                  required
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. Data Structures"
                  className={inputCls}
                />
                {dynamicTopics.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1" role="group" aria-label="Existing topics">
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
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="req-chapter" className="text-xs font-medium text-foreground">
                    Chapter
                  </label>
                  <input
                    id="req-chapter"
                    type="text"
                    value={chapter}
                    onChange={(e) => setChapter(e.target.value)}
                    placeholder="e.g. Graph Algorithms"
                    className={inputCls}
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="req-lesson" className="text-xs font-medium text-foreground">
                    Lesson
                  </label>
                  <input
                    id="req-lesson"
                    type="text"
                    value={lesson}
                    onChange={(e) => setLesson(e.target.value)}
                    placeholder="e.g. Dijkstra Algorithm"
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="req-desc" className="text-xs font-medium text-foreground">
                  Description *
                </label>
                <textarea
                  id="req-desc"
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe what notes or explanation you're looking for..."
                  className={inputCls}
                />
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
                  {isLoading ? "Submitting..." : "Submit Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
