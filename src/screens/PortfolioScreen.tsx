import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView, ActivityIndicator, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { usePortfolio } from '../context/PortfolioContext';
import { fetchCoinsByIds } from '../services/api';
import { Coin } from '../types';

export function PortfolioScreen() {
  const { balance, portfolio } = usePortfolio();
  const [livePrices, setLivePrices] = useState<{[key: string]: Coin}>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadLivePrices();
  }, [portfolio]);

  const loadLivePrices = async () => {
    if (portfolio.length === 0) return;
    setLoading(true);
    const ids = portfolio.map(p => p.id);
    const coins = await fetchCoinsByIds(ids);
    const priceMap: {[key: string]: Coin} = {};
    coins.forEach(c => { priceMap[c.id] = c; });
    setLivePrices(priceMap);
    setLoading(false);
  };

  const calculateNetWorth = () => {
    let totalCryptoVal = 0;
    portfolio.forEach(p => {
      const livePrice = livePrices[p.id]?.current_price || p.averagePrice;
      totalCryptoVal += (p.amount * livePrice);
    });
    return totalCryptoVal + balance;
  };

  const calculate24hChange = () => {
    let changeUSD = 0;
    let baselineVal = 0; // The theoretical value of these assets 24h ago
    
    portfolio.forEach(p => {
      const coin = livePrices[p.id];
      if (coin) {
        const livePrice = coin.current_price;
        const price24hAgo = livePrice / (1 + (coin.price_change_percentage_24h / 100));
        changeUSD += p.amount * (livePrice - price24hAgo);
        baselineVal += (p.amount * price24hAgo);
      }
    });

    if (baselineVal === 0) return { usd: 0, percent: 0 };
    return { usd: changeUSD, percent: (changeUSD / baselineVal) * 100 };
  };

  const netWorth = calculateNetWorth();
  const change = calculate24hChange();
  const isPositive = change.percent >= 0;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.webContainer}>
      <View style={styles.header}>
        <Text style={styles.title}>Vault Portfolio</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom: 100, paddingHorizontal: 25}}>
        <LinearGradient colors={['#6e45e2', '#283593']} style={styles.balanceCard} start={{x:0, y:0}} end={{x:1, y:1}}>
          <Text style={styles.balanceLabel}>NET WORTH (CASH + CRYPTO)</Text>
          <Text style={styles.balanceAmount}>${netWorth.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</Text>
          {portfolio.length > 0 && (
            <Text style={{color: isPositive ? '#39ff14' : '#ff3b30', fontSize: 13, fontFamily: 'Inter_700Bold', marginTop: 5}}>
               24h Asset Change: {isPositive ? '+' : ''}${change.usd.toFixed(2)} ({change.percent.toFixed(2)}%)
            </Text>
          )}
        </LinearGradient>

        <Text style={styles.sectionTitle}>Your Holdings</Text>
        
        <View style={styles.cashRow}>
           <View style={styles.assetLeft}>
              <View style={[styles.assetIcon, {backgroundColor: 'rgba(57, 255, 20, 0.1)'}]}>
                <Text style={{color: '#39ff14', fontFamily: 'Inter_900Black', fontSize: 18}}>$</Text>
              </View>
              <View style={{marginLeft: 15}}>
                <Text style={styles.assetName}>United States Dollar</Text>
                <Text style={styles.assetSymbol}>Simulation Cash Reserve</Text>
              </View>
           </View>
           <Text style={styles.assetPrice}>${balance.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</Text>
        </View>

        {loading && <ActivityIndicator size="small" color="#6e45e2" style={{marginVertical: 15}} />}

        {portfolio.map(asset => {
          const liveCoin = livePrices[asset.id];
          const liveVal = liveCoin ? (liveCoin.current_price * asset.amount) : (asset.averagePrice * asset.amount);
          const pnl = liveCoin ? ((liveCoin.current_price - asset.averagePrice) / asset.averagePrice) * 100 : 0;

          return (
            <View key={asset.id} style={styles.assetRow}>
              <View style={styles.assetLeft}>
                 <View style={[styles.assetIcon, {backgroundColor: liveCoin?.image ? 'transparent' : (asset.color ? asset.color + '20' : '#222')}]}>
                   {liveCoin?.image ? (
                     <Image source={{ uri: liveCoin.image }} style={{ width: 32, height: 32, borderRadius: 16 }} />
                   ) : (
                     <Text style={{color: asset.color || 'white', fontFamily: 'Inter_700Bold', fontSize: 16}}>{asset.symbol.substring(0,1).toUpperCase()}</Text>
                   )}
                 </View>
                 <View style={{marginLeft: 15}}>
                   <Text style={styles.assetName}>{asset.name}</Text>
                   <Text style={styles.assetSymbol}>{asset.amount.toFixed(6)} {asset.symbol.toUpperCase()}</Text>
                 </View>
              </View>
              <View style={{alignItems: 'flex-end'}}>
                <Text style={styles.assetPrice}>${liveVal.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</Text>
                <Text style={{color: pnl >= 0 ? '#39ff14' : '#ff3b30', fontSize: 13, fontFamily: 'Inter_600SemiBold'}}>
                     PNL: {pnl > 0 ? '+' : ''}{pnl.toFixed(2)}%
                </Text>
              </View>
            </View>
          );
        })}

        {portfolio.length === 0 && (
          <View style={{padding: 40, alignItems: 'center'}}>
            <Text style={{color: '#666', fontFamily: 'Inter_400Regular'}}>No cryptocurrency assets in the vault.</Text>
            <Text style={{color: '#444', fontFamily: 'Inter_400Regular', marginTop: 10}}>Use the Dashboard to buy coins.</Text>
          </View>
        )}
      </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#040406', alignItems: 'center' },
  webContainer: { width: '100%', maxWidth: 1200, flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 25, marginTop: 20, marginBottom: 20 },
  title: { color: 'white', fontSize: 28, fontFamily: 'Inter_900Black', letterSpacing: -0.5 },
  balanceCard: { padding: 35, borderRadius: 24, marginBottom: 40, elevation: 15, shadowColor: '#6e45e2', shadowOpacity: 0.3, shadowRadius: 20 },
  balanceLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 11, fontFamily: 'Inter_700Bold', letterSpacing: 1.5 },
  balanceAmount: { color: 'white', fontSize: 40, fontFamily: 'Inter_900Black', marginVertical: 10, letterSpacing: -1 },
  sectionTitle: { color: 'white', fontSize: 22, fontFamily: 'Inter_900Black', marginBottom: 25 },
  assetRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#0a0a10', padding: 22, borderRadius: 24, marginBottom: 15, borderWidth: 1, borderColor: '#1F1147' },
  cashRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#07100B', padding: 22, borderRadius: 24, marginBottom: 25, borderWidth: 1, borderColor: 'rgba(57, 255, 20, 0.3)' },
  assetLeft: { flexDirection: 'row', alignItems: 'center' },
  assetIcon: { width: 48, height: 48, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  assetName: { color: 'white', fontFamily: 'Inter_700Bold', fontSize: 16 },
  assetSymbol: { color: '#888', fontSize: 13, fontFamily: 'Inter_600SemiBold', marginTop: 3 },
  assetPrice: { color: 'white', fontFamily: 'Inter_700Bold', fontSize: 16, marginBottom: 3 },
});
