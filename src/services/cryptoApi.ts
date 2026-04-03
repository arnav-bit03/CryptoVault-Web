export type MarketCoin = {
  id: string;
  name: string;
  symbol: string;
  current_price: number;
  price_change_percentage_24h: number;
};

const BASE_URL = 'https://api.coingecko.com/api/v3';

export async function fetchTopCoins(pageSize = 25): Promise<MarketCoin[]> {
  const url = `${BASE_URL}/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=${pageSize}&page=1&sparkline=false&price_change_percentage=24h`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Failed to fetch market data');
  }
  return (await response.json()) as MarketCoin[];
}

export async function fetchCoinsByIds(ids: string[]): Promise<MarketCoin[]> {
  if (!ids.length) return [];

  const idsParam = ids.join(',');
  const url = `${BASE_URL}/coins/markets?vs_currency=usd&ids=${encodeURIComponent(
    idsParam,
  )}&order=market_cap_desc&sparkline=false&price_change_percentage=24h`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Failed to fetch watchlist data');
  }
  return (await response.json()) as MarketCoin[];
}

