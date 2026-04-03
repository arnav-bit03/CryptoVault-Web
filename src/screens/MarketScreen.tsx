import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, SafeAreaView, TextInput, Image } from 'react-native';
import { fetchTopCoins } from '../services/api';
import { Coin } from '../types';
import { useNavigation, NavigationProp } from '@react-navigation/native';

export function MarketScreen() {
  const [coins, setCoins] = useState<Coin[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const navigation = useNavigation<NavigationProp<any>>();

  useEffect(() => {
    loadCoins();
  }, []);

  const loadCoins = async () => {
    setLoading(true);
    const data = await fetchTopCoins(1, 100);
    setCoins(data);
    setLoading(false);
  };

  const filteredCoins = coins.filter(c => 
    c.name.toLowerCase().includes(search.toLowerCase()) || 
    c.symbol.toLowerCase().includes(search.toLowerCase())
  );

  const renderHeader = () => (
    <View style={styles.tableHeader}>
      <Text style={[styles.headerCell, {width: 40}]}>#</Text>
      <Text style={[styles.headerCell, {flex: 2}]}>Coin</Text>
      <Text style={[styles.headerCell, {flex: 1, textAlign: 'right'}]}>Price</Text>
      <Text style={[styles.headerCell, {flex: 1, textAlign: 'right'}]}>24h %</Text>
      <Text style={[styles.headerCell, {flex: 1.5, textAlign: 'right'}]}>Market Cap</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.webContainer}>
        <View style={styles.headerTop}>
          <Text style={styles.title}>Cryptocurrency Prices</Text>
          <View style={styles.globalStats}>
             <Text style={styles.globalStatText}>Global Vol: <Text style={{color: '#39ff14'}}>$89.2B</Text></Text>
             <Text style={styles.globalStatText}>Dominance: <Text style={{color: '#fff'}}>BTC 51.4%</Text></Text>
          </View>
        </View>

        <TextInput 
          placeholder="Search 100+ cryptocurrencies..." 
          placeholderTextColor="#666" 
          style={styles.searchBar}
          onChangeText={setSearch}
        />

        {loading ? (
          <ActivityIndicator size="large" color="#6e45e2" style={{marginTop: 50}} />
        ) : (
          <View style={styles.tableContainer}>
            {renderHeader()}
            <FlatList
              data={filteredCoins}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              renderItem={({ item, index }) => (
                <TouchableOpacity 
                  style={styles.assetRow}
                  onPress={() => navigation.navigate('CoinDetail', { coin: item })}
                >
                  <Text style={[styles.rank, {width: 40}]}>{index + 1}</Text>
                  
                  <View style={[styles.coinCol, {flex: 2}]}>
                    <Image source={{ uri: item.image }} style={styles.assetIcon} />
                    <View style={{ marginLeft: 12 }}>
                      <Text style={styles.assetName}>{item.name}</Text>
                      <View style={{flexDirection: 'row', alignItems: 'center'}}>
                        <Text style={styles.rankBadge}>{index + 1}</Text>
                        <Text style={styles.assetSymbol}>{item.symbol.toUpperCase()}</Text>
                      </View>
                    </View>
                  </View>

                  <Text style={[styles.assetPrice, {flex: 1, textAlign: 'right'}]}>
                     ${item.current_price.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 6})}
                  </Text>
                  
                  <View style={{flex: 1, alignItems: 'flex-end'}}>
                     <Text style={[styles.changeText, { color: item.price_change_percentage_24h >= 0 ? '#39ff14' : '#ff3b30' }]}>
                       {item.price_change_percentage_24h > 0 ? '▲' : '▼'} {Math.abs(item.price_change_percentage_24h || 0).toFixed(2)}%
                     </Text>
                  </View>

                  <Text style={[styles.marketCap, {flex: 1.5, textAlign: 'right'}]}>
                     ${item.market_cap?.toLocaleString()}
                  </Text>
                </TouchableOpacity>
              )}
            />
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#040406', alignItems: 'center' },
  webContainer: { width: '100%', maxWidth: 1200, flex: 1, paddingHorizontal: 20 },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 25, marginBottom: 15 },
  title: { color: 'white', fontSize: 24, fontFamily: 'Inter_900Black', letterSpacing: -0.5 },
  globalStats: { flexDirection: 'row', gap: 15 },
  globalStatText: { color: '#888', fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  searchBar: { backgroundColor: '#0A0A10', color: 'white', padding: 16, borderRadius: 8, borderWidth: 1, borderColor: '#1F1147', fontFamily: 'Inter_400Regular', marginBottom: 20 },
  tableContainer: { flex: 1, backgroundColor: '#040406', borderRadius: 8, overflow: 'hidden' },
  tableHeader: { flexDirection: 'row', paddingVertical: 15, paddingHorizontal: 15, borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#1F1147', backgroundColor: '#0A0A10' },
  headerCell: { color: '#888', fontSize: 12, fontFamily: 'Inter_700Bold' },
  assetRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, paddingHorizontal: 15, borderBottomWidth: 1, borderBottomColor: '#1a1a24' },
  rank: { color: '#666', fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  coinCol: { flexDirection: 'row', alignItems: 'center' },
  assetIcon: { width: 28, height: 28, borderRadius: 14 },
  assetName: { color: 'white', fontFamily: 'Inter_700Bold', fontSize: 15 },
  rankBadge: { color: '#888', backgroundColor: '#1F1147', fontSize: 10, paddingHorizontal: 5, paddingVertical: 1, borderRadius: 4, marginRight: 6, fontFamily: 'Inter_600SemiBold', overflow: 'hidden' },
  assetSymbol: { color: '#888', fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  assetPrice: { color: 'white', fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  changeText: { fontFamily: 'Inter_700Bold', fontSize: 13 },
  marketCap: { color: '#bbb', fontFamily: 'Inter_400Regular', fontSize: 14 },
});
