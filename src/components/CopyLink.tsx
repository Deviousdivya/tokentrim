"use client";

import { useState } from "react";

export default function CopyLink({ tweet }: { tweet: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="row">
      <button
        className="btn ghost"
        onClick={async () => {
          await navigator.clipboard.writeText(window.location.href);
          setCopied(true);
        }}
      >
        {copied ? "Link copied" : "Copy share link"}
      </button>
      <a
        className="btn ghost"
        target="_blank"
        rel="noopener noreferrer"
        href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(tweet)}`}
      >
        Share on X
      </a>
    </div>
  );
}
