import type { MetadataRoute } from 'next';

// AI search and assistant crawlers are allowed explicitly so the blog can be cited in their answers.
const AI_CRAWLERS = [
  'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User',
  'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended',
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: ['/admin', '/tr/admin', '/de/admin', '/staff', '/tr/staff', '/de/staff', '/api/'] },
      { userAgent: AI_CRAWLERS, allow: '/', disallow: ['/admin', '/tr/admin', '/de/admin', '/api/'] },
    ],
    sitemap: 'https://www.bouncinn.com/sitemap.xml',
  };
}
