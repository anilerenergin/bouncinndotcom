import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { createAgentDraft, listAgentPosts, type AgentDraftInput } from '@/lib/blog-agent';

/**
 * A small MCP server (Streamable HTTP, JSON responses) for the Bouncinn blog agent.
 * Add it in claude.ai as a custom connector: https://www.bouncinn.com/api/mcp/<BLOG_AGENT_TOKEN>
 *
 * It can only list posts and save new posts as DRAFTS. It cannot publish, edit or delete:
 * a person adds the images and presses Publish in the admin panel.
 */
export const dynamic = 'force-dynamic';

type Rpc = { jsonrpc: '2.0'; id?: string | number | null; method: string; params?: Record<string, unknown> };

const postSchema = {
  type: 'object',
  required: ['title', 'slug', 'body'],
  properties: {
    title: { type: 'string', description: 'H1 title' },
    slug: { type: 'string', description: 'lowercase-words-with-hyphens, no Turkish letters or apostrophes' },
    meta_title: { type: 'string', description: 'Page title, ends with " | Bouncinn", at most 60 characters' },
    meta_description: { type: 'string', description: 'At most 155 characters' },
    excerpt: { type: 'string', description: 'Summary under the title' },
    short_answer: { type: 'string', description: '2-3 sentence direct answer' },
    body: { type: 'string', description: 'Markdown in the editor syntax: ##, ###, -, >, **bold**, [link](url), :::tip Title … :::' },
    faq: { type: 'array', items: { type: 'object', required: ['q', 'a'], properties: { q: { type: 'string' }, a: { type: 'string' } } } },
    sources: { type: 'array', items: { type: 'object', required: ['title', 'url'], properties: { title: { type: 'string' }, url: { type: 'string' } } } },
    cover_alt: { type: 'string', description: 'Alt text for the cover the editor will add' },
  },
};

const TOOLS = [
  {
    name: 'create_blog_draft',
    description: 'Saves a new blog post on bouncinn.com as a DRAFT: the Turkish version and, if given, its English version, linked as translations. Nothing is published. Returns the admin links.',
    inputSchema: {
      type: 'object',
      required: ['tr'],
      properties: {
        category: { type: 'string', enum: ['rehber', 'karsilastirma', 'bu-hafta', 'guvenli-tanisma', 'business', 'english'] },
        geo_questions: { type: 'array', items: { type: 'string' }, description: 'e.g. ["A1","C4"]' },
        notes: { type: 'string', description: 'For the editor only, never published: what to check, chosen keywords, cover and image ideas' },
        tr: postSchema,
        en: postSchema,
      },
    },
  },
  {
    name: 'list_blog_posts',
    description: 'Lists recent blog posts (published and drafts) with title, slug, language, status and category, to avoid writing the same topic twice.',
    inputSchema: { type: 'object', properties: { limit: { type: 'number', description: 'Default 100, at most 300' } } },
  },
];

function authorized(token: string) {
  const expected = process.env.BLOG_AGENT_TOKEN || '';
  if (expected.length < 24) return false;
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function answer(msg: Rpc) {
  const ok = (result: unknown) => ({ jsonrpc: '2.0', id: msg.id ?? null, result });
  const fail = (code: number, message: string) => ({ jsonrpc: '2.0', id: msg.id ?? null, error: { code, message } });

  switch (msg.method) {
    case 'initialize':
      return ok({
        protocolVersion: typeof msg.params?.protocolVersion === 'string' ? msg.params.protocolVersion : '2025-06-18',
        capabilities: { tools: {} },
        serverInfo: { name: 'bouncinn-blog', version: '1.0.0' },
        instructions: 'Bouncinn blog: save posts as drafts with create_blog_draft (TR + EN together). Use list_blog_posts first to avoid repeating a topic.',
      });
    case 'ping':
      return ok({});
    case 'tools/list':
      return ok({ tools: TOOLS });
    case 'tools/call': {
      const name = msg.params?.name;
      const args = (msg.params?.arguments || {}) as Record<string, unknown>;
      try {
        const data = name === 'create_blog_draft'
          ? await createAgentDraft(args as unknown as AgentDraftInput)
          : name === 'list_blog_posts'
            ? await listAgentPosts(Number(args.limit) || 100)
            : null;
        if (data === null) return fail(-32602, `Unknown tool: ${String(name)}`);
        return ok({ content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] });
      } catch (error) {
        return ok({ content: [{ type: 'text', text: error instanceof Error ? error.message : 'Error' }], isError: true });
      }
    }
    default:
      return fail(-32601, `Method not found: ${msg.method}`);
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!authorized(token)) return NextResponse.json({ error: 'not found' }, { status: 404 });

  let body: Rpc | Rpc[];
  try { body = await request.json(); } catch { return NextResponse.json({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }, { status: 400 }); }

  const messages = Array.isArray(body) ? body : [body];
  const replies = [];
  for (const msg of messages) {
    if (msg.id === undefined || msg.method?.startsWith('notifications/')) continue; // notifications get no reply
    replies.push(await answer(msg));
  }
  if (!replies.length) return new Response(null, { status: 202 });
  return NextResponse.json(Array.isArray(body) ? replies : replies[0]);
}

export async function GET() {
  return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'POST' } });
}
