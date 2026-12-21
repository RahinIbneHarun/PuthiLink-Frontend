import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

/**
 * Client-owned profile page state. Server data (the profile itself, posts,
 * friends) lives in RTK Query — this slice only holds UI state that has no
 * backend counterpart, mirroring `feedUiSlice`.
 */
export type ProfileTab = "posts" | "learning";

export interface ProfileUiState {
  activeTab: ProfileTab;
  editOpen: boolean;
}

const initialState: ProfileUiState = {
  activeTab: "posts",
  editOpen: false,
};

const profileUiSlice = createSlice({
  name: "profileUi",
  initialState,
  reducers: {
    setProfileTab(state, action: PayloadAction<ProfileTab>) {
      state.activeTab = action.payload;
    },
    openProfileEditor(state) {
      state.editOpen = true;
    },
    closeProfileEditor(state) {
      state.editOpen = false;
    },
  },
});

export const { setProfileTab, openProfileEditor, closeProfileEditor } = profileUiSlice.actions;

export default profileUiSlice.reducer;
