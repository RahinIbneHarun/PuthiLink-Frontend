import type { FeedItem, FeedReaction } from "@/features/feed/feedApi";
import type { Post } from "@/features/posts/postsApi";
import type { FeedPost, ReactionType } from "@/interfaces/feed.interface";

const EXCERPT_LENGTH = 220;

const toExcerpt = (text: string) =>
  text.length > EXCERPT_LENGTH ? `${text.slice(0, EXCERPT_LENGTH).trimEnd()}…` : text;

/** Map UI ReactionType ↔ backend FeedReaction. */
export const UI_TO_API_REACTION: Record<ReactionType, FeedReaction> = {
  gold: "love",
  diamond: "wow",
  clap: "like",
  sad: "sad",
};

export function apiToUiReaction(r: FeedReaction | null | undefined): ReactionType | null {
  if (!r) return null;
  if (r === "love") return "gold";
  if (r === "wow") return "diamond";
  if (r === "like" || r === "haha") return "clap";
  if (r === "sad" || r === "angry") return "sad";
  return null;
}

function mapReactionCounts(
  counts?: Partial<Record<FeedReaction, number>>,
): Record<ReactionType, number> {
  return {
    gold: counts?.love ?? 0,
    diamond: counts?.wow ?? 0,
    clap: (counts?.like ?? 0) + (counts?.haha ?? 0),
    sad: (counts?.sad ?? 0) + (counts?.angry ?? 0),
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
    reactions: isPost ? mapReactionCounts(item.reactionCounts) : { gold: 0, diamond: 0, clap: 0, sad: 0 },
    versions: [{ version: 1, editedAt: item.createdAt, note: "Initial publish" }],
    insights: { viewCount: 0, cumulativeSeconds: 0, uniqueViewers: 0 },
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
    reactions: { gold: 0, diamond: 0, clap: 0, sad: 0 },
    versions: [{ version: 1, editedAt: post.updatedAt || post.createdAt, note: "Initial publish" }],
    insights: { viewCount: 0, cumulativeSeconds: 0, uniqueViewers: 0 },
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
