'use client';

import { useState, useEffect, useRef } from 'react';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { hapticLight, hapticError } from '@/lib/haptics';
import { compressChatImage, uploadChatImage } from '@/lib/chatMedia';

interface ChatInputProps {
  onSendMessage: (content: string, imageUrl?: string) => Promise<void>;
  groupKey?: string;
  disabled?: boolean;
  editingMessage?: { id: string; content: string } | null;
  onCancelEdit?: () => void;
  replyingTo?: { senderName: string; content: string; messageId: string } | null;
  onCancelReply?: () => void;
  userId?: string;
  onKeyboardOpen?: () => void;
}

export default function ChatInput({ onSendMessage, disabled, editingMessage, onCancelEdit, replyingTo, onCancelReply, userId, groupKey }: ChatInputProps) {
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [showPopup, setShowPopup] = useState(false);
  const [pendingPhoto, setPendingPhoto] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [photoError, setPhotoError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (editingMessage) {
      setMessage(editingMessage.content);
      inputRef.current?.focus();
    } else {
      setMessage('');
    }
  }, [editingMessage]);

  // Close popup when clicking outside
  useEffect(() => {
    if (!showPopup) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (popupRef.current && !popupRef.current.contains(e.target as Node)) {
        setShowPopup(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [showPopup]);

  const handleFocus = () => {
    // Scroll the input itself into view as a secondary fallback.
    // The parent component now handles scrolling to bottom via native keyboard events.
    formRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || sending) return;
    setSending(true);
    try {
      await onSendMessage(message.trim());
      setMessage('');
      hapticLight();
    } catch (err) {
      console.error('Send failed:', err);
      hapticError();
    } finally {
      setSending(false);
    }
  };

  const openPhoto = async (source: 'camera' | 'photos') => {
    setShowPopup(false);
    setPhotoError('');
    try {
      const photo = await Camera.getPhoto({
        quality: 80,
        width: 1600,
        resultType: CameraResultType.Uri,
        source: source === 'camera' ? CameraSource.Camera : CameraSource.Photos,
        correctOrientation: true,
      });
      if (!photo.webPath) return;
      setPendingPhoto(photo.webPath);
      setCaption('');
    } catch (err) {
      const messageText = err instanceof Error ? err.message : '';
      if (!/cancel/i.test(messageText)) {
        fileRef.current?.click();
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setPhotoError('Please choose a photo under 10 MB.');
      e.target.value = '';
      return;
    }
    setPendingPhoto(URL.createObjectURL(file));
    setCaption('');
    e.target.value = '';
  };

  const sendPendingPhoto = async () => {
    if (!pendingPhoto || !userId || !groupKey) return;
    setSending(true);
    setPhotoError('');
    try {
      const response = await fetch(pendingPhoto);
      const original = await response.blob();
      if (original.size > 10 * 1024 * 1024) throw new Error('Please choose a photo under 10 MB.');
      const compressed = await compressChatImage(original);
      const path = await uploadChatImage(groupKey, userId, compressed);
      await onSendMessage(caption.trim(), path);
      setPendingPhoto(null);
      setCaption('');
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Could not send this photo.');
    } finally {
      setSending(false);
    }
  };

  const isEditing = !!editingMessage;

  return (
    <div>
      {pendingPhoto && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-end justify-center">
          <div className="bg-white rounded-t-2xl w-full max-w-lg p-4 pb-[calc(16px+env(safe-area-inset-bottom))]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={pendingPhoto} alt="Selected" className="w-full max-h-[50vh] object-contain rounded-xl bg-black" />
            <input
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Add a caption"
              className="mt-3 w-full min-h-[48px] rounded-full border border-gray-200 px-4"
            />
            {photoError && <p className="text-sm text-red-600 mt-2">{photoError}</p>}
            <div className="mt-3 flex gap-3">
              <button onClick={() => setPendingPhoto(null)} className="flex-1 min-h-[48px] rounded-full bg-gray-100 font-semibold">Cancel</button>
              <button onClick={sendPendingPhoto} disabled={sending} className="flex-1 min-h-[48px] rounded-full bg-red-600 text-white font-semibold disabled:opacity-50">
                {sending ? 'Sending…' : 'Send'}
              </button>
            </div>
          </div>
        </div>
      )}

      {replyingTo && (
        <div className="flex items-center gap-2 px-4 py-1.5 bg-blue-50 dark:bg-blue-900/20 border-t border-blue-100 dark:border-blue-800 text-xs text-blue-700 dark:text-blue-300">
          <div className="flex-1 min-w-0">
            <span className="font-semibold">{replyingTo.senderName}: </span>
            <span className="truncate">{replyingTo.content || '📷 Image'}</span>
          </div>
          <button
            type="button"
            onClick={onCancelReply}
            className="font-semibold hover:text-blue-900 dark:hover:text-blue-100 flex-shrink-0"
          >
            ✕
          </button>
        </div>
      )}

      {isEditing && (
        <div className="flex items-center gap-2 px-4 py-1.5 bg-red-50 dark:bg-red-900/20 border-t border-red-100 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
          <span className="flex-1">✏️ Editing message</span>
          <button
            type="button"
            onClick={() => { setMessage(''); onCancelEdit?.(); }}
            className="font-semibold hover:text-red-900 dark:hover:text-red-100"
          >
            Cancel
          </button>
        </div>
      )}
      <form
        ref={formRef}
        onSubmit={handleSubmit}
        className="flex items-center space-x-2 p-3 bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border-t border-gray-200 dark:border-slate-700"
      >
        {/* "+" button with popup menu */}
        {!isEditing && (
          <div className="relative flex-shrink-0" ref={popupRef}>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/gif,image/webp,image/heic,image/heif"
              className="hidden"
              onChange={handleFileChange}
            />
            <button
              type="button"
              onClick={() => setShowPopup((v) => !v)}
              disabled={disabled || sending}
              className="bg-red-600 hover:bg-red-700 text-white rounded-full w-8 h-8 flex items-center justify-center disabled:opacity-50 transition-colors flex-shrink-0 shadow-sm"
              aria-label="Attach"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                <path fillRule="evenodd" d="M12 3.75a.75.75 0 01.75.75v6.75h6.75a.75.75 0 010 1.5h-6.75v6.75a.75.75 0 01-1.5 0v-6.75H4.5a.75.75 0 010-1.5h6.75V4.5a.75.75 0 01.75-.75z" clipRule="evenodd" />
              </svg>
            </button>

            {/* Popup menu */}
            {showPopup && (
              <div className="absolute bottom-full left-0 mb-2 bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-gray-200 dark:border-slate-600 overflow-hidden min-w-[180px] z-10">
                <button
                  type="button"
                  onClick={() => openPhoto('camera')}
                  className="w-full flex items-center gap-3 px-4 py-3 text-sm text-gray-700 dark:text-slate-200"
                >
                  <span>Camera</span>
                </button>
                <div className="h-px bg-gray-100 dark:bg-slate-700" />
                <button
                  type="button"
                  onClick={() => openPhoto('photos')}
                  className="w-full flex items-center gap-3 px-4 py-3 text-sm text-gray-700 dark:text-slate-200"
                >
                  <span>Photo library</span>
                </button>
              </div>
            )}
          </div>
        )}
        <input
          ref={inputRef}
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onFocus={handleFocus}

          placeholder={isEditing ? 'Edit your message…' : 'Type a message...'}
          disabled={disabled || sending}
          autoComplete="off"
          className="flex-1 border border-gray-300 dark:border-slate-600 rounded-full px-4 py-2 text-gray-900 dark:text-slate-100 bg-white dark:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!message.trim() || sending || disabled}
          className={`text-white rounded-full w-10 h-10 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:-translate-y-0.5 active:translate-y-0 flex-shrink-0 shadow-sm ${
            isEditing ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'
          }`}
        >
          {isEditing ? (
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
              <path fillRule="evenodd" d="M19.916 4.626a.75.75 0 01.208 1.04l-9 13.5a.75.75 0 01-1.154.114l-6-6a.75.75 0 011.06-1.06l5.353 5.353 8.493-12.739a.75.75 0 011.04-.208z" clipRule="evenodd" />
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
              <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
            </svg>
          )}
        </button>
      </form>
    </div>
  );
}
