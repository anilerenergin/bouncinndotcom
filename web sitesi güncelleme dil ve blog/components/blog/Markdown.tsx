import type { ReactNode } from 'react';

/*
 * A small, safe Markdown renderer for blog posts. No raw HTML is ever rendered:
 * everything becomes React elements, so pasted text cannot inject scripts.
 *
 * Supported (this is also the cheat sheet shown in the admin editor):
 *   ## Heading            → section heading (numbered, listed in the table of contents)
 *   ### Subheading
 *   - item / 1. item      → lists
 *   > quote               → pull quote
 *   ![alt](url "caption") → image on its own line, optional caption
 *   :::tip Title          → tip box, closed with a line containing only :::
 *   **bold**, *italic*, [link](url)
 */

export type TocItem = { id: string; text: string };

export function slugify(text: string) {
  const map: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', İ: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };
  return text
    .replace(/['’‘`]/g, '')
    .toLocaleLowerCase('tr')
    .replace(/[çğıİöşüâîû]/g, (ch) => map[ch] || ch)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function safeHref(url: string) {
  const trimmed = url.trim();
  if (/^(https?:|mailto:)/i.test(trimmed) || trimmed.startsWith('/') || trimmed.startsWith('#')) return trimmed;
  return null;
}

/** Inline formatting: links, bold, italic. */
function inline(text: string, keyPrefix: string): ReactNode[] {
  const out: ReactNode[] = [];
  const pattern = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let i = 0;
  while ((match = pattern.exec(text))) {
    if (match.index > last) out.push(text.slice(last, match.index));
    const key = `${keyPrefix}-${i++}`;
    if (match[1] !== undefined) {
      const href = safeHref(match[2]);
      const external = href?.startsWith('http');
      out.push(
        href ? (
          <a
            key={key}
            href={href}
            {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            className="text-white underline decoration-[#FF3332]/70 underline-offset-[3px] hover:decoration-[#FF3332]"
          >
            {match[1]}
          </a>
        ) : (
          match[1]
        ),
      );
    } else if (match[3] !== undefined) {
      out.push(
        <strong key={key} className="font-semibold text-white">
          {match[3]}
        </strong>,
      );
    } else if (match[4] !== undefined) {
      out.push(<em key={key}>{match[4]}</em>);
    }
    last = pattern.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

type Block =
  | { type: 'h2' | 'h3' | 'p' | 'quote'; text: string }
  | { type: 'ul' | 'ol'; items: string[] }
  | { type: 'img'; alt: string; src: string; caption?: string }
  | { type: 'tip'; title: string; text: string };

function parse(source: string): Block[] {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const blocks: Block[] = [];
  let para: string[] = [];
  const flush = () => {
    if (para.length) blocks.push({ type: 'p', text: para.join(' ') });
    para = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      flush();
      continue;
    }
    if (trimmed.startsWith(':::')) {
      flush();
      const title = trimmed.replace(/^:::\s*tip\s*/i, '').replace(/^:::\s*/, '').trim();
      const body: string[] = [];
      while (i + 1 < lines.length && lines[i + 1].trim() !== ':::') body.push(lines[++i].trim());
      i++; // skip closing :::
      blocks.push({ type: 'tip', title, text: body.filter(Boolean).join(' ') });
      continue;
    }
    const heading = /^(#{2,3})\s+(.*)$/.exec(trimmed);
    if (heading) {
      flush();
      blocks.push({ type: heading[1].length === 2 ? 'h2' : 'h3', text: heading[2].trim() });
      continue;
    }
    const image = /^!\[([^\]]*)\]\((\S+?)(?:\s+"([^"]*)")?\)$/.exec(trimmed);
    if (image) {
      flush();
      blocks.push({ type: 'img', alt: image[1], src: image[2], caption: image[3] });
      continue;
    }
    if (/^>\s?/.test(trimmed)) {
      flush();
      const quote: string[] = [trimmed.replace(/^>\s?/, '')];
      while (i + 1 < lines.length && /^>\s?/.test(lines[i + 1].trim())) quote.push(lines[++i].trim().replace(/^>\s?/, ''));
      blocks.push({ type: 'quote', text: quote.join(' ') });
      continue;
    }
    if (/^[-*]\s+/.test(trimmed) || /^\d+[.)]\s+/.test(trimmed)) {
      flush();
      const ordered = /^\d/.test(trimmed);
      const re = ordered ? /^\d+[.)]\s+/ : /^[-*]\s+/;
      const items: string[] = [trimmed.replace(re, '')];
      while (i + 1 < lines.length && re.test(lines[i + 1].trim())) items.push(lines[++i].trim().replace(re, ''));
      blocks.push({ type: ordered ? 'ol' : 'ul', items });
      continue;
    }
    para.push(trimmed);
  }
  flush();
  return blocks;
}

/** Table-of-contents entries (the ## headings) in reading order. */
export function tocFromMarkdown(source: string): TocItem[] {
  const seen = new Map<string, number>();
  return parse(source)
    .filter((b): b is { type: 'h2'; text: string } => b.type === 'h2')
    .map((b) => {
      let id = slugify(b.text) || 'bolum';
      const n = seen.get(id) || 0;
      seen.set(id, n + 1);
      if (n) id = `${id}-${n + 1}`;
      return { id, text: b.text.replace(/\*\*/g, '') };
    });
}

export function Markdown({ source }: { source: string }) {
  const blocks = parse(source);
  const toc = tocFromMarkdown(source);
  let h2 = 0;

  return (
    <>
      {blocks.map((block, index) => {
        const key = `b${index}`;
        switch (block.type) {
          case 'h2': {
            const item = toc[h2++];
            return (
              <h2
                key={key}
                id={item?.id}
                className="mt-14 flex scroll-mt-28 items-baseline gap-3.5 text-[26px] font-extrabold leading-[1.1] tracking-[-0.035em] text-white md:text-[32px]"
              >
                <span className="shrink-0 text-[13px] font-bold tracking-[0.1em] text-[#FF3332]">{String(h2).padStart(2, '0')}</span>
                <span>{inline(block.text, key)}</span>
              </h2>
            );
          }
          case 'h3':
            return (
              <h3 key={key} className="mt-10 text-[21px] font-bold leading-tight tracking-[-0.02em] text-white">
                {inline(block.text, key)}
              </h3>
            );
          case 'p':
            return (
              <p key={key} className="mt-5">
                {inline(block.text, key)}
              </p>
            );
          case 'quote':
            return (
              <blockquote
                key={key}
                className="mt-7 border-l-2 border-[#FF3332] py-1 pl-5 text-[22px] font-bold leading-snug tracking-[-0.02em] text-white md:text-[24px]"
              >
                {inline(block.text, key)}
              </blockquote>
            );
          case 'ul':
          case 'ol': {
            const List = block.type === 'ul' ? 'ul' : 'ol';
            return (
              <List key={key} className="mt-4 flex flex-col gap-2.5">
                {block.items.map((item, j) => (
                  <li key={j} className="relative pl-6">
                    {block.type === 'ul' ? (
                      <span className="absolute left-1 top-[0.7em] size-1.5 rounded-full bg-[#FF3332]" aria-hidden />
                    ) : (
                      <span className="absolute left-0 top-0 text-[14px] font-bold text-[#FF3332]" aria-hidden>
                        {j + 1}.
                      </span>
                    )}
                    {inline(item, `${key}-${j}`)}
                  </li>
                ))}
              </List>
            );
          }
          case 'img': {
            const src = safeHref(block.src);
            if (!src) return null;
            return (
              <figure key={key} className="mt-7">
                <div className="overflow-hidden rounded-[20px] bg-[#141414] ring-1 ring-white/[0.08]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt={block.alt} loading="lazy" decoding="async" className="h-auto w-full" />
                </div>
                {block.caption && <figcaption className="mt-2.5 text-[14px] text-white/50">{block.caption}</figcaption>}
              </figure>
            );
          }
          case 'tip':
            return (
              <div key={key} className="mt-7 flex gap-3.5 rounded-[18px] bg-[#111] p-5 text-[16px] leading-relaxed ring-1 ring-white/[0.07]">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-white/[0.06]" aria-hidden>
                  💡
                </span>
                <div>
                  {block.title && <b className="block text-[15px] text-white">{block.title}</b>}
                  {inline(block.text, key)}
                </div>
              </div>
            );
        }
      })}
    </>
  );
}
