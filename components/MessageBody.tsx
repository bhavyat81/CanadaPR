'use client';

const URL_RE = /(https?:\/\/[^\s]+)/g;

function shortenUrl(url: string): string {
  try {
    const parsed = new URL(url);
    const path = parsed.pathname === '/' ? '' : parsed.pathname;
    const display = `${parsed.hostname}${path}`;
    return display.length > 42 ? `${display.slice(0, 39)}…` : display;
  } catch {
    return url.length > 42 ? `${url.slice(0, 39)}…` : url;
  }
}

export default function MessageBody({ text, own }: { text: string; own: boolean }) {
  const parts = text.split(URL_RE);
  return (
    <p className="text-sm whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
      {parts.map((part, index) => {
        if (!/^https?:\/\//i.test(part)) return <span key={index}>{part}</span>;
        return (
          <a
            key={index}
            href={part}
            target="_blank"
            rel="noopener noreferrer"
            className={`underline break-all ${own ? 'text-white' : 'text-red-700'}`}
            onClick={(event) => event.stopPropagation()}
          >
            {shortenUrl(part)}
          </a>
        );
      })}
    </p>
  );
}
