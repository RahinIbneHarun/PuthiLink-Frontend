import { configureStore } from "@reduxjs/toolkit";
import { baseApi } from "@/services/baseApi";
import feedUiReducer from "@/features/feed/feedUiSlice";
import profileUiReducer from "@/features/profile/profileUiSlice";

//Registers reducers and middleware
export const makeStore = () => {
  return configureStore({
    reducer: {
      [baseApi.reducerPath]: baseApi.reducer,
      feedUi: feedUiReducer,
      profileUi: profileUiReducer,
    },

    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(baseApi.middleware),
  });
};

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
