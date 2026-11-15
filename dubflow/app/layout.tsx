import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { UserIdInitializer } from "@/components/UserIdInitializer";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "DubFlow",
  description:
    "DubFlow turns a video link into a dubbed video in your chosen language, complete with its script.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <UserIdInitializer />
        {children}
      </body>
    </html>
  );
}
