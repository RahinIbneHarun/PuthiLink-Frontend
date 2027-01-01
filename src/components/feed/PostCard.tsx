"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MousePointerClick } from "lucide-react";
import { toast } from "sonner";
import type { FeedPost } from "@/interfaces/feed.interface";
import { creatorHref, filtersToQuery, relativeTime } from "@/lib/feed/utils";
import { cn } from "@/lib/utils";
import {
  useGetSavedPostsQuery,
  useSavePostMutation,
  useUnsavePostMutation,
} from "@/features/posts/postsApi";
import { usePostComments } from "@/lib/feed/use-posts";
import { useCreator, useCurrentUserId } from "@/lib/feed/use-creators";
import { PostAttachments } from "@/components/profile/PostAttachments";
import { CommentsSection } from "./CommentsSection";
import { CreatorAvatar } from "./CreatorAvatar";
import { FeedIcon } from "./FeedIcon";
import { FollowButton } from "./FollowButton";
import { InsightsDialog } from "./InsightsDialog";
import { PostMenu } from "./PostMenu";
import { ReactionBar } from "./ReactionBar";
import { ShareDialog, sharePost } from "./ShareDialog";
import { VersionBadge } from "./VersionBadge";
import { getMediaFileUrl } from "@/features/posts/postsApi";

export function PostCard({ post }: { post: FeedPost }) {
  const router = useRouter();
  const creator = useCreator(post.creatorId) ?? post.author;
  const currentUserId = useCurrentUserId();
  const { data: savedPosts } = useGetSavedPostsQuery();
  const [savePost, { isLoading: saving }] = useSavePostMutation();
  const [unsavePost, { isLoading: unsaving }] = useUnsavePostMutation();
  const isSaved = Boolean(post.savedAt) || Boolean(savedPosts?.some((s) => s.postId === post.id));
  const [shareOpen, setShareOpen] = useState(false);
  const [insightsOpen, setInsightsOpen] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const commentCount = usePostComments(post.id).length;

  if (!creator) return null;

  const contentHref = `/feed/content/${post.id}`;

  const onSave = async () => {
    if (saving || unsaving) return;
    try {
      if (isSaved) {
        await unsavePost(post.id).unwrap();
        toast("Removed from Saved");
      } else {
        await savePost(post.id).unwrap();
        toast.success("Post saved", {
          action: { label: "View", onClick: () => router.push("/feed/saved") },
        });
      }
    } catch {
      toast.error(isSaved ? "Couldn't remove saved post" : "Couldn't save post");
    }
  };


  const isImage = (type: string) => type === "image" || type.startsWith("image/");

  const images = (post.attachments ?? []).filter(
    (attachment) => isImage(attachment.type)
  );

  const otherAttachments = (post.attachments ?? []).filter(
    (attachment) => !isImage(attachment.type)
  );

  return (
    <article className="overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-xs transition-shadow duration-150 hover:shadow-md">
      {/* Creator header */}
      <header className="flex items-start gap-3 p-5 pb-2.5">
        <Link href={creatorHref(creator.id)} aria-label={`${creator.name}'s profile`}>
          <CreatorAvatar creator={creator} size={42} />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
            <Link
              href={creatorHref(creator.id)}
              className="truncate text-sm font-semibold hover:underline"
            >
              {creator.name}
            </Link>
            {creator.verified && (
              <FeedIcon name="approved" label="Verified" />
            )}
            <VersionBadge post={post} />
          </div>
          <p className="truncate font-mono text-xs text-muted-foreground">
            @{creator.handle} · <time suppressHydrationWarning dateTime={post.createdAt}>{relativeTime(post.createdAt)}</time>
          </p>
        </div>
        {creator.id !== currentUserId && (
          <FollowButton
            creatorId={creator.id}
            initialFollowing={creator.isFollowing}
            className="mt-1 shrink-0"
          />
        )}
        <PostMenu post={post} />
      </header>

      {/* Chapter • Topic taxonomy */}
      {(post.chapter || post.topic) && (
        <div className="flex flex-wrap items-center gap-1.5 px-5 text-xs">
          {post.chapter && (
            <Link
              href={`/feed${filtersToQuery({ chapter: post.chapter })}`}
              className="rounded-full bg-accent/60 px-2.5 py-0.5 font-mono text-[11px] font-medium text-foreground transition-colors hover:bg-accent"
            >
              {post.chapter}
            </Link>
          )}
          {post.chapter && post.topic && (
            <span aria-hidden className="text-muted-foreground">•</span>
          )}
          {post.topic && (
            <Link
              href={`/feed${filtersToQuery({ topic: post.topic })}`}
              className="rounded-full border border-border/80 px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {post.topic}
            </Link>
          )}
        </div>
      )}

      <div className="px-5 pb-3.5 pt-2.5">
        {post.title && (
          <h2 className="font-serif text-xl font-normal leading-snug tracking-tight sm:text-2xl">
            <Link href={contentHref} className="hover:underline">
              {post.title}
            </Link>
          </h2>
        )}
        {post.excerpt && <p className="mt-1.5 max-w-prose text-sm leading-relaxed text-muted-foreground">{post.excerpt}</p>}
      </div>

      {/* Post Images */}
      {images.length > 0 && (
        <div
          className={cn(
            "grid gap-2 px-4 pb-3",
            images.length === 1 ? "grid-cols-1" : "grid-cols-2"
          )}
        >
          {images.map((image) => (
            <img
              key={image.id}
              src={getMediaFileUrl(image.id)}
              alt={image.name || "Post image"}
              loading="lazy"
              className="w-full rounded-lg object-contain"
            />
          ))}
        </div>
      )}

      {/* Other Attachments (PDF, etc.) */}
      {otherAttachments.length > 0 && (
        <div className="px-4 pb-3">
          <PostAttachments attachments={otherAttachments} />
        </div>
      )}

      {/* Cover launcher */}
      {post.coverUrl && (
      <Link
        href={contentHref}
        className={cn(
          "group relative block overflow-hidden bg-muted",
          post.coverAspect === "4:3" ? "aspect-[4/3]" : "aspect-video",
        )}
        aria-label={`Open content: ${post.title || "post"}`}
      >
        <Image
          src={post.coverUrl}
          alt=""
          fill
          sizes="(min-width: 1024px) 640px, 100vw"
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
        <span className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors duration-300 group-hover:bg-black/35 group-focus-visible:bg-black/35">
          <span className="inline-flex translate-y-2 items-center gap-2 rounded-full bg-white/95 px-4 py-2 text-sm font-semibold text-neutral-900 opacity-0 shadow-lg transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
            <MousePointerClick className="size-4" /> Open Content
          </span>
        </span>
      </Link>
      )}

      {/* Actions */}
      <div className="space-y-3 p-5">
        <ReactionBar post={post} />
        <div className="flex items-center gap-1 border-t border-border pt-3 text-sm">
          <ActionButton
            onClick={onSave}
            active={isSaved}
            label={isSaved ? "Saved" : "Save"}
            title={isSaved ? "Remove from Saved" : "Save for later"}
          >
            <FeedIcon name="packaging" />
          </ActionButton>
          <ActionButton
            onClick={() => setCommentsOpen((v) => !v)}
            active={commentsOpen}
            label={commentCount ? `Comment · ${commentCount}` : "Comment"}
            title={commentsOpen ? "Hide comments" : "Show comments"}
          >
            <FeedIcon name={commentsOpen ? "coment-2" : "coment"} />
          </ActionButton>
          <ActionButton
            onClick={() => sharePost(post, () => setShareOpen(true))}
            label="Share"
            title="Share post"
          >
            <FeedIcon name="share" />
          </ActionButton>
          <ActionButton
            onClick={() => setInsightsOpen(true)}
            label="Insights"
            title="View post insights"
            className="ml-auto"
          >
            <FeedIcon name="insights-2" className="size-5" />
          </ActionButton>
        </div>
        {commentsOpen && (
          <div className="border-t border-border pt-3">
            <CommentsSection postId={post.id} postTitle={post.title} autoFocus />
          </div>
        )}
      </div>

      <ShareDialog post={post} open={shareOpen} onOpenChange={setShareOpen} />
      <InsightsDialog post={post} open={insightsOpen} onOpenChange={setInsightsOpen} />
    </article>
  );
}

function ActionButton({
  children,
  label,
  title,
  onClick,
  active,
  className,
}: {
  children: React.ReactNode;
  label: string;
  title: string;
  onClick: () => void;
  active?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-pressed={active}
      className={cn(
        "inline-flex h-9 items-center gap-2 rounded-lg px-3 font-medium transition-colors",
        active
          ? "bg-foreground/10 text-foreground"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
        className,
      )}
    >
      {children}
      {label}
    </button>
  );
}
