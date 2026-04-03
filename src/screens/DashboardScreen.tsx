import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, TextInput, FlatList, ActivityIndicator, SafeAreaView, Alert, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { supabase } from '../lib/supabase';
import { fetchTopCoins } from '../services/api';
import { Coin } from '../types';
import { usePortfolio } from '../context/PortfolioContext';

export function DashboardScreen() {
  const { balance, portfolio, buyCoin, sellCoin, addBalance } = usePortfolio();
  
  const [featuredCoins, setFeaturedCoins] = useState<Coin[]>([]);
  const [allCoins, setAllCoins] = useState<Coin[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeAction, setActiveAction] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  
  // Trade state
  const [selectedToBuy, setSelectedToBuy] = useState<Coin | null>(null);
  const [selectedToSell, setSelectedToSell] = useState<string | null>(null);
  const [tradeQuantity, setTradeQuantity] = useState('');

  useEffect(() => {
    loadFeatured();
  }, []);

  const loadFeatured = async () => {
    setLoading(true);
    const coins = await fetchTopCoins(1, 100); 
    setFeaturedCoins(coins.slice(0, 5));
    setAllCoins(coins);
    setLoading(false);
  };

  const filteredCoins = allCoins.filter(c => c.name.toLowerCase().includes(search.toLowerCase()) || c.symbol.toLowerCase().includes(search.toLowerCase()));

  const handleBuy = () => {
    if (!selectedToBuy) return;
    const usd = parseFloat(tradeQuantity);
    if (isNaN(usd) || usd <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid USD amount to buy.');
      return;
    }
    const success = buyCoin(
      { id: selectedToBuy.id, name: selectedToBuy.name, symbol: selectedToBuy.symbol },
      usd,
      selectedToBuy.current_price
    );
    if (success) {
      Alert.alert('Trade Executed', `You bought $${usd} worth of ${selectedToBuy.name}!`);
      closeModal();
    } else {
      Alert.alert('Insufficient Funds', 'You do not have enough USD balance.');
    }
  };

  const handleSell = () => {
    if (!selectedToSell) return;
    const holding = portfolio.find(p => p.id === selectedToSell);
    const coinLive = allCoins.find(c => c.id === selectedToSell);
    if (!holding || !coinLive) return;

    const qty = parseFloat(tradeQuantity);
    if (isNaN(qty) || qty <= 0 || qty > holding.amount) {
      Alert.alert('Invalid Amount', `Please enter a valid amount up to ${holding.amount} ${holding.symbol}`);
      return;
    }
    const success = sellCoin(selectedToSell, qty, coinLive.current_price);
    if (success) {
      Alert.alert('Trade Executed', `Successfully sold ${qty} ${holding.symbol}.`);
      closeModal();
    }
  };

  const handleDeposit = () => {
    const usd = parseFloat(tradeQuantity);
    if (isNaN(usd) || usd <= 0) {
      Alert.alert('Invalid Amount', 'Enter a valid amount to deposit.');
      return;
    }
    addBalance(usd);
    Alert.alert('Deposit Successful', `$${usd.toLocaleString()} has been credited to your simulator balance.`);
    closeModal();
  };

  const closeModal = () => {
    setActiveAction(null);
    setSelectedToBuy(null);
    setSelectedToSell(null);
    setTradeQuantity('');
    setSearch('');
  };

  return (
    <SafeAreaView style={styles.dashboardContainer}>
      <View style={styles.webContainer}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom: 100, paddingHorizontal: 25}}>
        <View style={styles.header}>
          <Text style={styles.welcomeText}>CRYPTOVAULT</Text>
          <TouchableOpacity onPress={() => supabase.auth.signOut()}>
            <Ionicons name="power" size={24} color="#ff3b30" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity onPress={() => {}}>
          <LinearGradient colors={['#301980', '#0a052b', '#030114']} style={styles.balanceCard} start={{x:0, y:0}} end={{x:1, y:1}}>
            <Text style={styles.balanceLabel}>AVAILABLE CASH (SIMULATED)</Text>
            <Text style={styles.balanceAmount}>${balance.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</Text>
            <Text style={styles.tagText}>PAPER TRADING MODE ACTIVE</Text>
          </LinearGradient>
        </TouchableOpacity>

        <View style={styles.actionBar}>
          <ActionBtn icon="add" label="Buy" color="#39ff14" onPress={() => setActiveAction('buy')} />
          <ActionBtn icon="swap-horizontal" label="Sell" color="#ff007f" onPress={() => setActiveAction('sell')} />
          <ActionBtn icon="arrow-up" label="Send" color="#444" onPress={() => Alert.alert("Unavailable", "Send functionality requires a real crypto wallet config.")} />
          <ActionBtn icon="cash" label="Deposit" color="#00f2ff" onPress={() => setActiveAction('deposit')} />
        </View>

        <Text style={styles.sectionTitle}>Dashboard Top Assets</Text>
        {loading ? (
          <ActivityIndicator size="large" color="#6e45e2" style={{marginTop: 20}} />
        ) : (
          <View style={styles.tableContainer}>
            <View style={styles.tableHeader}>
              <Text style={[styles.headerCell, {flex: 2}]}>Coin</Text>
              <Text style={[styles.headerCell, {flex: 1, textAlign: 'right'}]}>Price</Text>
              <Text style={[styles.headerCell, {flex: 1, textAlign: 'right'}]}>24h %</Text>
            </View>
            {featuredCoins.map((item, index) => (
              <TouchableOpacity key={item.id} style={styles.assetRow}>
                <View style={[styles.coinCol, {flex: 2}]}>
                  <Text style={styles.rankBadge}>{index + 1}</Text>
                  <Image source={{ uri: item.image }} style={styles.assetIcon} />
                  <View style={{marginLeft: 12}}>
                    <Text style={styles.assetName}>{item.name}</Text>
                    <Text style={styles.assetSymbol}>{item.symbol.toUpperCase()}</Text>
                  </View>
                </View>
                <Text style={[styles.assetPrice, {flex: 1, textAlign: 'right'}]}>
                  ${item.current_price.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 6})}
                </Text>
                <View style={{flex: 1, alignItems: 'flex-end'}}>
                  <Text style={{color: item.price_change_percentage_24h >= 0 ? '#39ff14' : '#ff3b30', fontSize: 13, fontFamily: 'Inter_700Bold'}}>
                    {item.price_change_percentage_24h > 0 ? '▲' : '▼'} {Math.abs(item.price_change_percentage_24h).toFixed(2)}%
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      {/* --- GLASSMORPHISM MODAL ENHANCEMENT --- */}
      <Modal visible={activeAction !== null} animationType="slide" transparent>
        <BlurView intensity={90} tint="dark" style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalLine} />
            <Text style={styles.modalTitle}>{activeAction?.toUpperCase()} ASSET</Text>

            {activeAction === 'buy' && (
              <View style={{width: '100%', height: 450}}>
                {!selectedToBuy ? (
                  <>
                    <TextInput placeholder="Search top 100 coins..." placeholderTextColor="#666" style={styles.searchBar} onChangeText={setSearch} />
                    <FlatList 
                      data={filteredCoins}
                      keyExtractor={item => item.id}
                      renderItem={({item}) => (
                        <TouchableOpacity style={styles.coinSelectItem} onPress={() => setSelectedToBuy(item)}>
                          <View style={{flexDirection: 'row', alignItems: 'center'}}>
                            <Image source={{ uri: item.image }} style={{ width: 24, height: 24, borderRadius: 12, marginRight: 10 }} />
                            <Text style={{color: 'white', fontFamily: 'Inter_600SemiBold'}}>{item.name} <Text style={{color: '#666'}}>({item.symbol.toUpperCase()})</Text></Text>
                          </View>
                          <Text style={{color: '#6e45e2', fontFamily: 'Inter_700Bold'}}>${item.current_price.toLocaleString(undefined, {maximumFractionDigits: 6})}</Text>
                        </TouchableOpacity>
                      )}
                      showsVerticalScrollIndicator={false}
                    />
                  </>
                ) : (
                  <View style={{alignItems: 'center', width: '100%'}}>
                    <Text style={{color: '#aaa', fontFamily: 'Inter_400Regular'}}>Current Price: <Text style={{color: 'white'}}>${selectedToBuy.current_price}</Text></Text>
                    <TextInput 
                      placeholder="Enter USD Amount (e.g. 5000)" 
                      placeholderTextColor="#444" 
                      style={styles.amountInput} 
                      keyboardType="numeric" 
                      onChangeText={setTradeQuantity} 
                      autoFocus 
                    />
                    <View style={styles.previewBox}>
                       <Text style={{color: '#888', fontFamily: 'Inter_400Regular'}}>You will receive approximately:</Text>
                       <Text style={{color: '#39ff14', fontSize: 24, fontFamily: 'Inter_900Black', marginTop: 10}}>
                         {tradeQuantity ? (parseFloat(tradeQuantity) / selectedToBuy.current_price).toFixed(6) : '0.00'} {selectedToBuy.symbol.toUpperCase()}
                       </Text>
                    </View>
                    <TouchableOpacity style={styles.confirmBtn} onPress={handleBuy}>
                      <Text style={{color: 'white', fontFamily: 'Inter_900Black', fontSize: 16}}>EXECUTE TRADE</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}

            {activeAction === 'sell' && (
              <View style={{width: '100%', height: 450}}>
                {!selectedToSell ? (
                  <>
                    {portfolio.length === 0 && <Text style={{color: '#666', textAlign: 'center', marginTop: 30}}>No assets in portfolio to sell.</Text>}
                    <FlatList 
                      data={portfolio}
                      keyExtractor={item => item.id}
                      renderItem={({item}) => {
                         const liveCoin = allCoins.find(c => c.id === item.id);
                         const liveVal = liveCoin ? (liveCoin.current_price * item.amount).toFixed(2) : '...';
                         return (
                          <TouchableOpacity style={styles.coinSelectItem} onPress={() => setSelectedToSell(item.id)}>
                            <View style={{flexDirection: 'row', alignItems: 'center'}}>
                              {liveCoin?.image ? (
                                <Image source={{ uri: liveCoin.image }} style={{ width: 24, height: 24, borderRadius: 12, marginRight: 10 }} />
                              ) : null}
                              <View>
                                <Text style={{color: 'white', fontFamily: 'Inter_600SemiBold'}}>{item.name}</Text>
                                <Text style={{color: '#666', fontSize: 12}}>{item.amount.toFixed(6)} {item.symbol.toUpperCase()}</Text>
                              </View>
                            </View>
                            <Text style={{color: '#ff007f', fontFamily: 'Inter_700Bold'}}>${liveVal}</Text>
                          </TouchableOpacity>
                         )
                      }}
                    />
                  </>
                ) : (
                  <View style={{alignItems: 'center', width: '100%'}}>
                    <Text style={{color: '#aaa', fontFamily: 'Inter_400Regular'}}>Selling {portfolio.find(p=>p.id===selectedToSell)?.name}</Text>
                    <TextInput 
                      placeholder="Enter Coin Quantity to Sell" 
                      placeholderTextColor="#444" 
                      style={styles.amountInput} 
                      keyboardType="numeric" 
                      onChangeText={setTradeQuantity} 
                      autoFocus 
                    />
                    <TouchableOpacity style={[styles.confirmBtn, {backgroundColor: '#ff007f'}]} onPress={handleSell}>
                      <Text style={{color: 'white', fontFamily: 'Inter_900Black', fontSize: 16}}>SELL FOR USD</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}

            {activeAction === 'deposit' && (
              <View style={{alignItems: 'center', width: '100%'}}>
                <TextInput 
                  placeholder="Enter Mock USD Amount" 
                  placeholderTextColor="#444" 
                  style={styles.amountInput} 
                  keyboardType="numeric" 
                  onChangeText={setTradeQuantity} 
                  autoFocus 
                />
                <TouchableOpacity style={styles.confirmBtn} onPress={handleDeposit}>
                  <Text style={{color: 'white', fontFamily: 'Inter_900Black', fontSize: 16}}>DEPOSIT CASH</Text>
                </TouchableOpacity>
              </View>
            )}

            <TouchableOpacity style={styles.closeBtn} onPress={closeModal}>
              <Text style={{color: '#666', fontFamily: 'Inter_700Bold'}}>CANCEL & CLOSE</Text>
            </TouchableOpacity>
          </View>
        </BlurView>
      </Modal>

      </View>
    </SafeAreaView>
  );
}

// --- UI COMPONENTS ---
function ActionBtn({ icon, label, color, onPress }: any) {
  return (
    <TouchableOpacity style={styles.actionItem} onPress={onPress}>
      <View style={[styles.actionIcon, { borderColor: color, shadowColor: color }]}>
        <Ionicons name={icon} size={28} color={color} />
      </View>
      <Text style={styles.actionLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  dashboardContainer: { flex: 1, backgroundColor: '#040406', alignItems: 'center' },
  webContainer: { width: '100%', maxWidth: 1200, flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 20, marginBottom: 30 },
  welcomeText: { color: 'white', fontSize: 26, fontFamily: 'Inter_900Black', letterSpacing: -1 },
  balanceCard: { padding: 35, borderRadius: 12, marginBottom: 40, elevation: 15, borderWidth: 1, borderColor: '#1F1147' },
  balanceLabel: { color: '#9782ea', fontSize: 11, fontFamily: 'Inter_700Bold', letterSpacing: 1.5 },
  balanceAmount: { color: 'white', fontSize: 46, fontFamily: 'Inter_900Black', marginVertical: 10, letterSpacing: -1 },
  tagText: { color: '#39ff14', fontSize: 11, fontFamily: 'Inter_700Bold', marginTop: 5 },
  actionBar: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 45, paddingHorizontal: 0 },
  actionItem: { alignItems: 'center', flex: 1 },
  actionIcon: { width: 56, height: 56, borderRadius: 16, borderWidth: 1.5, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(20,20,30,0.6)', shadowOffset: {width: 0, height: 0}, shadowOpacity: 0.5, shadowRadius: 15 },
  actionLabel: { color: '#888', fontSize: 13, marginTop: 12, fontFamily: 'Inter_700Bold' },
  sectionTitle: { color: 'white', fontSize: 22, fontFamily: 'Inter_900Black', marginBottom: 20 },
  tableContainer: { flex: 1, backgroundColor: '#040406', borderRadius: 8, overflow: 'hidden' },
  tableHeader: { flexDirection: 'row', paddingVertical: 15, paddingHorizontal: 15, borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#1F1147', backgroundColor: '#0A0A10' },
  headerCell: { color: '#888', fontSize: 12, fontFamily: 'Inter_700Bold' },
  assetRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, paddingHorizontal: 15, borderBottomWidth: 1, borderBottomColor: '#1a1a24' },
  coinCol: { flexDirection: 'row', alignItems: 'center' },
  assetIcon: { width: 28, height: 28, borderRadius: 14 },
  assetName: { color: 'white', fontFamily: 'Inter_700Bold', fontSize: 15 },
  rankBadge: { color: '#888', backgroundColor: '#1F1147', fontSize: 10, paddingHorizontal: 5, paddingVertical: 1, borderRadius: 4, marginRight: 10, fontFamily: 'Inter_600SemiBold', overflow: 'hidden' },
  assetSymbol: { color: '#888', fontSize: 12, fontFamily: 'Inter_600SemiBold', marginTop: 2 },
  assetPrice: { color: 'white', fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#0A0A10', paddingHorizontal: 30, paddingBottom: 50, borderTopLeftRadius: 20, borderTopRightRadius: 20, alignItems: 'center', borderTopWidth: 1, borderTopColor: '#1F1147' },
  modalLine: { width: 45, height: 5, backgroundColor: '#222', borderRadius: 10, marginVertical: 20 },
  modalTitle: { color: 'white', fontSize: 18, fontFamily: 'Inter_900Black', marginBottom: 25, letterSpacing: 1.5 },
  searchBar: { width: '100%', backgroundColor: '#111520', color: 'white', padding: 20, borderRadius: 18, marginBottom: 20, borderWidth: 1, borderColor: '#1F1147', fontFamily: 'Inter_400Regular' },
  amountInput: { width: '100%', backgroundColor: '#111520', color: 'white', padding: 25, borderRadius: 20, marginVertical: 20, borderWidth: 1, borderColor: '#1F1147', fontSize: 24, fontFamily: 'Inter_700Bold', textAlign: 'center' },
  coinSelectItem: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: '#1F1147', backgroundColor: '#0a0a10', opacity: 0.9 },
  confirmBtn: { width: '100%', padding: 22, backgroundColor: '#6e45e2', borderRadius: 20, alignItems: 'center', marginTop: 10, shadowColor: '#6e45e2', shadowOffset: {width:0, height:5}, shadowOpacity: 0.4, shadowRadius: 10 },
  previewBox: { width: '100%', padding: 20, backgroundColor: 'rgba(57, 255, 20, 0.05)', borderRadius: 15, alignItems: 'center', marginBottom: 20, borderWidth: 1, borderColor: 'rgba(57, 255, 20, 0.2)' },
  closeBtn: { marginTop: 30, padding: 15 }
});
