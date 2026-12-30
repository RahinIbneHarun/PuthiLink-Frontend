"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CornerDownRight, Loader2, Send, Trash2 } from "lucide-react";
import { Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  useAddCommentMutation,
  useDeleteCommentMutation,
  useGetCommentRepliesQuery,
} from "@/features/social/socialApi";
import type { FeedComment } from "@/interfaces/feed.interface";
import { relativeTime } from "@/lib/feed/utils";
import { useCreator, useCurrentUserId } from "@/lib/feed/use-creators";
import { usePostComments } from "@/lib/feed/use-posts";
import { CreatorAvatar } from "./CreatorAvatar";

const MAX_LENGTH = 1000;
/** Comments longer than this are clamped with a "See more" toggle. */
const CLAMP_CHARS = 180;

/**
 * Facebook-style comments: only the newest `previewCount` comments show inline;
 * the rest live in a dialog with its own scroll area so long threads never
 * stretch the feed.
 */
export function CommentsSection({
  postId,
  postTitle,
  previewCount = 2,
  autoFocus,
}: {
  postId: string;
  postTitle?: string;
  previewCount?: number;
  autoFocus?: boolean;
}) {
  const allComments = usePostComments(postId);
  const comments = allComments.filter((c) => !c.parentCommentId);
  const [dialogOpen, setDialogOpen] = useState(false);
  const preview = comments.slice(-previewCount);
  const hidden = comments.length - preview.length;

  return (
    <div className="space-y-3">
      {hidden > 0 && (
        <button
          type="button"
          onClick={() => setDialogOpen(true)}
          className="text-sm font-semibold text-muted-foreground hover:text-foreground hover:underline"
        >
          View all {comments.length} comments
        </button>
      )}

      {comments.length === 0 ? (
        <p className="text-sm text-muted-foreground">No comments yet. Start the conversation.</p>
      ) : (
        <ul className="space-y-3">
          {preview.map((c) => (
            <CommentItem key={c.id} comment={c} />
          ))}
        </ul>
      )}

      <CommentForm postId={postId} autoFocus={autoFocus} />

      <Sheet open={dialogOpen} onOpenChange={setDialogOpen}>
        <SheetContent side="center" className="flex max-h-[85vh] flex-col overflow-hidden p-0">
          <SheetHeader className="border-b border-border pb-4">
            <SheetTitle>Comments ({comments.length})</SheetTitle>
            {postTitle && <SheetDescription className="line-clamp-1 pr-8">{postTitle}</SheetDescription>}
          </SheetHeader>
          <CommentThread comments={comments} />
          <div className="border-t border-border p-4">
            <CommentForm postId={postId} autoFocus />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

/** Scrollable full list; jumps to the bottom when a new comment is added. */
function CommentThread({ comments }: { comments: FeedComment[] }) {
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [comments.length]);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
      <ul className="space-y-3">
        {comments.map((c) => (
          <CommentItem key={c.id} comment={c} />
        ))}
      </ul>
      <div ref={endRef} />
    </div>
  );
}

function CommentForm({
  postId,
  parentCommentId,
  autoFocus,
  placeholder = "Write a comment…",
  compact,
  onSubmitted,
}: {
  postId: string;
  parentCommentId?: string;
  autoFocus?: boolean;
  placeholder?: string;
  compact?: boolean;
  onSubmitted?: () => void;
}) {
  const [addComment, { isLoading }] = useAddCommentMutation();
  const [text, setText] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;
    try {
      await addComment({
        postId,
        text: trimmed,
        ...(parentCommentId ? { parentCommentId } : {}),
      }).unwrap();
      setText("");
      onSubmitted?.();
    } catch {
      // keep text so the user can retry
    }
  };

  return (
    <form onSubmit={submit} className="flex items-end gap-2">
      <span
        className={`flex shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground ${
          compact ? "size-6 text-[10px]" : "size-8 text-xs"
        }`}
      >
        Y
      </span>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          // Enter posts, Shift+Enter adds a new line.
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            void submit(e);
          }
        }}
        autoFocus={autoFocus}
        rows={1}
        maxLength={MAX_LENGTH}
        placeholder={placeholder}
        aria-label={placeholder}
        className={`max-h-32 flex-1 resize-none rounded-2xl border border-border bg-muted/50 px-4 text-sm outline-none placeholder:text-muted-foreground focus:bg-background focus:ring-2 focus:ring-ring/30 ${
          compact ? "min-h-8 py-1.5" : "min-h-9 py-2"
        }`}
      />
      <button
        type="submit"
        disabled={!text.trim() || isLoading}
        aria-label={parentCommentId ? "Post reply" : "Post comment"}
        className={`inline-flex shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity disabled:opacity-40 ${
          compact ? "size-8" : "size-9"
        }`}
      >
        {isLoading ? <Loader2 className="size-3.5 animate-spin" /> : <Send className="size-4" />}
      </button>
    </form>
  );
}

function RepliesList({
  commentId,
  onReplyCountChange,
}: {
  commentId: string;
  onReplyCountChange?: (total: number) => void;
}) {
  const [limit, setLimit] = useState(10);
  const { data, isLoading, isFetching, isError, refetch } = useGetCommentRepliesQuery({
    commentId,
    page: 1,
    limit,
  });

  useEffect(() => {
    if (data && onReplyCountChange) {
      onReplyCountChange(data.pagination.total);
    }
  }, [data, onReplyCountChange]);

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 py-1.5 text-xs text-muted-foreground">
        <Loader2 className="size-3.5 animate-spin" /> Loading replies…
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex items-center gap-2 py-1 text-xs text-muted-foreground">
        <span>Couldn&apos;t load replies.</span>
        <button type="button" onClick={() => refetch()} className="font-medium text-foreground hover:underline">
          Retry
        </button>
      </div>
    );
  }

  const items = data?.items ?? [];
  const hasMore = Boolean(data?.nextPage);

  if (items.length === 0) return null;

  return (
    <div className="space-y-2.5">
      <ul className="space-y-2.5">
        {items.map((reply) => (
          <CommentItem key={reply.id} comment={reply} isReply parentCommentId={commentId} />
        ))}
      </ul>
      {hasMore && (
        <button
          type="button"
          onClick={() => setLimit((l) => l + 10)}
          disabled={isFetching}
          className="inline-flex items-center gap-1.5 pl-8 text-xs font-semibold text-muted-foreground hover:text-foreground hover:underline disabled:opacity-60"
        >
          {isFetching && <Loader2 className="size-3 animate-spin" />}
          Load more replies
        </button>
      )}
    </div>
  );
}

function CommentItem({
  comment,
  isReply,
  parentCommentId,
}: {
  comment: FeedComment;
  isReply?: boolean;
  parentCommentId?: string;
}) {
  const [deleteComment] = useDeleteCommentMutation();
  const [expanded, setExpanded] = useState(false);
  const [replyOpen, setReplyOpen] = useState(false);
  const [repliesOpen, setRepliesOpen] = useState(false);
  const [knownReplyCount, setKnownReplyCount] = useState<number | undefined>(comment.replyCount);
  const author = useCreator(comment.authorId);
  const currentUserId = useCurrentUserId();
  // Backend comments always carry a user_id, so ownership is a comparison;
  // the `!authorId` fallback covers payloads where it's omitted for "me".
  const isMine = !comment.authorId || comment.authorId === currentUserId;
  const isLong = comment.text.length > CLAMP_CHARS;
  const text = isLong && !expanded ? `${comment.text.slice(0, CLAMP_CHARS).trimEnd()}…` : comment.text;
  const avatarSize = isReply ? 24 : 32;
  const replyCount = knownReplyCount ?? comment.replyCount ?? 0;

  return (
    <li className="flex items-start gap-2">
      {author ? (
        <Link href={`/feed/creator/${author.id}`} className="shrink-0">
          <CreatorAvatar creator={author} size={avatarSize} />
        </Link>
      ) : (
        <span
          className={`flex shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground ${
            isReply ? "size-6 text-[10px]" : "size-8 text-xs"
          }`}
        >
          Y
        </span>
      )}
      <div className="min-w-0 flex-1">
        <div className="inline-block max-w-full rounded-2xl bg-muted/60 px-3 py-2">
          {author ? (
            <Link href={`/feed/creator/${author.id}`} className="text-xs font-semibold hover:underline">
              {comment.authorName}
            </Link>
          ) : (
            <span className="text-xs font-semibold">{comment.authorName}</span>
          )}
          <p className="whitespace-pre-wrap break-words text-sm leading-5">
            {text}
            {isLong && (
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                className="ml-1 font-semibold text-muted-foreground hover:underline"
              >
                {expanded ? "See less" : "See more"}
              </button>
            )}
          </p>
        </div>
        <div className="mt-1 flex items-center gap-3 px-3 text-xs text-muted-foreground">
          <time suppressHydrationWarning dateTime={comment.createdAt}>
            {relativeTime(comment.createdAt)}
          </time>
          {!isReply && (
            <button
              type="button"
              onClick={() => setReplyOpen((v) => !v)}
              className="font-semibold hover:text-foreground hover:underline"
            >
              Reply
            </button>
          )}
          {isMine && (
            <button
              type="button"
              onClick={() =>
                deleteComment({
                  postId: comment.postId,
                  commentId: comment.id,
                  ...(parentCommentId ? { parentCommentId } : {}),
                })
              }
              className="inline-flex items-center gap-1 hover:text-destructive"
            >
              <Trash2 className="size-3" /> Delete
            </button>
          )}
        </div>

        {!isReply && (replyCount > 0 || repliesOpen || replyOpen) && (
          <div className="mt-2 space-y-2 border-l border-border/70 pl-3">
            {replyCount > 0 && (
              <button
                type="button"
                onClick={() => setRepliesOpen((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground hover:underline"
              >
                <CornerDownRight className="size-3" />
                {repliesOpen
                  ? "Hide replies"
                  : `View ${replyCount} ${replyCount === 1 ? "reply" : "replies"}`}
              </button>
            )}

            {repliesOpen && (
              <RepliesList
                commentId={comment.id}
                onReplyCountChange={setKnownReplyCount}
              />
            )}

            {replyOpen && (
              <CommentForm
                postId={comment.postId}
                parentCommentId={comment.id}
                autoFocus
                compact
                placeholder={`Reply to ${comment.authorName || "comment"}…`}
                onSubmitted={() => {
                  setReplyOpen(false);
                  setRepliesOpen(true);
                }}
              />
            )}
          </div>
        )}
      </div>
    </li>
  );
}
