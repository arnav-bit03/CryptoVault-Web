import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, SafeAreaView, useWindowDimensions, Image } from 'react-native';
import { fetchCoinChart } from '../services/api';
import { ChartData, Coin } from '../types';
import { Ionicons } from '@expo/vector-icons';
import { useRoute, useNavigation } from '@react-navigation/native';
import { LineChart } from 'react-native-gifted-charts';

type NavParams = { coin: Coin };

export function CoinDetailScreen() {
  const route = useRoute();
  const navigation = useNavigation<any>();
  const { coin } = route.params as NavParams;
  
  const { width } = useWindowDimensions();
  const [chartData, setChartData] = useState<ChartData | null>(null);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState('1');

  useEffect(() => {
    loadChart(days);
  }, [days]);

  const loadChart = async (d: string) => {
    setLoading(true);
    const data = await fetchCoinChart(coin.id, d);
    setChartData(data);
    setLoading(false);
  };

  const getFormattedChartData = () => {
    if (!chartData || !chartData.prices) return [];
    
    // Gifted charts needs {value: number, label?: string}
    // Subsample if too many points to avoid lag
    const maxPoints = 50;
    const step = Math.ceil(chartData.prices.length / maxPoints);
    
    const formatted = [];
    for (let i = 0; i < chartData.prices.length; i += step) {
      formatted.push({ value: chartData.prices[i][1] });
    }
    return formatted;
  };

  const chartColor = coin.price_change_percentage_24h >= 0 ? '#39ff14' : '#ff3b30';

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.webContainer}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color="white" />
        </TouchableOpacity>
        <View style={{flexDirection: 'row', alignItems: 'center'}}>
          <Image source={{ uri: coin.image }} style={{ width: 28, height: 28, borderRadius: 14, marginRight: 10 }} />
          <Text style={styles.headerTitle}>{coin.name}</Text>
        </View>
        <View style={{width: 40}} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>
        <View style={styles.topSection}>
          <Text style={styles.price}>
            ${coin.current_price.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 6})}
          </Text>
          <Text style={[styles.change, { color: chartColor }]}>
            {coin.price_change_percentage_24h > 0 ? '+' : ''}{coin.price_change_percentage_24h?.toFixed(2)}%
          </Text>
        </View>

        {/* CHART SECTION */}
        <View style={styles.chartContainer}>
          {loading ? (
            <ActivityIndicator size="large" color="#6e45e2" style={{marginVertical: 50}} />
          ) : (
            <LineChart
              areaChart
              data={getFormattedChartData()}
              hideDataPoints
              color={chartColor}
              thickness={2}
              startFillColor={chartColor}
              endFillColor={chartColor}
              startOpacity={0.2}
              endOpacity={0.0}
              width={Math.min(width - 50, 1150)}
              height={200}
              hideRules
              hideYAxisText
              hideAxesAndRules
            />
          )}
        </View>

        {/* TIME BUTTONS */}
        <View style={styles.timeFilter}>
          {['1', '7', '30', '365'].map(d => (
            <TouchableOpacity 
              key={d} 
              style={[styles.timeBtn, days === d && styles.timeBtnActive]}
              onPress={() => setDays(d)}
            >
              <Text style={[styles.timeText, days === d && styles.timeTextActive]}>
                {d === '1' ? '1D' : d === '7' ? '1W' : d === '30' ? '1M' : '1Y'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* STATISTICS */}
        <View style={styles.statsContainer}>
          <Text style={styles.sectionTitle}>Market Statistics</Text>
          
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Market Cap</Text>
            <Text style={styles.statValue}>${coin.market_cap?.toLocaleString()}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>24h Volume</Text>
            <Text style={styles.statValue}>${coin.total_volume?.toLocaleString()}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Circulating Supply</Text>
            <Text style={styles.statValue}>{coin.circulating_supply?.toLocaleString()} {coin.symbol.toUpperCase()}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>All Time High</Text>
            <Text style={styles.statValue}>${coin.ath?.toLocaleString()}</Text>
          </View>
          <View style={[styles.statRow, {borderBottomWidth: 0}]}>
            <Text style={styles.statLabel}>Market Rank</Text>
            <Text style={styles.statValue}>#{coin.market_cap_rank}</Text>
          </View>
        </View>
      </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#040406', alignItems: 'center' },
  webContainer: { width: '100%', maxWidth: 1200, flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 10, paddingBottom: 20 },
  backBtn: { width: 44, height: 44, backgroundColor: '#111520', borderRadius: 22, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#1F1147' },
  headerTitle: { color: 'white', fontSize: 18, fontFamily: 'Inter_900Black' },
  topSection: { paddingHorizontal: 25, marginBottom: 20 },
  price: { color: 'white', fontSize: 44, fontFamily: 'Inter_900Black', letterSpacing: -1.5 },
  change: { fontSize: 16, fontFamily: 'Inter_700Bold', marginTop: 5 },
  chartContainer: { alignItems: 'center', justifyContent: 'center', marginVertical: 10 },
  timeFilter: { flexDirection: 'row', justifyContent: 'space-evenly', marginVertical: 20, paddingHorizontal: 10 },
  timeBtn: { paddingVertical: 10, paddingHorizontal: 22, borderRadius: 20, backgroundColor: 'transparent' },
  timeBtnActive: { backgroundColor: '#111520', borderWidth: 1, borderColor: '#1F1147' },
  timeText: { color: '#888', fontFamily: 'Inter_600SemiBold' },
  timeTextActive: { color: 'white', fontFamily: 'Inter_700Bold' },
  statsContainer: { paddingHorizontal: 25, marginTop: 10, paddingBottom: 40 },
  sectionTitle: { color: 'white', fontSize: 20, fontFamily: 'Inter_900Black', marginBottom: 20 },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 20, borderBottomWidth: 1, borderBottomColor: '#1F1147' },
  statLabel: { color: '#888', fontSize: 15, fontFamily: 'Inter_400Regular' },
  statValue: { color: 'white', fontSize: 15, fontFamily: 'Inter_700Bold' },
});
