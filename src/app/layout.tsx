import type { Metadata, Viewport } from "next";
import { Instrument_Sans, Manrope, Red_Hat_Mono } from "next/font/google";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

const instrumentSans = Instrument_Sans({
  variable: "--font-instrument-sans",
  subsets: ["latin"],
  display: "swap",
});

const redHatMono = Red_Hat_Mono({
  variable: "--font-red-hat-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "VicSmart — YouTube Production Studio",
    template: "%s · VicSmart",
  },
  description:
    "Video editing, thumbnails, scripts, SEO and channel management from a solo YouTube production studio.",
};

export const viewport: Viewport = {
  themeColor: "#FAF8FF",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${manrope.variable} ${instrumentSans.variable} ${redHatMono.variable} h-full`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
