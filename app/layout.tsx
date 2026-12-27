import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Linis condo cleaning",
  description: "Book a trusted cleaner for your condo unit.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f6f2c4" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
