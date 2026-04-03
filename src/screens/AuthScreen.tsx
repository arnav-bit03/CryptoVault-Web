import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import emailjs from '@emailjs/browser';
import { supabase } from '../lib/supabase';

export function AuthScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleAuth = async () => {
    setLoading(true);
    if (!isSignUp) {
      // Normal Login
      const { error } = await supabase.auth.signInWithPassword({email, password});
      if (error) Alert.alert("Login Failed", error.message);
    } else {
      // Registration + EmailJS logic
      const { data, error } = await supabase.auth.signUp({email, password});
      
      if (error) {
        Alert.alert("Registration Failed", error.message);
      } else if (data.user) {
        // Successful First-time Registration!
        sendWelcomeEmail(email);

        if (!data.session) {
          Alert.alert(
            "Registration Successful!", 
            "Please check your inbox and verify your email address to unlock your vault."
          );
          setIsSignUp(false);
          setPassword('');
        }
      }
    }
    setLoading(false);
  };

  const sendWelcomeEmail = async (userEmail: string) => {
    const serviceId = process.env.EXPO_PUBLIC_EMAILJS_SERVICE_ID;
    const templateId = process.env.EXPO_PUBLIC_EMAILJS_TEMPLATE_ID;
    const publicKey = process.env.EXPO_PUBLIC_EMAILJS_PUBLIC_KEY;

    if (!serviceId || !templateId || !publicKey || serviceId === 'your_service_id_here') {
       console.log("EmailJS keys missing. Welcome email not sent.");
       return;
    }

    try {
      await emailjs.send(
        serviceId,
        templateId,
        {
          user_email: userEmail,
          to_name: userEmail.split('@')[0], 
          reply_to: "support@cryptovault.com"
        },
        publicKey
      );
      console.log("Welcome email sent successfully!");
    } catch (err) {
      console.error("Email sending failed:", err);
    }
  };

  return (
    <LinearGradient colors={['#000', '#0a0a14', '#12002b']} style={styles.fullBg}>
      <View style={styles.webContainer}>
      <View style={styles.authBox}>
        <Ionicons name="shield-checkmark" size={60} color="#6e45e2" style={{marginBottom: 20}} />
        <Text style={styles.title}>CryptoVault</Text>
        <TextInput 
          placeholder="Vault Email" 
          placeholderTextColor="#444" 
          style={styles.input} 
          onChangeText={setEmail} 
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <TextInput 
          placeholder="Access Key" 
          placeholderTextColor="#444" 
          secureTextEntry 
          style={styles.input} 
          onChangeText={setPassword} 
        />
        <TouchableOpacity 
          style={styles.mainBtn} 
          onPress={handleAuth}
          disabled={loading}
        >
          <Text style={styles.btnText}>{loading ? 'INITIALIZING...' : (isSignUp ? 'REGISTER' : 'UNLOCK')}</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.googleBtn} 
          onPress={() => supabase.auth.signInWithOAuth({ provider: 'google', options: { queryParams: { prompt: 'select_account' } } })}
        >
          <Image source={{uri: 'https://upload.wikimedia.org/wikipedia/commons/c/c1/Google_%22G%22_logo.svg'}} style={{width: 22, height: 22}} />
          <Text style={{color: 'black', marginLeft: 15, fontFamily: 'Inter_700Bold', fontSize: 15}}>Continue with Google</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setIsSignUp(!isSignUp)} style={{marginTop: 20}}>
          <Text style={{color: '#6e45e2'}}>{isSignUp ? 'Back to Login' : 'Register New Identity'}</Text>
        </TouchableOpacity>
      </View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fullBg: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  webContainer: { width: '100%', maxWidth: 500, alignItems: 'center' },
  authBox: { width: '85%', alignItems: 'center', padding: 40, backgroundColor: 'rgba(10,10,16,0.6)', borderRadius: 30, borderWidth: 1, borderColor: '#1F1147' },
  title: { fontSize: 38, fontFamily: 'Inter_900Black', color: 'white', marginBottom: 40, letterSpacing: -1 },
  input: { width: '100%', backgroundColor: '#111520', color: 'white', padding: 22, borderRadius: 20, marginBottom: 15, borderWidth: 1, borderColor: '#1F1147', fontFamily: 'Inter_600SemiBold' },
  mainBtn: { width: '100%', backgroundColor: '#6e45e2', padding: 22, borderRadius: 20, alignItems: 'center', marginTop: 10, shadowColor: '#6e45e2', shadowOpacity: 0.4, shadowRadius: 15, shadowOffset: {width: 0, height: 5} },
  btnText: { fontFamily: 'Inter_900Black', fontSize: 16, color: 'white' },
  googleBtn: { width: '100%', padding: 18, borderRadius: 12, backgroundColor: '#FFFFFF', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 15, shadowColor: '#FFFFFF', shadowOpacity: 0.1, shadowRadius: 10 }
});
