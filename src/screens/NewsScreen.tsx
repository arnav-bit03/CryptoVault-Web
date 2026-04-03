import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, Linking, ActivityIndicator, SafeAreaView, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

export default function NewsScreen({ navigation }: any) {
  const [news, setNews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchNews();
  }, []);

  async function fetchNews() {
    try {
      // Free Crypto News API
      const response = await fetch('https://min-api.cryptocompare.com/data/v2/news/?lang=EN');
      const data = await response.json();
      setNews(data.Data || []);
    } catch (e) {
      console.log("Error fetching news");
    }
    setLoading(false);
  }

  const openLink = (url: string) => {
    Linking.openURL(url);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Header */}
      <SafeAreaView style={{backgroundColor: '#050505'}}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Crypto News</Text>
          <View style={{width: 40}} /> 
        </View>
      </SafeAreaView>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#4A90E2" />
        </View>
      ) : (
        <FlatList
          data={news}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{padding: 20}}
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.card} activeOpacity={0.7} onPress={() => openLink(item.url)}>
              <View style={styles.row}>
                <Image source={{ uri: item.imageurl }} style={styles.thumbnail} />
                <View style={styles.textContainer}>
                  <Text style={styles.source}>{item.source_info.name}</Text>
                  <Text style={styles.title} numberOfLines={3}>{item.title}</Text>
                  <Text style={styles.time}>
                    {new Date(item.published_on * 1000).toLocaleDateString()}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050505' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 10 },
  backBtn: { padding: 8, backgroundColor: '#1A1A1A', borderRadius: 20, borderWidth: 1, borderColor: '#333' },
  headerTitle: { color: 'white', fontSize: 18, fontWeight: 'bold' },

  card: { backgroundColor: '#1A1A1A', marginBottom: 15, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: '#222' },
  row: { flexDirection: 'row' },
  thumbnail: { width: 100, height: '100%' },
  textContainer: { flex: 1, padding: 15 },
  source: { color: '#4A90E2', fontSize: 12, fontWeight: 'bold', marginBottom: 5, textTransform: 'uppercase' },
  title: { color: 'white', fontSize: 15, fontWeight: '600', lineHeight: 22, marginBottom: 8 },
  time: { color: '#666', fontSize: 12 },
});