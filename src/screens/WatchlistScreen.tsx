import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { fetchCoinsByIds, MarketCoin } from '../services/cryptoApi';
import { getWatchlist, removeFromWatchlist } from '../services/watchlist';
import { CoinListItem } from '../components/CoinListItem';

export const WatchlistScreen: React.FC = () => {
  const { session } = useAuth();
  const userId = session?.user.id;

  const [coins, setCoins] = useState<MarketCoin[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    if (!userId) {
      setCoins([]);
      setLoading(false);
      return;
    }

    try {
      setError(null);
      setLoading(true);
      const items = await getWatchlist(userId);
      const symbols = items.map((item) => item.symbol);
      const marketData = await fetchCoinsByIds(symbols);
      setCoins(marketData);
    } catch (e: any) {
      setError(e.message || 'Failed to load watchlist');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [userId]);

  const handleRemove = async (coin: MarketCoin) => {
    if (!userId) return;
    try {
      await removeFromWatchlist(userId, coin.id);
      setCoins((prev) => prev.filter((c) => c.id !== coin.id));
    } catch (e: any) {
      setError(e.message || 'Failed to remove from watchlist');
    }
  };

  if (!userId) {
    return (
      <View style={styles.center}>
        <Text style={styles.message}>Log in to see your watchlist.</Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Your Watchlist</Text>
      <FlatList
        data={coins}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <CoinListItem
            name={item.name}
            symbol={item.symbol}
            price={item.current_price}
            change24h={item.price_change_percentage_24h}
            actionLabel="Remove"
            onPressAction={() => handleRemove(item)}
          />
        )}
        ListEmptyComponent={
          <View style={styles.center}>
            <Text style={styles.message}>Your watchlist is empty. Add coins from Home.</Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
    paddingTop: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  message: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
  },
  errorText: {
    color: '#b91c1c',
    fontSize: 14,
  },
});

