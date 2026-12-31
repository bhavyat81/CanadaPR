'use client';

interface MessageActionSheetProps {
  isOwnMessage: boolean;
  canDeleteForEveryone?: boolean;
  onReply: () => void;
  onCopy: () => void;
  onDeleteForMe: () => void;
  onDeleteForEveryone?: () => void;
  onReport?: () => void;
  onBlock?: () => void;
  onClose: () => void;
}

export default function MessageActionSheet({
  isOwnMessage,
  canDeleteForEveryone,
  onReply,
  onCopy,
  onDeleteForMe,
  onDeleteForEveryone,
  onReport,
  onBlock,
  onClose,
}: MessageActionSheetProps) {
  const row = (label: string, onClick: () => void, danger = false) => (
    <button
      onClick={onClick}
      className={`w-full min-h-[52px] px-6 text-left text-[16px] font-medium ${danger ? 'text-red-600' : 'text-gray-900'}`}
    >
      {label}
    </button>
  );

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/40" onClick={onClose}>
      <div className="bg-white rounded-t-2xl shadow-2xl w-full max-w-md pb-[calc(88px+env(safe-area-inset-bottom))]" onClick={(e) => e.stopPropagation()}>
        <div className="w-10 h-1 bg-gray-300 rounded-full mx-auto mt-3 mb-2" />
        {row('Reply', onReply)}
        {row('Copy', onCopy)}
        {row('Delete for me', onDeleteForMe, true)}
        {canDeleteForEveryone && onDeleteForEveryone && row('Delete for everyone', onDeleteForEveryone, true)}
        {!isOwnMessage && onReport && row('Report message', onReport)}
        {!isOwnMessage && onBlock && row('Block user', onBlock, true)}
        <button onClick={onClose} className="w-full min-h-[52px] px-6 text-[16px] text-gray-500">
          Cancel
        </button>
      </div>
    </div>
  );
}
