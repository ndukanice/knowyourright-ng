import type { Metadata } from "next";
import { Fraunces, Geist } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "KnowYourRight NG",
  description: "Ask questions about the Nigerian Constitution",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Browser extensions such as Grammarly add attributes to these two tags
    // before React loads. This ignores that, for these tags only.
    <html
      suppressHydrationWarning
      lang="en"
      className={`${geistSans.variable} ${fraunces.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
