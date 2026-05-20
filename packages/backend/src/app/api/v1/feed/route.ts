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
  // AP News top headlines RSS
  const items = await fetchRSS('https://rss.app/feeds/v1.1/tPjD2mxBiMf95s02.xml');
  if (items.length > 0) return items;
  // Fallback to Reuters
  return fetchRSS('https://news.google.com/rss?hl=en-US&gl=US&ceid=US:en');
}

async function fetchStocks(): Promise<FeedItem[]> {
  // Use Yahoo Finance RSS for market news
  const items = await fetchRSS('https://finance.yahoo.com/news/rssindex');
  if (items.length > 0) return items;
  // Fallback: MarketWatch
  return fetchRSS('https://feeds.marketwatch.com/marketwatch/topstories/');
}

async function fetchSports(): Promise<FeedItem[]> {
  // ESPN top headlines RSS
  const items = await fetchRSS('https://www.espn.com/espn/rss/news');
  if (items.length > 0) return items;
  // Fallback
  return fetchRSS('https://rss.nytimes.com/services/xml/rss/nyt/Sports.xml');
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
