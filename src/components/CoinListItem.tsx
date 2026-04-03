import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';

type Props = {
  name: string;
  symbol: string;
  price: number;
  change24h: number;
  onPressAction?: () => void;
  actionLabel?: string;
  highlighted?: boolean;
};

export const CoinListItem: React.FC<Props> = ({
  name,
  symbol,
  price,
  change24h,
  onPressAction,
  actionLabel,
  highlighted,
}) => {
  const isUp = change24h >= 0;

  return (
    <View style={[styles.container, highlighted && styles.highlighted]}>
      <View style={styles.left}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.symbol}>{symbol.toUpperCase()}</Text>
      </View>
      <View style={styles.center}>
        <Text style={styles.price}>${price.toFixed(2)}</Text>
        <Text style={[styles.change, isUp ? styles.changeUp : styles.changeDown]}>
          {isUp ? '+' : ''}
          {change24h.toFixed(2)}%
        </Text>
      </View>
      {onPressAction && actionLabel ? (
        <TouchableOpacity style={styles.actionButton} onPress={onPressAction}>
          <Text style={styles.actionLabel}>{actionLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  highlighted: {
    backgroundColor: '#eff6ff',
  },
  left: {
    flex: 2,
  },
  center: {
    flex: 2,
    alignItems: 'flex-end',
    marginRight: 8,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  symbol: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
  price: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111827',
  },
  change: {
    fontSize: 12,
    marginTop: 2,
  },
  changeUp: {
    color: '#16a34a',
  },
  changeDown: {
    color: '#dc2626',
  },
  actionButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9999,
    backgroundColor: '#2563eb',
  },
  actionLabel: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
});

