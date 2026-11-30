"use client";

import { Provider } from "react-redux";
import { use, useState } from "react";
import { io } from "next/cache";

import { makeStore } from "@/lib/store";

//Makes the Redux store available to React
export default function Providers({
  children,
}: {
  children: React.ReactNode;
}) {
  //use(io());

  const [store] = useState(makeStore);

  return (
    <Provider store={store}>
      {children}
    </Provider>
  );
}