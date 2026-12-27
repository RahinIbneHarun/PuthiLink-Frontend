import type { FeedItem, FeedReaction } from "@/features/feed/feedApi";
import type { Post } from "@/features/posts/postsApi";
import type { FeedPost, ReactionType } from "@/interfaces/feed.interface";

const EXCERPT_LENGTH = 220;

const toExcerpt = (text: string) =>
  text.length > EXCERPT_LENGTH ? `${text.slice(0, EXCERPT_LENGTH).trimEnd()}…` : text;

/** Map UI ReactionType ↔ backend FeedReaction (1-to-1). */
export const UI_TO_API_REACTION: Record<ReactionType, FeedReaction> = {
  like: "like",
  love: "love",
  haha: "haha",
  sad: "sad",
  angry: "angry",
};

export function apiToUiReaction(r: FeedReaction | null | undefined): ReactionType | null {
  if (r === "like" || r === "love" || r === "haha" || r === "sad" || r === "angry") return r;
  return null;
}

function mapReactionCounts(
  counts?: Partial<Record<FeedReaction, number>>,
): Record<ReactionType, number> {
  return {
    like: counts?.like ?? 0,
    love: counts?.love ?? 0,
    haha: counts?.haha ?? 0,
    sad: counts?.sad ?? 0,
    angry: counts?.angry ?? 0,
  };
}

function extractInsights(raw: unknown) {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const nested = (obj.insights && typeof obj.insights === "object" ? obj.insights : obj) as Record<
    string,
    unknown
  >;
  return {
    viewCount: Number(nested.viewCount ?? nested.view_count ?? 0) || 0,
    cumulativeSeconds: Number(nested.cumulativeSeconds ?? nested.cumulative_seconds ?? 0) || 0,
    uniqueViewers: Number(nested.uniqueViewers ?? nested.unique_viewers ?? 0) || 0,
  };
}

/** Adapt a `feedApi` FeedItem into the UI's `FeedPost` shape. */
export function feedItemToFeedPost(item: FeedItem): FeedPost {
  const isPost = item.type === "POST";
  const fullName = `${item.author.firstName} ${item.author.lastName}`.trim() || "Unknown";
  const handle = fullName.toLowerCase().replace(/[^a-z0-9]+/g, "") || item.author.id.slice(0, 8);
  return {
    id: item.id,
    creatorId: item.author.id,
    author: {
      id: item.author.id,
      name: fullName,
      handle,
      avatarUrl: item.author.avatarUrl ?? undefined,
      headline: "",
      verified: false,
      isFollowing: item.author.isFollowing,
    },
    category: isPost && item.postType?.toLowerCase() === "non-academic" ? "non-academic" : "academic",
    subject: item.topic || "General",
    chapter: item.chapter ?? "",
    topic: item.topic || item.lesson || "General",
    title: item.title,
    excerpt: toExcerpt(item.content),
    body: item.content,
    coverUrl: isPost ? (item.thumbnailUrl ?? "") : "",
    coverAspect: "16:9",
    reactions: isPost
      ? mapReactionCounts(item.reactionCounts)
      : { like: 0, love: 0, haha: 0, sad: 0, angry: 0 },
    versions: [{ version: 1, editedAt: item.createdAt, note: "Initial publish" }],
    insights: extractInsights(item),
    attachments: isPost
      ? item.media.map((m) => ({
          id: m.id,
          name: "attachment",
          type: m.mediaType ?? "image/jpeg",
          size: 0,
          url: m.fileUrl,
        }))
      : undefined,
    createdAt: item.createdAt,
    myReaction: isPost ? apiToUiReaction(item.myReaction) : null,
    savedAt: null,
    notify: false,
  };
}

/** Adapt a `postsApi` Post into the UI's `FeedPost` shape. */
export function postToFeedPost(post: Post): FeedPost {
  return {
    id: post.id,
    creatorId: post.userId,
    category: post.postType?.toLowerCase() === "non-academic" ? "non-academic" : "academic",
    subject: post.topic || "General",
    chapter: post.chapter ?? "",
    topic: post.topic || post.lesson || "General",
    title: post.title,
    excerpt: toExcerpt(post.content),
    body: post.content,
    coverUrl: post.thumbnailUrl ?? "",
    coverAspect: "16:9",
    reactions: { like: 0, love: 0, haha: 0, sad: 0, angry: 0 },
    versions: [{ version: 1, editedAt: post.updatedAt || post.createdAt, note: "Initial publish" }],
    insights: extractInsights(post),
    attachments: post.media?.map((m) => ({
      id: m.id,
      name: m.fileName || "attachment",
      type: m.mediaType || "image/jpeg",
      size: 0,
      url: m.fileUrl,
    })),
    createdAt: post.createdAt,
    myReaction: null,
    savedAt: null,
    notify: false,
  };
}
