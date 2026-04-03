import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type PortfolioItem = {
  id: string;
  name: string;
  symbol: string;
  amount: number;
  averagePrice: number;
  color?: string;
};

type PortfolioContextType = {
  balance: number;
  portfolio: PortfolioItem[];
  buyCoin: (coin: {id: string, name: string, symbol: string}, usdAmount: number, currentPrice: number) => boolean;
  sellCoin: (coinId: string, cryptoAmount: number, currentPrice: number) => boolean;
  addBalance: (usdAmount: number) => void;
};

const PortfolioContext = createContext<PortfolioContextType | null>(null);

export const usePortfolio = () => {
  const context = useContext(PortfolioContext);
  if (!context) throw new Error('usePortfolio must be used within PortfolioProvider');
  return context;
};

export const PortfolioProvider = ({ children }: { children: React.ReactNode }) => {
  const [balance, setBalance] = useState<number>(100000);
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (loaded) {
      saveData(balance, portfolio);
    }
  }, [balance, portfolio, loaded]);

  const loadData = async () => {
    try {
      const storedBalance = await AsyncStorage.getItem('@vault_balance');
      const storedPortfolio = await AsyncStorage.getItem('@vault_portfolio');
      if (storedBalance) setBalance(parseFloat(storedBalance));
      if (storedPortfolio) setPortfolio(JSON.parse(storedPortfolio));
    } catch (e) {
      console.error(e);
    } finally {
      setLoaded(true);
    }
  };

  const saveData = async (b: number, p: PortfolioItem[]) => {
    try {
      await AsyncStorage.setItem('@vault_balance', b.toString());
      await AsyncStorage.setItem('@vault_portfolio', JSON.stringify(p));
    } catch (e) {}
  };

  const buyCoin = (coin: {id: string, name: string, symbol: string}, usdAmount: number, currentPrice: number) => {
    if (usdAmount <= 0 || usdAmount > balance) return false;
    
    const cryptoAmount = usdAmount / currentPrice;
    
    setBalance(prev => prev - usdAmount);
    setPortfolio(prev => {
      const existing = prev.find(p => p.id === coin.id);
      if (existing) {
        const totalAmount = existing.amount + cryptoAmount;
        const totalCost = (existing.amount * existing.averagePrice) + usdAmount;
        return prev.map(p => p.id === coin.id ? {
          ...p,
          amount: totalAmount,
          averagePrice: totalCost / totalAmount
        } : p);
      }
      return [...prev, {
        id: coin.id,
        name: coin.name,
        symbol: coin.symbol,
        amount: cryptoAmount,
        averagePrice: currentPrice,
        color: `hsl(${Math.random() * 360}, 60%, 50%)`
      }];
    });
    return true;
  };

  const sellCoin = (coinId: string, cryptoAmount: number, currentPrice: number) => {
    if (cryptoAmount <= 0) return false;

    let success = false;
    setPortfolio(prev => {
      const existing = prev.find(p => p.id === coinId);
      if (!existing || existing.amount < cryptoAmount) return prev; // Cannot sell
      
      success = true;
      const remaining = existing.amount - cryptoAmount;
      if (remaining <= 0.0000001) { // Floating point leeway
        return prev.filter(p => p.id !== coinId);
      }
      return prev.map(p => p.id === coinId ? {
        ...p,
        amount: remaining
      } : p);
    });

    if (success) {
      setBalance(prev => prev + (cryptoAmount * currentPrice));
    }
    return success;
  };

  const addBalance = (usdAmount: number) => {
    if (usdAmount > 0) {
      setBalance(prev => prev + usdAmount);
    }
  };

  return (
    <PortfolioContext.Provider value={{ balance, portfolio, buyCoin, sellCoin, addBalance }}>
      {children}
    </PortfolioContext.Provider>
  );
};
