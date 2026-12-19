import type { Metadata } from "next";
import { Mona_Sans, Permanent_Marker } from "next/font/google";
import "./globals.css";

// Mona Sans with its width axis: wide cuts for display type, normal width for text.
const monaSans = Mona_Sans({
  variable: "--font-mona",
  subsets: ["latin"],
  axes: ["wdth"],
});

// One brush word per moment, never for running text.
const marker = Permanent_Marker({
  variable: "--font-marker",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  title: {
    default: "BloomLoop: floral waste recovery planning",
    template: "%s | BloomLoop",
  },
  description:
    "BloomLoop helps venues, decorators, collectors and recyclers plan floral waste recovery from before the event until the material is processed.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${monaSans.variable} ${marker.variable} antialiased`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
