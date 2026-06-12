import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Geist_Mono } from "next/font/google";
import "./globals.css";

// Display/UI: a characterful grotesque. Data/labels: a precise monospace.
const display = Bricolage_Grotesque({
  variable: "--font-display",
  subsets: ["latin"],
  display: "swap",
});

const mono = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Hoist — No ads. Just the file.",
  description:
    "Paste a YouTube or Instagram link and download the video. Personal-use, ad-free, zero friction.",
  applicationName: "Hoist",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#09090b",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  // Let the violet glow bleed into the notch/home-indicator areas on phones.
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        {/* Fixed atmosphere layers sit behind all content. */}
        <div className="pv-glow" aria-hidden />
        <div className="pv-grain" aria-hidden />
        {children}
      </body>
    </html>
  );
}
