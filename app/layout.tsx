import type { Metadata } from "next";
import { Suspense } from "react";
import { Inter, JetBrains_Mono, Literata, Source_Serif_4 } from "next/font/google";
import "./globals.css";
import { Header } from "./components/Header";
import { Footer } from "./components/Footer";
import { SideNav } from "./components/SideNav";
import { Analytics } from "./components/Analytics";
import { getStoryNames } from "./lib/posts";
import { site } from "./lib/site";

// Inter as a variable font (all weights in one file), like starterstory.com.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["500"],
  // Only the admin textareas use it, so don't preload it on every public page.
  preload: false,
});

// Test only: reading fonts for the article text, see ?font= below. Not preloaded; the browser fetches them only when used.
const sourceSerif = Source_Serif_4({ variable: "--font-source-serif", subsets: ["latin"], axes: ["opsz"], preload: false });
const literata = Literata({ variable: "--font-literata", subsets: ["latin"], axes: ["opsz"], preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name}: real people building with AI`,
    template: `%s · ${site.name}`,
  },
  description: site.description,
  openGraph: {
    siteName: site.name,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    creator: "@bretkerrones",
  },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const storyNames = await getStoryNames();
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${jetbrains.variable} ${sourceSerif.variable} ${literata.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col font-sans">
        {/* Test only: ?theme=<name> swaps the palette (theme-* classes in globals.css). Remove after deciding. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `var t=new URLSearchParams(location.search).get("theme");if(t)t.split("-").forEach(function(n){if(["petrol","green","lime","yellow","aqua","pink","white","black","forest","blue"].includes(n))document.documentElement.classList.add("theme-"+n)});var f=new URLSearchParams(location.search).get("font");if(f==="serif"||f==="literata")document.documentElement.classList.add("font-test-"+f)`,
          }}
        />
        {/* Before the first paint: the side navigation as the visitor left it (SideNav.tsx). */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem("sidenav")==="open")document.documentElement.dataset.sidenav="open"}catch(e){}`,
          }}
        />
        <Header storyNames={storyNames} />
        <SideNav />
        <div className="beside-sidenav flex flex-1 flex-col">
          <main className="flex-1">{children}</main>
          <Footer />
        </div>
        {/* Analytics reads the URL (usePathname), which only exists at request time. */}
        <Suspense fallback={null}>
          <Analytics />
        </Suspense>
      </body>
    </html>
  );
}
