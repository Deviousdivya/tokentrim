import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { SITE_NAME, siteUrl } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: `${SITE_NAME}: find out how much of your LLM bill is waste`,
  description:
    "Free LLM cost optimizer. Describe your workload, see which cheaper model, prompt caching, batching and routing would cut your OpenAI, Anthropic, Gemini, Mistral, DeepSeek or Llama bill.",
  openGraph: { siteName: SITE_NAME, type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0a0f1c" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <div className="wrap">
          <header className="top">
            <Link className="brand" href="/">Token<b>Trim</b></Link>
            <span className="muted">Free · no login · by Meterline</span>
          </header>
          <main id="main">{children}</main>
          <footer>
            Prices are public list prices; see <a href="https://github.com/Deviousdivya/tokentrim/blob/main/PRICING_SOURCES.md">sources</a>.
            Estimates, not quotes. Meterline is a fictional company created for an assignment.
          </footer>
        </div>
      </body>
    </html>
  );
}
