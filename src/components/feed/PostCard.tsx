"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Download, MousePointerClick, X } from "lucide-react";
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
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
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
          {images.map((image, idx) => (
            <button
              key={image.id}
              type="button"
              onClick={() => setLightboxIndex(idx)}
              aria-label={`View image ${idx + 1} full screen`}
              className="block w-full cursor-zoom-in overflow-hidden rounded-lg"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={getMediaFileUrl(image.id)}
                alt={image.name || "Post image"}
                loading="lazy"
                className="w-full rounded-lg object-contain transition-transform duration-200 hover:scale-[1.01]"
              />
            </button>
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
      {lightboxIndex !== null && images[lightboxIndex] && (
        <ImageLightbox
          images={images}
          index={lightboxIndex}
          onIndexChange={setLightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </article>
  );
}

function ImageLightbox({
  images,
  index,
  onIndexChange,
  onClose,
}: {
  images: { id: string; name?: string }[];
  index: number;
  onIndexChange: (next: number) => void;
  onClose: () => void;
}) {
  const hasMultiple = images.length > 1;
  const active = images[index];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (hasMultiple && e.key === "ArrowLeft") onIndexChange((index - 1 + images.length) % images.length);
      else if (hasMultiple && e.key === "ArrowRight") onIndexChange((index + 1) % images.length);
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [hasMultiple, images.length, index, onClose, onIndexChange]);

  if (!active) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={active.name || "Image preview"}
      onClick={onClose}
      className="fixed inset-0 z-[100] flex cursor-zoom-out items-center justify-center bg-black/90 p-4"
    >
      <div className="absolute right-4 top-4 flex items-center gap-2">
        <a
          href={getMediaFileUrl(active.id)}
          download={active.name || "post-image"}
          onClick={(e) => e.stopPropagation()}
          aria-label="Download image"
          title="Download image"
          className="flex size-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
        >
          <Download className="size-5" />
        </a>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          aria-label="Close image preview"
          className="flex size-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
        >
          <X className="size-5" />
        </button>
      </div>

      {hasMultiple && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onIndexChange((index - 1 + images.length) % images.length);
            }}
            aria-label="Previous image"
            className="absolute left-4 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <ChevronLeft className="size-5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onIndexChange((index + 1) % images.length);
            }}
            aria-label="Next image"
            className="absolute right-4 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <ChevronRight className="size-5" />
          </button>
          <span className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 font-mono text-xs text-white">
            {index + 1} / {images.length}
          </span>
        </>
      )}

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={getMediaFileUrl(active.id)}
        alt={active.name || "Post image"}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] max-w-[92vw] cursor-default object-contain"
      />
    </div>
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
