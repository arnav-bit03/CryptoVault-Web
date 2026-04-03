/**
 * CRYPTOVAULT - REFOCUSED AS A CMC ALTERNATIVE
 */

import React, { useState, useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer, DarkTheme, Theme } from '@react-navigation/native';
import { supabase } from './src/lib/supabase';
import { AuthScreen } from './src/screens/AuthScreen';
import { AppNavigator } from './src/navigation/AppNavigator';
import { PortfolioProvider } from './src/context/PortfolioContext';
import { useFonts, Inter_400Regular, Inter_600SemiBold, Inter_700Bold, Inter_900Black } from '@expo-google-fonts/inter';

const EliteTheme: Theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: '#040406', // Deeper slate/black
    card: '#0a0a10',
    border: '#1a1a24'
  }
};

export default function App() {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_900Black
  });

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
    });

    return () => subscription?.unsubscribe();
  }, []);

  if (!fontsLoaded || loading) {
    return <View style={{flex: 1, backgroundColor: '#040406', justifyContent: 'center'}}><ActivityIndicator size="large" color="#6e45e2" /></View>;
  }

  return (
    <PortfolioProvider>
      <NavigationContainer theme={EliteTheme}>
        {session ? <AppNavigator /> : <AuthScreen />}
      </NavigationContainer>
    </PortfolioProvider>
  );
}