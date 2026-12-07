import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

/**
 * Client-owned feed state: ranking preferences and live UI counters.
 * Server data (posts, saved, notifications…) lives in RTK Query instead —
 * this slice holds only what has no backend counterpart.
 */
export interface FeedUiState {
  /** Posts the viewer marked "Not interested" (hidden from the feed). */
  hidden: string[];
  topicAffinity: Record<string, number>;
  creatorAffinity: Record<string, number>;
  birthdayReminders: boolean;
  /** "[X] new posts" pills bumped by the SSE stream, cleared when opened. */
  newPostCounts: Record<string, number>;
}

const initialState: FeedUiState = {
  hidden: [],
  topicAffinity: {},
  creatorAffinity: {},
  birthdayReminders: true,
  newPostCounts: {},
};

const feedUiSlice = createSlice({
  name: "feedUi",
  initialState,
  reducers: {
    markInterested(state, action: PayloadAction<{ topic: string; creatorId: string }>) {
      const { topic, creatorId } = action.payload;
      state.topicAffinity[topic] = (state.topicAffinity[topic] ?? 0) + 1;
      state.creatorAffinity[creatorId] = (state.creatorAffinity[creatorId] ?? 0) + 1;
    },
    markNotInterested(
      state,
      action: PayloadAction<{ postId: string; topic: string; creatorId: string }>,
    ) {
      const { postId, topic, creatorId } = action.payload;
      if (!state.hidden.includes(postId)) state.hidden.push(postId);
      state.topicAffinity[topic] = (state.topicAffinity[topic] ?? 0) - 1;
      state.creatorAffinity[creatorId] = (state.creatorAffinity[creatorId] ?? 0) - 1;
    },
    undoNotInterested(
      state,
      action: PayloadAction<{ postId: string; topic: string; creatorId: string }>,
    ) {
      const { postId, topic, creatorId } = action.payload;
      state.hidden = state.hidden.filter((id) => id !== postId);
      state.topicAffinity[topic] = (state.topicAffinity[topic] ?? 0) + 1;
      state.creatorAffinity[creatorId] = (state.creatorAffinity[creatorId] ?? 0) + 1;
    },
    setBirthdayReminders(state, action: PayloadAction<boolean>) {
      state.birthdayReminders = action.payload;
    },
    incrementNewPosts(state, action: PayloadAction<string>) {
      state.newPostCounts[action.payload] = (state.newPostCounts[action.payload] ?? 0) + 1;
    },
    clearNewPosts(state, action: PayloadAction<string>) {
      delete state.newPostCounts[action.payload];
    },
    /** Settings → "Reset feed preferences". */
    resetFeedPreferences(state) {
      state.hidden = [];
      state.topicAffinity = {};
      state.creatorAffinity = {};
    },
  },
});

export const {
  markInterested,
  markNotInterested,
  undoNotInterested,
  setBirthdayReminders,
  incrementNewPosts,
  clearNewPosts,
  resetFeedPreferences,
} = feedUiSlice.actions;

export default feedUiSlice.reducer;
