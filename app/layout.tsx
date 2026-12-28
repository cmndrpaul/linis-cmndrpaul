import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Linis condo cleaning",
  description: "Book a trusted cleaner for your condo unit.",
  // The picture for shared links is app/opengraph-image.jpg.
  openGraph: { type: "website", siteName: "Linis", title: "Linis condo cleaning", description: "Book a trusted cleaner for your condo unit." },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

// Runs before the first paint, so dark mode never flashes white. lib/prefs.ts saves the choice.
const theme = `(function(){var d=false;try{d=localStorage.getItem("theme")==="dark"}catch(e){}if(d)document.documentElement.dataset.theme="dark";var m=document.createElement("meta");m.name="theme-color";m.content=d?"#26301f":"#f6f2c4";document.head.appendChild(m)})()`;

// Phones show :active late, or not at all on a quick tap. This marks the touched button at once, and for at least 120 ms.
// app/globals.css shrinks what is marked. Scrolling cancels it.
const press = `(function(){var el,at;function off(now){var e=el,w=now?0:Math.max(0,120-(Date.now()-at));el=null;if(e)setTimeout(function(){if(e!==el)e.removeAttribute("data-press")},w)}
addEventListener("pointerdown",function(e){off(1);var t=e.target.closest&&e.target.closest("button,a,label");if(t){el=t;at=Date.now();t.setAttribute("data-press","")}},true);
addEventListener("pointerup",function(){off()},true);addEventListener("pointercancel",function(){off(1)},true)})()`;

// The back button: lib/back.ts must hear it before Next.js does, and listeners run in the order they were added.
const back = `addEventListener("popstate",function(e){if(window.linisBack)window.linisBack(e)},true)`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: theme + ";" + press + ";" + back }} /></head>
      <body>{children}</body>
    </html>
  );
}
