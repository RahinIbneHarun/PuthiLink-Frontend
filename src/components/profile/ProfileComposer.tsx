"use client";

import { useState } from "react";
import { ImagePlus, SquarePen } from "lucide-react";
import { CreatePostDialog } from "@/components/feed/CreatePostDialog";
import { MyAvatar } from "@/components/profile/ProfileSideCards";
import { useMyProfile } from "@/lib/profile/use-profile";

const actionCls =
  "flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold text-foreground/85 transition-colors hover:bg-muted";

/** The "What's on your mind?" box. Opens the shared CreatePostDialog modal. */
export function ProfileComposer() {
  const { profile } = useMyProfile();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"post" | "media">("post");
  const firstName = profile?.name.split(" ")[0];

  const openModal = (nextMode: "post" | "media") => {
    setMode(nextMode);
    setOpen(true);
  };

  return (
    <section className="theme-card p-4">
      <div className="flex items-center gap-3">
        <MyAvatar />
        <button
          type="button"
          onClick={() => openModal("post")}
          className="min-w-0 flex-1 truncate rounded-full bg-muted px-4 py-2.5 text-left text-sm text-muted-foreground transition-colors hover:bg-muted/70"
        >
          {firstName ? `What’s on your mind, ${firstName}?` : "What’s on your mind?"}
        </button>
      </div>
      <div className="mt-3 flex gap-1 border-t border-gray-200 pt-2 dark:border-white/10">
        <button type="button" onClick={() => openModal("post")} className={actionCls}>
          <SquarePen className="h-5 w-5 text-pink-500 dark:text-pink-400" />
          Add Post
        </button>
        <button type="button" onClick={() => openModal("media")} className={actionCls}>
          <ImagePlus className="h-5 w-5 text-emerald-500 dark:text-emerald-400" />
          Photo / video
        </button>
      </div>
      <CreatePostDialog open={open} onOpenChange={setOpen} hideTrigger mode={mode} />
    </section>
  );
}
