'use client';

import { useRef, useState } from 'react';
import { Share, X } from 'lucide-react';

export default function ImageViewer({ src, onClose }: { src: string; onClose: () => void }) {
  const [scale, setScale] = useState(1);
  const pinchStart = useRef<number | null>(null);
  const startScale = useRef(1);

  const distance = (touches: React.TouchList) => {
    const [a, b] = [touches[0], touches[1]];
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  };

  const shareOrSave = async () => {
    try {
      const response = await fetch(src);
      const blob = await response.blob();
      const file = new File([blob], 'canada-chat-photo.jpg', { type: blob.type || 'image/jpeg' });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Canada Chat photo' });
        return;
      }
    } catch {
      // Fall through to opening the image so the user can save it.
    }
    window.open(src, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-[70] bg-black flex flex-col">
      <div className="flex items-center justify-between px-3 pt-[env(safe-area-inset-top)]">
        <button onClick={onClose} className="min-h-[44px] min-w-[44px] text-white" aria-label="Close photo">
          <X className="w-6 h-6" strokeWidth={1.8} />
        </button>
        <button onClick={shareOrSave} className="min-h-[44px] px-3 text-white inline-flex items-center gap-2" aria-label="Save or share photo">
          <Share className="w-5 h-5" strokeWidth={1.8} />
          Save
        </button>
      </div>
      <div
        className="flex-1 overflow-hidden flex items-center justify-center"
        onTouchStart={(event) => {
          if (event.touches.length === 2) {
            pinchStart.current = distance(event.touches);
            startScale.current = scale;
          }
        }}
        onTouchMove={(event) => {
          if (event.touches.length === 2 && pinchStart.current) {
            const next = startScale.current * (distance(event.touches) / pinchStart.current);
            setScale(Math.min(4, Math.max(1, next)));
          }
        }}
        onTouchEnd={() => {
          pinchStart.current = null;
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt="Chat photo"
          className="max-w-full max-h-full object-contain"
          style={{ transform: `scale(${scale})`, transition: pinchStart.current ? 'none' : 'transform 0.15s ease-out' }}
        />
      </div>
    </div>
  );
}
