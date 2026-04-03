import { ChartData, Coin } from '../types';

const BASE_URL = 'https://api.coingecko.com/api/v3';

export const fetchTopCoins = async (page: number = 1, perPage: number = 100): Promise<Coin[]> => {
  try {
    const response = await fetch(
      `${BASE_URL}/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=${perPage}&page=${page}&sparkline=false`
    );
    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    console.error('Error fetching top coins:', error);
    return [];
  }
};

export const fetchCoinsByIds = async (ids: string[]): Promise<Coin[]> => {
  if (ids.length === 0) return [];
  try {
    const response = await fetch(
      `${BASE_URL}/coins/markets?vs_currency=usd&ids=${ids.join(',')}&sparkline=false`
    );
    if (!response.ok) throw new Error(`API error`);
    return await response.json();
  } catch (error) {
    console.error('Error fetching portfolio coin prices:', error);
    return [];
  }
};

export const fetchCoinChart = async (id: string, days: string = '1'): Promise<ChartData | null> => {
  try {
    const response = await fetch(
      `${BASE_URL}/coins/${id}/market_chart?vs_currency=usd&days=${days}`
    );
    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    console.error('Error fetching coin chart:', error);
    return null;
  }
};
