'use client';

import React, { useState } from 'react';
import { Share2, Link2, Check } from 'lucide-react';
import confetti from 'canvas-confetti';

interface ShareButtonProps {
  tokenName?: string;
  tokenSymbol?: string;
}

export default function ShareButton({ tokenName, tokenSymbol }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const triggerConfetti = () => {
    confetti({
      particleCount: 80,
      spread: 60,
      origin: { y: 0.7 },
      colors: ['#00FF66', '#FF3366', '#00D4FF', '#FFCC00', '#CC33FF'],
    });
  };

  const handleCopyLink = async () => {
    try {
      const url = typeof window !== 'undefined' ? window.location.origin : '';
      await navigator.clipboard.writeText(url);
      setCopied(true);
      triggerConfetti();
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text:', err);
    }
  };

  const shareText = `Watching live trades for ${tokenSymbol || 'token'} on Crypto Battle Arena! 🕹️📊`;
  const shareUrl = typeof window !== 'undefined' ? window.location.origin : '';

  const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
    shareText
  )}&url=${encodeURIComponent(shareUrl)}`;

  const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    shareUrl
  )}`;

  return (
    <div className="relative font-retro">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 px-4 py-1.5 bg-[#FAF7EE] hover:bg-[#2D2219]/5 dark:bg-[#070908] dark:hover:bg-[#00FF66]/10 text-[#2D2219] dark:text-[#00FF66] text-sm font-bold rounded border-2 border-[#2D2219] dark:border-[#00FF66] shadow-[2px_2px_0px_0px_currentColor] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_0px_currentColor]"
      >
        <Share2 className="w-4 h-4" />
        SHARE GAME
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />

          {/* Share Options Menu */}
          <div className="absolute right-0 mt-2 w-48 bg-[#FAF7EE] dark:bg-[#070908] border-2 border-[#2D2219] dark:border-[#00FF66] rounded shadow-[4px_4px_0px_0px_currentColor] z-50 p-1 flex flex-col gap-0.5">
            {/* Copy Link */}
            <button
              onClick={handleCopyLink}
              className="flex items-center gap-2.5 px-3 py-1.5 text-xs font-bold text-[#2D2219] dark:text-[#00FF66] hover:bg-[#2D2219] hover:text-[#FAF7EE] dark:hover:bg-[#00FF66] dark:hover:text-[#070908] rounded transition-colors text-left"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>COPIED LINK!</span>
                </>
              ) : (
                <>
                  <Link2 className="w-4 h-4" />
                  <span>COPY LINK</span>
                </>
              )}
            </button>

            {/* Share on Twitter/X */}
            <a
              href={twitterUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                triggerConfetti();
                setIsOpen(false);
              }}
              className="flex items-center gap-2.5 px-3 py-1.5 text-xs font-bold text-[#2D2219] dark:text-[#00FF66] hover:bg-[#2D2219] hover:text-[#FAF7EE] dark:hover:bg-[#00FF66] dark:hover:text-[#070908] rounded transition-colors"
            >
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
              </svg>
              SHARE ON X
            </a>

            {/* Share on Facebook */}
            <a
              href={facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                triggerConfetti();
                setIsOpen(false);
              }}
              className="flex items-center gap-2.5 px-3 py-1.5 text-xs font-bold text-[#2D2219] dark:text-[#00FF66] hover:bg-[#2D2219] hover:text-[#FAF7EE] dark:hover:bg-[#00FF66] dark:hover:text-[#070908] rounded transition-colors"
            >
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c4.56-.93 8-4.96 8-9.75z"/>
              </svg>
              SHARE ON FB
            </a>
          </div>
        </>
      )}
    </div>
  );
}
