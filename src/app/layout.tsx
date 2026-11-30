import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BIOSPHERE AI | Interactive 3D Ecosystem Simulator",
  description:
    "Explore a living 3D tropical rainforest, run deterministic ecological experiments, and inspect biodiversity and trophic dynamics.",
};

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#070c0a",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-dvh bg-[#070c0a] text-[#ecf7f2] antialiased selection:bg-emerald-500/30 selection:text-emerald-100">
        {children}
      </body>
    </html>
  );
}
