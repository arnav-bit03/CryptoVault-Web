import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Image, ScrollView, Switch, SafeAreaView, StatusBar } from 'react-native';
import { supabase } from '../lib/supabaseClient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

export default function SettingsScreen({ navigation }: any) {
  const [session, setSession] = useState<any>(null);
  const [faceIdEnabled, setFaceIdEnabled] = useState(true); // Visual state for toggle
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  useEffect(() => {
    // Hide default header to use our custom one
    navigation.setOptions({ headerShown: false });
    
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });
  }, []);

  // --- ACTIONS ---
  async function handleLogout() {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    Alert.alert("Log Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Log Out", style: 'destructive', onPress: async () => {
          const { error } = await supabase.auth.signOut();
          if (error) Alert.alert("Error", error.message);
      }}
    ]);
  }

  async function handleResetData() {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    Alert.alert("Reset Portfolio", "This will permanently delete ALL your assets. This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete Everything", style: 'destructive', onPress: async () => {
          const { data: { session } } = await supabase.auth.getSession();
          if (session) {
            await supabase.from('coins').delete().eq('user_id', session.user.id);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            Alert.alert("Reset Complete", "Your portfolio is empty.");
          }
      }}
    ]);
  }

  const toggleFaceId = () => {
    Haptics.selectionAsync();
    setFaceIdEnabled(!faceIdEnabled);
  };

  const toggleNotifications = () => {
    Haptics.selectionAsync();
    setNotificationsEnabled(!notificationsEnabled);
  };

  // --- DYNAMIC NAME ---
  const email = session?.user?.email || "Investor";
  const namePart = email.split('@')[0];
  const dynamicName = namePart.charAt(0).toUpperCase() + namePart.slice(1);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* 1. CUSTOM HEADER */}
      <SafeAreaView style={{backgroundColor: '#050505'}}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Settings</Text>
          <View style={{width: 40}} /> 
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={{paddingBottom: 50}}>
        
        {/* 2. PROFILE CARD */}
        <View style={styles.profileSection}>
          <View style={styles.avatarContainer}>
             <Text style={styles.avatarText}>{dynamicName.charAt(0)}</Text>
          </View>
          <Text style={styles.profileName}>Mr. {dynamicName}</Text>
          <Text style={styles.profileEmail}>{email}</Text>
          <View style={styles.proBadge}>
            <Text style={styles.proText}>PRO MEMBER</Text>
          </View>
        </View>

        {/* 3. SETTINGS GROUPS */}
        
        {/* --- SECURITY SECTION --- */}
        <Text style={styles.sectionHeader}>PREFERENCES</Text>
        <View style={styles.sectionContainer}>
          
          {/* Row 1: Face ID */}
          <View style={styles.row}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconBox, {backgroundColor: '#007AFF'}]}>
                <Ionicons name="scan-outline" size={20} color="white" />
              </View>
              <Text style={styles.rowLabel}>Face ID Login</Text>
            </View>
            <Switch 
              trackColor={{ false: "#333", true: "#007AFF" }}
              thumbColor={"#fff"}
              onValueChange={toggleFaceId}
              value={faceIdEnabled}
            />
          </View>

          <View style={styles.divider} />

          {/* Row 2: Notifications */}
          <View style={styles.row}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconBox, {backgroundColor: '#FF9500'}]}>
                <Ionicons name="notifications-outline" size={20} color="white" />
              </View>
              <Text style={styles.rowLabel}>Price Alerts</Text>
            </View>
            <Switch 
              trackColor={{ false: "#333", true: "#FF9500" }}
              thumbColor={"#fff"}
              onValueChange={toggleNotifications}
              value={notificationsEnabled}
            />
          </View>

        </View>

        {/* --- SUPPORT SECTION --- */}
        <Text style={styles.sectionHeader}>SUPPORT</Text>
        <View style={styles.sectionContainer}>
          <TouchableOpacity style={styles.row} onPress={() => Haptics.selectionAsync()}>
             <View style={styles.rowLeft}>
                <View style={[styles.iconBox, {backgroundColor: '#34C759'}]}>
                  <Ionicons name="help-buoy-outline" size={20} color="white" />
                </View>
                <Text style={styles.rowLabel}>Help Center</Text>
             </View>
             <Ionicons name="chevron-forward" size={20} color="#666" />
          </TouchableOpacity>
          
          <View style={styles.divider} />

          <TouchableOpacity style={styles.row} onPress={() => Haptics.selectionAsync()}>
             <View style={styles.rowLeft}>
                <View style={[styles.iconBox, {backgroundColor: '#5856D6'}]}>
                  <Ionicons name="star-outline" size={20} color="white" />
                </View>
                <Text style={styles.rowLabel}>Rate Us</Text>
             </View>
             <Ionicons name="chevron-forward" size={20} color="#666" />
          </TouchableOpacity>
        </View>

        {/* --- DANGER ZONE --- */}
        <Text style={styles.sectionHeader}>DATA & ACCOUNT</Text>
        <View style={styles.sectionContainer}>
          
          <TouchableOpacity style={styles.row} onPress={handleResetData}>
             <View style={styles.rowLeft}>
                <View style={[styles.iconBox, {backgroundColor: '#FF3B30'}]}>
                  <Ionicons name="trash-outline" size={20} color="white" />
                </View>
                <Text style={[styles.rowLabel, {color: '#FF3B30'}]}>Reset Portfolio</Text>
             </View>
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity style={styles.row} onPress={handleLogout}>
             <View style={styles.rowLeft}>
                <View style={[styles.iconBox, {backgroundColor: '#1C1C1E', borderWidth: 1, borderColor: '#333'}]}>
                  <Ionicons name="log-out-outline" size={20} color="#888" />
                </View>
                <Text style={styles.rowLabel}>Log Out</Text>
             </View>
          </TouchableOpacity>

        </View>

        <Text style={styles.versionText}>Crypto Tracker v2.0.1 • Built with Expo</Text>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050505' },
  
  // Header
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 10 },
  backBtn: { padding: 8, backgroundColor: '#1A1A1A', borderRadius: 20, borderWidth: 1, borderColor: '#333' },
  headerTitle: { color: 'white', fontSize: 18, fontWeight: 'bold' },

  // Profile Section
  profileSection: { alignItems: 'center', marginVertical: 30 },
  avatarContainer: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#1A1A1A', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#333', marginBottom: 15 },
  avatarText: { color: '#4A90E2', fontSize: 32, fontWeight: 'bold' },
  profileName: { color: 'white', fontSize: 22, fontWeight: 'bold', marginBottom: 4 },
  profileEmail: { color: '#888', fontSize: 14 },
  proBadge: { marginTop: 12, backgroundColor: '#1A1A1A', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 10, borderWidth: 1, borderColor: '#333' },
  proText: { color: '#FFD700', fontSize: 10, fontWeight: '900', letterSpacing: 1 },

  // Sections
  sectionHeader: { color: '#666', fontSize: 13, fontWeight: 'bold', marginLeft: 25, marginBottom: 10, marginTop: 20 },
  sectionContainer: { backgroundColor: '#1A1A1A', marginHorizontal: 20, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: '#222' },
  
  // Rows
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  rowLeft: { flexDirection: 'row', alignItems: 'center' },
  iconBox: { width: 32, height: 32, borderRadius: 8, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  rowLabel: { color: 'white', fontSize: 16, fontWeight: '500' },
  
  divider: { height: 1, backgroundColor: '#222', marginLeft: 60 },

  versionText: { color: '#333', textAlign: 'center', marginTop: 40, fontSize: 12, fontWeight: '600' },
});