'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Share, X } from 'lucide-react';

export const CHAT_PHOTO_STATE = 'canada-chat-photo';

export default function ImageViewer({ src, onClose }: { src: string; onClose: () => void }) {
  const [scale, setScale] = useState(1);
  const [controls, setControls] = useState(true);
  const [dragY, setDragY] = useState(0);
  const pinchStart = useRef<number | null>(null);
  const startScale = useRef(1);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const closedByPop = useRef(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const distance = (touches: React.TouchList) => {
    const [a, b] = [touches[0], touches[1]];
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  };

  const closeViewer = () => {
    if (window.history.state?.canadaChatPhoto) {
      window.history.back();
      return;
    }
    onClose();
  };

  useEffect(() => {
    window.history.pushState({ canadaChatPhoto: true }, '');
    const onPop = () => {
      closedByPop.current = true;
      onCloseRef.current();
    };
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
    };
  }, []);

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

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[80] bg-black"
      data-chat-photo-viewer="true"
      onClick={() => setControls((value) => !value)}
    >
      {controls && (
        <div
          className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-3"
          style={{ paddingTop: 'max(12px, env(safe-area-inset-top))' }}
          onClick={(event) => event.stopPropagation()}
        >
          <button
            onClick={closeViewer}
            className="min-h-[44px] min-w-[44px] rounded-full bg-white/20 text-white inline-flex items-center justify-center"
            aria-label="Close photo"
          >
            <X className="w-6 h-6" strokeWidth={2} />
          </button>
          <button
            onClick={shareOrSave}
            className="min-h-[44px] px-4 rounded-full bg-white/20 text-white inline-flex items-center gap-2"
            aria-label="Save or share photo"
          >
            <Share className="w-5 h-5" strokeWidth={1.8} />
            Save
          </button>
        </div>
      )}
      <div
        className="h-full w-full overflow-hidden flex items-center justify-center"
        onTouchStart={(event) => {
          if (event.touches.length === 2) {
            pinchStart.current = distance(event.touches);
            startScale.current = scale;
            swipeStart.current = null;
            return;
          }
          swipeStart.current = { x: event.touches[0].clientX, y: event.touches[0].clientY };
        }}
        onTouchMove={(event) => {
          if (event.touches.length === 2 && pinchStart.current) {
            const next = startScale.current * (distance(event.touches) / pinchStart.current);
            setScale(Math.min(4, Math.max(1, next)));
            return;
          }
          if (scale === 1 && swipeStart.current && event.touches.length === 1) {
            const dy = event.touches[0].clientY - swipeStart.current.y;
            if (dy > 0) setDragY(dy);
          }
        }}
        onTouchEnd={() => {
          pinchStart.current = null;
          if (dragY > 120 && scale === 1) closeViewer();
          setDragY(0);
          swipeStart.current = null;
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt="Chat photo"
          className="max-w-full max-h-full object-contain"
          style={{
            transform: `translateY(${dragY}px) scale(${scale})`,
            transition: dragY || pinchStart.current ? 'none' : 'transform 0.15s ease-out',
          }}
          onClick={(event) => {
            event.stopPropagation();
            setControls((value) => !value);
          }}
        />
      </div>
    </div>,
    document.body
  );
}
