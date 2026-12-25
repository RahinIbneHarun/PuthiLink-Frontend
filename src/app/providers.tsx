"use client";

import { useState } from "react";
import { Provider } from "react-redux";
import { ThemeProvider } from "next-themes";

import { makeStore } from "@/lib/store";

//Makes the Redux store and the light/dark theme available to React
export default function Providers({
  children,
}: {
  children: React.ReactNode;
}) {
  const [store] = useState(makeStore);

  return (
    <Provider store={store}>
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
        {children}
      </ThemeProvider>
    </Provider>
  );
}
