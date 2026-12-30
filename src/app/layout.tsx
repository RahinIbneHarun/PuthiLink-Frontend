import type { Metadata } from "next";
<<<<<<< Updated upstream
import { Instrument_Sans, Instrument_Serif, Source_Code_Pro } from "next/font/google";
=======
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import ClientLayoutWrapper from "@/components/ClientLayoutWrapper";
import { ThemeProvider } from "@/providers/ThemeProvider";
>>>>>>> Stashed changes
import "./globals.css";
import Providers from "./providers";

const instrumentSans = Instrument_Sans({
  variable: "--font-instrument-sans",
  subsets: ["latin"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  weight: "400",
  subsets: ["latin"],
});

const sourceCodePro = Source_Code_Pro({
  variable: "--font-source-code-pro",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ProdTrix",
  description: "Learn, share and grow with creators on ProdTrix.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${instrumentSans.variable} ${instrumentSerif.variable} ${sourceCodePro.variable} h-full antialiased`}
    >
<<<<<<< Updated upstream
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <Providers>{children}</Providers>
=======
      <body className="min-h-full flex flex-col">
        <ThemeProvider>
          <Suspense fallback={<div className="min-h-screen bg-background" />}>
            <ClientLayoutWrapper>{children}</ClientLayoutWrapper>
          </Suspense>
        </ThemeProvider>
>>>>>>> Stashed changes
      </body>
    </html>
  );
}
