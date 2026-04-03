import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, ScrollView, ActivityIndicator, Alert, Dimensions, StatusBar } from 'react-native';
import { supabase } from '../lib/supabaseClient';
import { LineChart } from "react-native-gifted-charts"; 
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';

function formatMoney(amount: number) {
  if (amount === undefined || amount === null) return "-";
  if (amount < 1) return "$" + amount.toFixed(6);
  return "$" + amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function DetailScreen({ route, navigation }: any) {
  const { coin } = route.params; 
  const [marketData, setMarketData] = useState<any>(null);
  const [chartData, setChartData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const currentValue = coin.price * coin.amount;
  const costBasis = coin.buy_price * coin.amount;
  const profit = currentValue - costBasis;
  const isProfit = profit >= 0;

  useEffect(() => {
    navigation.setOptions({ headerShown: false });
    fetchData();
  }, []);

  async function fetchData() {
    try {
      const coinId = coin.name.toLowerCase(); 
      const [marketRes, chartRes] = await Promise.all([
        fetch(`https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${coinId}`),
        fetch(`https://api.coingecko.com/api/v3/coins/${coinId}/market_chart?vs_currency=usd&days=7`)
      ]);
      
      const mData = await marketRes.json();
      if (mData && mData.length > 0) setMarketData(mData[0]);

      const cData = await chartRes.json();
      if (cData.prices) {
        const formatted = cData.prices.map((item: any) => ({ value: item[1] }));
        setChartData(formatted.filter((_: any, index: number) => index % 6 === 0)); 
      }
    } catch (e) { console.log("Error data"); }
    setLoading(false);
  }

  async function deleteCoin() {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    Alert.alert("Sell Asset", "Remove this from your portfolio?", [
      { text: "Cancel" },
      { text: "Confirm Sell", style: 'destructive', onPress: async () => {
          await supabase.from('coins').delete().eq('id', coin.id);
          navigation.goBack(); 
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }}
    ]);
  }

  const isTrendUp = chartData.length > 0 && chartData[chartData.length - 1].value >= chartData[0].value;
  const chartColor = isTrendUp ? '#4CAF50' : '#FF5252';
  const { width } = Dimensions.get('window');

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* 1. IMMERSIVE HEADER */}
      <View style={styles.customHeader}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{coin.symbol}</Text>
        <TouchableOpacity onPress={deleteCoin} style={styles.backBtn}>
          <Ionicons name="trash-outline" size={20} color="#FF5252" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{paddingBottom: 40}}>
        
        {/* 2. BIG PRICE */}
        <View style={styles.priceContainer}>
          <Image source={{ uri: coin.image_url }} style={styles.miniLogo} />
          <Text style={styles.bigPrice}>{formatMoney(coin.price)}</Text>
          <View style={[styles.badge, {borderColor: chartColor}]}>
             <Text style={{color: chartColor, fontSize: 14, fontWeight: 'bold'}}>
                {(coin.price_change_24h || 0).toFixed(2)}% (24h)
             </Text>
          </View>
        </View>

        {/* 3. GLOWING CHART */}
        <View style={styles.chartWrapper}>
          {loading ? <ActivityIndicator color="white" /> : (
            <LineChart
              areaChart
              curved // SMOOTH CURVE!
              data={chartData}
              height={220}
              width={width}
              spacing={2}
              color={chartColor}
              thickness={3}
              startFillColor={chartColor}
              endFillColor="transparent"
              startOpacity={0.2}
              endOpacity={0.0}
              initialSpacing={0}
              hideRules
              hideDataPoints
              hideYAxisText
              hideAxesAndRules
            />
          )}
        </View>

        {/* 4. DARK STATS CARDS */}
        <View style={styles.statsContainer}>
          <Text style={styles.sectionTitle}>Your Position</Text>
          <View style={styles.grid}>
             <View style={styles.gridItem}>
                <Text style={styles.gridLabel}>Equity</Text>
                <Text style={styles.gridValue}>{formatMoney(currentValue)}</Text>
             </View>
             <View style={styles.gridItem}>
                <Text style={styles.gridLabel}>P/L</Text>
                <Text style={[styles.gridValue, {color: isProfit ? '#4CAF50' : '#FF5252'}]}>
                   {isProfit ? '+' : ''}{formatMoney(profit)}
                </Text>
             </View>
             <View style={styles.gridItem}>
                <Text style={styles.gridLabel}>Avg. Cost</Text>
                <Text style={styles.gridValue}>{formatMoney(coin.buy_price)}</Text>
             </View>
             <View style={styles.gridItem}>
                <Text style={styles.gridLabel}>Held</Text>
                <Text style={styles.gridValue}>{coin.amount} {coin.symbol}</Text>
             </View>
          </View>
        </View>

        <View style={styles.statsContainer}>
          <Text style={styles.sectionTitle}>Market Data</Text>
          <View style={styles.listRow}>
             <Text style={styles.rowLabel}>Market Cap</Text>
             <Text style={styles.rowValue}>${marketData ? (marketData.market_cap / 1e9).toFixed(2) + ' B' : '-'}</Text>
          </View>
          <View style={styles.listRow}>
             <Text style={styles.rowLabel}>Volume</Text>
             <Text style={styles.rowValue}>${marketData ? (marketData.total_volume / 1e6).toFixed(0) + ' M' : '-'}</Text>
          </View>
          <View style={styles.listRow}>
             <Text style={styles.rowLabel}>Rank</Text>
             <View style={styles.rankBadge}>
                <Text style={styles.rankText}>#{marketData?.market_cap_rank || '-'}</Text>
             </View>
          </View>
        </View>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050505' },
  customHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 50, marginHorizontal: 20, marginBottom: 10 },
  backBtn: { padding: 10, backgroundColor: '#111', borderRadius: 50, borderWidth: 1, borderColor: '#222' },
  headerTitle: { color: 'white', fontSize: 16, fontWeight: '700', letterSpacing: 1 },

  priceContainer: { alignItems: 'center', marginVertical: 20 },
  miniLogo: { width: 40, height: 40, borderRadius: 20, marginBottom: 15 },
  bigPrice: { color: 'white', fontSize: 42, fontWeight: '800', marginBottom: 10 },
  badge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1, backgroundColor: '#111' },

  chartWrapper: { height: 220, justifyContent: 'center', marginBottom: 20 },

  statsContainer: { marginHorizontal: 20, marginBottom: 30 },
  sectionTitle: { color: '#888', fontSize: 14, fontWeight: '700', marginBottom: 15, textTransform: 'uppercase' },
  
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  gridItem: { width: '48%', backgroundColor: '#111', padding: 16, borderRadius: 20, borderWidth: 1, borderColor: '#222' },
  gridLabel: { color: '#666', fontSize: 12, marginBottom: 5, fontWeight: '600' },
  gridValue: { color: 'white', fontSize: 16, fontWeight: 'bold' },

  listRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#111' },
  rowLabel: { color: '#888', fontSize: 15, fontWeight: '500' },
  rowValue: { color: 'white', fontSize: 15, fontWeight: '600' },
  rankBadge: { backgroundColor: '#222', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  rankText: { color: '#ccc', fontWeight: 'bold', fontSize: 12 },
});