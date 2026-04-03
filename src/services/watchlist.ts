import { supabase } from '../lib/supabaseClient';

export type WatchlistItem = {
  id: string;
  user_id: string;
  symbol: string;
  created_at: string;
};

export async function getWatchlist(userId: string) {
  const { data, error } = await supabase
    .from('watchlist')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  return (data || []) as WatchlistItem[];
}

export async function addToWatchlist(userId: string, symbol: string) {
  const { error } = await supabase.from('watchlist').insert({
    user_id: userId,
    symbol,
  });

  if (error) {
    throw error;
  }
}

export async function removeFromWatchlist(userId: string, symbol: string) {
  const { error } = await supabase
    .from('watchlist')
    .delete()
    .eq('user_id', userId)
    .eq('symbol', symbol);

  if (error) {
    throw error;
  }
}

