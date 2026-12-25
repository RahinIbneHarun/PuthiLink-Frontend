"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useCreatePostMutation, type NewPostInput } from "@/features/posts/postsApi";

const inputCls =
  "w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20";

const EMPTY: NewPostInput = {
  title: "",
  content: "",
  postType: "ACADEMIC",
  topic: "",
  chapter: "",
  lesson: "",
  visibility: "public",
};

/** Add Post form → POST /posts. On success the "Post" tag refetches the feed and profile. */
export function AddPostForm() {
  const router = useRouter();
  const [createPost, { isLoading }] = useCreatePostMutation();
  const [form, setForm] = useState<NewPostInput>(EMPTY);
  const set = <K extends keyof NewPostInput>(key: K, value: NewPostInput[K]) => setForm((f) => ({ ...f, [key]: value }));

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    try {
      await createPost({
        ...form,
        title: form.title.trim(),
        content: form.content.trim(),
        topic: form.topic.trim() || "General",
        chapter: form.chapter?.trim() || undefined,
        lesson: form.lesson?.trim() || undefined,
      }).unwrap();
      toast.success("Post published");
      router.push("/admin/profile");
    } catch {
      toast.error("Couldn't publish the post. Please try again.");
    }
  };

  return (
    <form onSubmit={onSubmit} className="theme-card space-y-4 p-5">
      <label className="block space-y-1 text-sm font-medium">
        <span>Title</span>
        <input required value={form.title} onChange={(e) => set("title", e.target.value)} className={inputCls} />
      </label>
      <label className="block space-y-1 text-sm font-medium">
        <span>Content</span>
        <textarea required rows={8} value={form.content} onChange={(e) => set("content", e.target.value)} className={inputCls} />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-sm font-medium">
          <span>Post type</span>
          <select
            value={form.postType}
            onChange={(e) => set("postType", e.target.value)}
            className={inputCls}
          >
            <option value="ACADEMIC">Academic</option>
            <option value="NON_ACADEMIC">Non-academic</option>
          </select>
        </label>
        <label className="space-y-1 text-sm font-medium">
          <span>Topic</span>
          <input required value={form.topic} onChange={(e) => set("topic", e.target.value)} className={inputCls} />
        </label>
        <label className="space-y-1 text-sm font-medium">
          <span>Chapter</span>
          <input value={form.chapter ?? ""} onChange={(e) => set("chapter", e.target.value)} className={inputCls} />
        </label>
        <label className="space-y-1 text-sm font-medium">
          <span>Lesson</span>
          <input value={form.lesson ?? ""} onChange={(e) => set("lesson", e.target.value)} className={inputCls} />
        </label>
      </div>
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isLoading}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
          Publish
        </button>
      </div>
    </form>
  );
}
