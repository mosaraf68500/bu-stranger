'use client';

import { useState } from 'react';
import { Check, Download, Link2, Share2 } from 'lucide-react';
import { Button } from '@/shared/ui/button';

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M24 12.07C24 5.41 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.8-4.7 4.54-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.5c-1.5 0-1.96.93-1.96 1.89v2.26h3.32l-.53 3.5h-2.8V24C19.62 23.1 24 18.1 24 12.07" />
    </svg>
  );
}

interface ShareActionsProps {
  shareUrl: string;
  imageUrl: string;
  title: string;
  fileName: string;
}

export function ShareActions({ shareUrl, imageUrl, title, fileName }: ShareActionsProps) {
  const [copied, setCopied] = useState(false);
  const [sharing, setSharing] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(shareUrl).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  /** Mobile: share the actual image file (best for Facebook/Instagram stories). Desktop: share the link. */
  const nativeShare = async () => {
    setSharing(true);
    try {
      const blob = await fetch(imageUrl).then((r) => r.blob());
      const file = new File([blob], fileName, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title, text: `${title} ${shareUrl}` });
      } else if (navigator.share) {
        await navigator.share({ title, url: shareUrl });
      } else {
        await copy();
      }
    } catch {
      /* user cancelled */
    } finally {
      setSharing(false);
    }
  };

  const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;

  return (
    <div className="grid gap-2.5">
      <a
        href={facebookUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-14 items-center justify-center gap-2.5 rounded-2xl bg-[#1877F2] px-6 font-semibold text-white transition hover:brightness-110"
      >
        <FacebookIcon className="size-5" /> Share on Facebook
      </a>
      <div className="grid grid-cols-3 gap-2.5">
        <a
          href={`${imageUrl}&download=1`}
          download={fileName}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl glass text-sm font-semibold transition hover:bg-white/[0.08]"
        >
          <Download className="size-4" /> Save
        </a>
        <Button variant="secondary" className="h-12" onClick={nativeShare} loading={sharing}>
          {!sharing && <Share2 className="size-4" />} Share
        </Button>
        <Button variant="secondary" className="h-12" onClick={copy}>
          {copied ? <Check className="size-4 text-emerald-300" /> : <Link2 className="size-4" />}
          {copied ? 'Copied' : 'Link'}
        </Button>
      </div>
    </div>
  );
}
