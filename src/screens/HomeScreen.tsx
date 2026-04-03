import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, Text, View, TouchableOpacity, 
  SafeAreaView, TextInput, Image, RefreshControl, ScrollView, Alert, Keyboard, StatusBar, Modal, Dimensions, KeyboardAvoidingView, Platform, TouchableWithoutFeedback
} from 'react-native';
import { supabase } from '../lib/supabaseClient'; 
import { Ionicons } from '@expo/vector-icons'; 
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';

// --- HELPER FUNCTIONS ---
function formatMoney(amount: number) {
  if (amount === undefined || amount === null) return "$0.00";
  if (amount < 0.01 && amount > 0) return "$" + amount.toFixed(6);
  return "$" + amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function HomeScreen({ navigation }: any) {
  // --- STATE ---
  const [session, setSession] = useState<any>(null);
  const [coins, setCoins] = useState<any[]>([]); 
  const [trending, setTrending] = useState<any[]>([]); 
  const [loading, setLoading] = useState(false);
  
  // Modal State
  const [modalVisible, setModalVisible] = useState(false);
  const [coinInput, setCoinInput] = useState('');
  const [amountInput, setAmountInput] = useState('');
  
  // --- LIFECYCLE ---
  useEffect(() => {
    navigation.setOptions({ headerShown: false }); 
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) updatePricesAndFetch(session.user.id);
    });
  }, []);

  // --- DATA FETCHING ---
  async function fetchCoins() {
    const { data } = await supabase.from('coins').select('*').order('id', { ascending: false });
    setCoins(data || []);
  }

  async function fetchTrending() {
    try {
      const response = await fetch('https://api.coingecko.com/api/v3/search/trending');
      const data = await response.json();
      setTrending(data.coins.slice(0, 5));
    } catch (e) { }
  }

  async function updatePricesAndFetch(userId: string) {
    setLoading(true);
    fetchTrending();
    const { data: myCoins } = await supabase.from('coins').select('*');
    if (myCoins && myCoins.length > 0) {
      const coinIds = myCoins.map(c => c.name.toLowerCase()).join(',');
      try {
        const response = await fetch(`https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${coinIds}`);
        const data = await response.json();
        for (const coinData of data) {
           await supabase.from('coins').update({ 
              price: coinData.current_price, 
              image_url: coinData.image,
              price_change_24h: coinData.price_change_percentage_24h 
            }).eq('name', coinData.id.toUpperCase()).eq('user_id', userId);
        }
      } catch (error) {}
    }
    await fetchCoins();
    setLoading(false);
  }

  // --- ADD COIN LOGIC ---
  async function addCoin() {
    if (!coinInput || !amountInput) { 
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error); 
      Alert.alert("Missing Info", "Please enter a symbol and quantity."); 
      return; 
    }
    
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Keyboard.dismiss();
    setLoading(true);
    
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      let coinId = coinInput.toLowerCase().trim();
      
      // 1. Search for ID
      const searchRes = await fetch(`https://api.coingecko.com/api/v3/search?query=${coinId}`);
      const searchData = await searchRes.json();
      
      if (searchData.coins.length > 0) coinId = searchData.coins[0].id;
      else { Alert.alert("Not Found"); setLoading(false); return; }

      // 2. Get Price
      const response = await fetch(`https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${coinId}`);
      const dataArr = await response.json();
      const data = dataArr[0];

      if (!data) { Alert.alert("Error fetching price"); setLoading(false); return; }

      // 3. Insert into DB
      await supabase.from('coins').insert({ 
          name: data.id.toUpperCase(), 
          symbol: data.symbol.toUpperCase(),
          price: data.current_price,
          price_change_24h: data.price_change_percentage_24h,
          image_url: data.image,
          amount: parseFloat(amountInput),
          buy_price: data.current_price, 
          user_id: session.user.id 
      });
      
      setCoinInput(''); setAmountInput(''); 
      setModalVisible(false); 
      fetchCoins();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) { Alert.alert("Network Error"); }
    setLoading(false);
  }

  // --- CALCULATIONS ---
  const email = session?.user?.email || "Investor";
  const namePart = email.split('@')[0];
  const dynamicName = namePart.charAt(0).toUpperCase() + namePart.slice(1);

  const totalValue = coins.reduce((acc, coin) => acc + (coin.price * (coin.amount || 0)), 0);
  const totalCost = coins.reduce((acc, coin) => acc + (coin.buy_price * (coin.amount || 0)), 0);
  const totalProfit = totalValue - totalCost;
  const isProfit = totalProfit >= 0;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* === HEADER === */}
      <SafeAreaView style={{backgroundColor: '#050505'}}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.welcomeText}>Welcome back,</Text>
            <Text style={styles.usernameText}>{dynamicName}</Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('Settings')} style={styles.iconBtn}>
             <Ionicons name="settings-outline" size={22} color="white" />
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      <ScrollView 
        contentContainerStyle={{paddingBottom: 100}} 
        refreshControl={<RefreshControl refreshing={loading} onRefresh={() => session && updatePricesAndFetch(session.user.id)} tintColor="#4A90E2"/>}
      >
        
        {/* === PORTFOLIO CARD === */}
        <LinearGradient colors={['#202020', '#101010']} style={styles.portfolioCard}>
          <LinearGradient colors={['rgba(74, 144, 226, 0.15)', 'transparent']} style={styles.glow} start={{x: 0, y: 0}} end={{x: 1, y: 1}}/>
          <View style={{zIndex: 2}}>
            <Text style={styles.cardLabel}>TOTAL BALANCE</Text>
            <Text style={styles.cardBalance}>{formatMoney(totalValue)}</Text>
            <View style={styles.cardStatsRow}>
              <View style={[styles.statPill, {backgroundColor: isProfit ? 'rgba(76, 175, 80, 0.2)' : 'rgba(255, 82, 82, 0.2)'}]}>
                <Ionicons name={isProfit ? "arrow-up" : "arrow-down"} size={12} color={isProfit ? "#4CAF50" : "#FF5252"} />
                <Text style={{color: isProfit ? "#4CAF50" : "#FF5252", fontWeight: 'bold', marginLeft: 4, fontSize: 13}}>
                  {formatMoney(Math.abs(totalProfit))}
                </Text>
              </View>
              <Text style={styles.statLabel}>All time profit</Text>
            </View>
          </View>
        </LinearGradient>

        {/* === GLASS TILE ACTIONS === */}
        <View style={styles.actionsGrid}>
          
          {/* BUY BUTTON */}
          <TouchableOpacity 
            style={styles.actionTile} 
            activeOpacity={0.7}
            onPress={() => { Haptics.selectionAsync(); setModalVisible(true); }}
          >
             <LinearGradient colors={['#4A90E2', '#007AFF']} style={styles.actionGradient}>
                <Ionicons name="add" size={28} color="white" />
                <Text style={styles.actionText}>Buy</Text>
             </LinearGradient>
          </TouchableOpacity>

          {/* SEND BUTTON */}
          <TouchableOpacity style={styles.actionTile} activeOpacity={0.7} onPress={() => Haptics.selectionAsync()}>
             <View style={styles.actionGlass}>
                <Ionicons name="arrow-up" size={24} color="white" />
                <Text style={styles.actionTextGlass}>Send</Text>
             </View>
          </TouchableOpacity>

          {/* NEWS BUTTON (REPLACES RECEIVE) */}
          <TouchableOpacity 
            style={styles.actionTile} 
            activeOpacity={0.7} 
            onPress={() => { 
              Haptics.selectionAsync(); 
              navigation.navigate('News'); 
            }}
          >
             <View style={styles.actionGlass}>
                <Ionicons name="newspaper-outline" size={24} color="white" />
                <Text style={styles.actionTextGlass}>News</Text>
             </View>
          </TouchableOpacity>

        </View>

        {/* === TRENDING SECTION === */}
        <View style={{paddingLeft: 20, marginBottom: 25}}>
          <Text style={styles.sectionHeader}>Trending</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {trending.map((item) => (
              <TouchableOpacity key={item.item.id} style={styles.trendCard} activeOpacity={0.8}>
                  <Image source={{ uri: item.item.small }} style={styles.trendIcon} />
                  <View>
                    <Text style={styles.trendSymbol}>{item.item.symbol}</Text>
                    <Text style={{color: item.item.data.price_change_percentage_24h.usd >= 0 ? '#4CAF50' : '#FF5252', fontSize: 11, fontWeight: '600'}}>
                      {item.item.data.price_change_percentage_24h.usd.toFixed(1)}%
                    </Text>
                  </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* === ASSET LIST === */}
        <Text style={[styles.sectionHeader, {marginLeft: 20}]}>Portfolio</Text>
        {coins.map((coin) => (
            <TouchableOpacity 
              key={coin.id}
              style={styles.coinCard} 
              activeOpacity={0.7}
              onPress={() => { Haptics.selectionAsync(); navigation.navigate('Detail', { coin }); }} 
            >
              <View style={styles.rowLeft}>
                <View style={styles.iconContainer}>
                  <Image source={{ uri: coin.image_url }} style={styles.coinIcon} />
                </View>
                <View>
                  <Text style={styles.coinName}>{coin.name}</Text>
                  <Text style={styles.coinSymbol}>{coin.amount} {coin.symbol}</Text>
                </View>
              </View>
              <View style={styles.rowRight}>
                <Text style={styles.coinPrice}>{formatMoney(coin.price * coin.amount)}</Text>
                <Text style={{color: coin.price_change_24h >= 0 ? '#4CAF50' : '#FF5252', fontSize: 13, fontWeight: '500', textAlign: 'right'}}>
                  {coin.price_change_24h >= 0 ? '+' : ''}{coin.price_change_24h?.toFixed(2)}%
                </Text>
              </View>
            </TouchableOpacity>
        ))}
        {coins.length === 0 && <Text style={styles.emptyText}>No assets yet.</Text>}
      </ScrollView>

      {/* === SLIDE-UP MODAL (KEYBOARD AWARE) === */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView 
           behavior={Platform.OS === "ios" ? "padding" : "height"}
           style={{flex: 1}}
        >
          <TouchableOpacity 
             style={styles.modalOverlay} 
             activeOpacity={1} 
             onPress={() => { Keyboard.dismiss(); setModalVisible(false); }}
          >
            <TouchableWithoutFeedback onPress={() => Keyboard.dismiss()}>
              <View style={styles.modalContent}>
                
                <View style={styles.modalHandle} />

                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Add New Asset</Text>
                  <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.closeBtn}>
                    <Ionicons name="close" size={20} color="#888" />
                  </TouchableOpacity>
                </View>

                <Text style={styles.inputLabel}>TOKEN SYMBOL</Text>
                <View style={styles.inputContainer}>
                   <Ionicons name="search" size={20} color="#666" style={{marginRight: 10}}/>
                   <TextInput 
                      style={styles.modalInput} 
                      placeholder="e.g. BTC, ETH, SOL" 
                      placeholderTextColor="#444" 
                      value={coinInput} 
                      onChangeText={setCoinInput} 
                      autoCapitalize="characters"
                      autoFocus={true}
                   />
                </View>

                <Text style={styles.inputLabel}>QUANTITY HELD</Text>
                <View style={styles.inputContainer}>
                   <Ionicons name="wallet-outline" size={20} color="#666" style={{marginRight: 10}}/>
                   <TextInput 
                      style={styles.modalInput} 
                      placeholder="0.00" 
                      placeholderTextColor="#444" 
                      value={amountInput} 
                      onChangeText={setAmountInput} 
                      keyboardType="numeric"
                   />
                </View>

                <TouchableOpacity style={styles.addAssetBtn} onPress={addCoin}>
                   {loading ? (
                     <Text style={styles.addAssetBtnText}>Searching...</Text>
                   ) : (
                     <Text style={styles.addAssetBtnText}>Add Asset</Text>
                   )}
                </TouchableOpacity>

              </View>
            </TouchableWithoutFeedback>
          </TouchableOpacity>
        </KeyboardAvoidingView>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050505' }, 
  
  // Header
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 15 },
  welcomeText: { color: '#888', fontSize: 14, fontWeight: '500' },
  usernameText: { color: 'white', fontSize: 22, fontWeight: '700', marginTop: 2 },
  iconBtn: { padding: 10, backgroundColor: '#1A1A1A', borderRadius: 50, borderWidth: 1, borderColor: '#333' },
  
  // Portfolio Card
  portfolioCard: { margin: 20, padding: 25, borderRadius: 24, height: 170, justifyContent: 'center', borderWidth: 1, borderColor: '#333', overflow: 'hidden' },
  glow: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  cardLabel: { color: '#888', fontSize: 13, marginBottom: 8, fontWeight: '600', letterSpacing: 1 },
  cardBalance: { color: 'white', fontSize: 38, fontWeight: '800', marginBottom: 15 },
  cardStatsRow: { flexDirection: 'row', alignItems: 'center' },
  statPill: { flexDirection: 'row', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, marginRight: 10, alignItems: 'center' },
  statLabel: { color: '#666', fontSize: 12, fontWeight: '500' },

  // Action Tiles
  actionsGrid: { flexDirection: 'row', gap: 12, marginHorizontal: 20, marginBottom: 30 },
  actionTile: { flex: 1, height: 80, borderRadius: 20, overflow: 'hidden' },
  actionGradient: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  actionGlass: { flex: 1, backgroundColor: '#111', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#222', borderRadius: 20 },
  actionText: { color: 'white', fontWeight: 'bold', marginTop: 5, fontSize: 14 },
  actionTextGlass: { color: '#BBB', fontWeight: '600', marginTop: 5, fontSize: 13 },

  // Sections
  sectionHeader: { color: 'white', fontSize: 18, fontWeight: '700', marginBottom: 15 },
  
  // Trending
  trendCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#111', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 20, marginRight: 12, borderWidth: 1, borderColor: '#222' },
  trendIcon: { width: 32, height: 32, borderRadius: 16, marginRight: 10 },
  trendSymbol: { color: 'white', fontWeight: 'bold', fontSize: 14, marginRight: 6 },

  // List Items
  coinCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: 20, marginBottom: 12, padding: 16, backgroundColor: '#111', borderRadius: 20, borderWidth: 1, borderColor: '#222' },
  rowLeft: { flexDirection: 'row', alignItems: 'center' },
  iconContainer: { padding: 8, backgroundColor: '#000', borderRadius: 20, marginRight: 12, borderWidth: 1, borderColor: '#222' },
  coinIcon: { width: 32, height: 32, borderRadius: 16 },
  coinName: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  coinSymbol: { color: '#666', fontSize: 13, marginTop: 2, fontWeight: '600' },
  rowRight: { alignItems: 'flex-end' },
  coinPrice: { color: 'white', fontSize: 16, fontWeight: 'bold', marginBottom: 4 },
  emptyText: { color: '#444', textAlign: 'center', marginTop: 30 },

  // Modal Styles
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#1A1A1A', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 50, borderWidth: 1, borderColor: '#333' },
  modalHandle: { width: 40, height: 4, backgroundColor: '#333', borderRadius: 2, alignSelf: 'center', marginBottom: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 25 },
  modalTitle: { color: 'white', fontSize: 20, fontWeight: 'bold' },
  closeBtn: { padding: 5, backgroundColor: '#222', borderRadius: 15 },
  
  inputLabel: { color: '#666', fontSize: 12, fontWeight: 'bold', marginBottom: 8, marginTop: 5 },
  inputContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#0A0A0A', borderWidth: 1, borderColor: '#333', borderRadius: 12, paddingHorizontal: 15, marginBottom: 20, height: 55 },
  modalInput: { flex: 1, color: 'white', fontSize: 16, height: '100%' },
  
  addAssetBtn: { backgroundColor: '#4A90E2', borderRadius: 14, height: 55, justifyContent: 'center', alignItems: 'center', marginTop: 10 },
  addAssetBtnText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
});