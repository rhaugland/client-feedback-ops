import { NextResponse } from 'next/server';

interface FeedItem {
  title: string;
  url?: string;
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ').trim();
}

async function fetchRSS(url: string, limit = 15): Promise<FeedItem[]> {
  const res = await fetch(url, { next: { revalidate: 300 } });
  if (!res.ok) return [];
  const xml = await res.text();

  const items: FeedItem[] = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
  let match;
  while ((match = itemRegex.exec(xml)) !== null && items.length < limit) {
    const block = match[1];
    const titleMatch = block.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const linkMatch = block.match(/<link[^>]*>([\s\S]*?)<\/link>/i);
    if (titleMatch) {
      // Handle CDATA
      let title = titleMatch[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
      title = stripHtml(title);
      items.push({
        title,
        url: linkMatch ? stripHtml(linkMatch[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')) : undefined,
      });
    }
  }
  return items;
}

async function fetchNews(): Promise<FeedItem[]> {
  const sources = [
    'https://news.google.com/rss?hl=en-US&gl=US&ceid=US:en',
    'https://rss.nytimes.com/services/xml/rss/nyt/HomePage.xml',
    'https://feeds.bbci.co.uk/news/world/rss.xml',
  ];
  for (const url of sources) {
    const items = await fetchRSS(url);
    if (items.length > 0) return items;
  }
  return [{ title: 'News feed temporarily unavailable' }];
}

async function fetchStocks(): Promise<FeedItem[]> {
  const sources = [
    'https://feeds.marketwatch.com/marketwatch/topstories/',
    'https://feeds.finance.yahoo.com/rss/2.0/headline?s=^GSPC&region=US&lang=en-US',
    'https://news.google.com/rss/search?q=stock+market&hl=en-US&gl=US&ceid=US:en',
  ];
  for (const url of sources) {
    const items = await fetchRSS(url);
    if (items.length > 0) return items;
  }
  return [{ title: 'Stock feed temporarily unavailable' }];
}

async function fetchSports(): Promise<FeedItem[]> {
  const sources = [
    'https://rss.nytimes.com/services/xml/rss/nyt/Sports.xml',
    'https://news.google.com/rss/search?q=sports+scores&hl=en-US&gl=US&ceid=US:en',
    'https://www.espn.com/espn/rss/news',
  ];
  for (const url of sources) {
    const items = await fetchRSS(url);
    if (items.length > 0) return items;
  }
  return [{ title: 'Sports feed temporarily unavailable' }];
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const type = searchParams.get('type');

  let items: FeedItem[] = [];

  try {
    switch (type) {
      case 'news':
        items = await fetchNews();
        break;
      case 'stocks':
        items = await fetchStocks();
        break;
      case 'sports':
        items = await fetchSports();
        break;
      default:
        return NextResponse.json({ items: [] });
    }
  } catch {
    items = [{ title: 'Feed temporarily unavailable' }];
  }

  return NextResponse.json({ items });
}
