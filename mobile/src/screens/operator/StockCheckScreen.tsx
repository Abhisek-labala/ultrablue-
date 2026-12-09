import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { Colors } from '../../theme/colors';
import { OperatorAPI, InventoryItem } from '../../api';
import { Ionicons } from '@expo/vector-icons';

export const StockCheckScreen = () => {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchStock = useCallback(async () => {
    try {
      const data = await OperatorAPI.getInventory();
      setInventory(Array.isArray(data) ? data : []);
    } catch (err) {
      console.warn('Stock fetch error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchStock();
  }, [fetchStock]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.accent} />
        <Text style={styles.loadingText}>Fetching Depot Inventory Levels...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={inventory}
        keyExtractor={(item, idx) => String(item.id || idx)}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchStock();
            }}
            tintColor={Colors.accent}
          />
        }
        ListHeaderComponent={
          <View style={styles.headerCard}>
            <Ionicons name="cube-outline" size={22} color={Colors.accent} />
            <View style={{ flex: 1 }}>
              <Text style={styles.headerTitle}>Depot Stock Levels</Text>
              <Text style={styles.headerSub}>
                Live available stock per product pack & depot batch.
              </Text>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="file-tray-outline" size={44} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>No Stock Records Found</Text>
            <Text style={styles.emptySub}>
              Pull down to refresh or check depot allocations.
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const available =
            parseFloat(
              String(
                item.available_stock ??
                  item.stock_units ??
                  item.stock_litres ??
                  0
              )
            ) || 0;
          const reserved = parseFloat(String(item.reserved_stock ?? 0)) || 0;
          const minThreshold = parseFloat(String(item.min_threshold ?? 20)) || 20;

          const isOut = available <= 0;
          const isLow = !isOut && available <= minThreshold;

          const statusLabel = isOut
            ? 'Out of Stock'
            : isLow
            ? 'Low Stock'
            : 'In Stock';

          const badgeStyle = isOut
            ? styles.badgeOut
            : isLow
            ? styles.badgeLow
            : styles.badgeNormal;
          const badgeTextStyle = isOut
            ? styles.badgeTextOut
            : isLow
            ? styles.badgeTextLow
            : styles.badgeTextNormal;

          return (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.productName}>
                    {item.product_name || 'UltraBlue+ DEF'}
                    {item.pack_size ? ` (${item.pack_size})` : ''}
                  </Text>
                  <Text style={styles.skuText}>
                    {item.sku || 'SKU'}
                    {item.location_name ? `  •  ${item.location_name}` : ''}
                  </Text>
                </View>

                <View style={[styles.badge, badgeStyle]}>
                  <Text style={[styles.badgeText, badgeTextStyle]}>
                    {statusLabel}
                  </Text>
                </View>
              </View>

              <View style={styles.metricsRow}>
                <View style={styles.metric}>
                  <Text style={styles.metricLabel}>Available Stock</Text>
                  <Text
                    style={[
                      styles.metricValue,
                      isOut && { color: Colors.danger },
                    ]}
                  >
                    {available.toLocaleString('en-IN')}
                  </Text>
                </View>

                <View style={styles.divider} />

                <View style={styles.metric}>
                  <Text style={styles.metricLabel}>Reserved</Text>
                  <Text style={styles.metricValue}>
                    {reserved.toLocaleString('en-IN')}
                  </Text>
                </View>

                <View style={styles.divider} />

                <View style={styles.metric}>
                  <Text style={styles.metricLabel}>Batch</Text>
                  <Text style={styles.batchValue} numberOfLines={1}>
                    {item.batch_number || '—'}
                  </Text>
                </View>
              </View>
            </View>
          );
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  listContent: {
    padding: 16,
    gap: 12,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  loadingText: {
    marginTop: 10,
    color: Colors.textSecondary,
    fontSize: 14,
  },
  headerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
  },
  headerSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 48,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  emptySub: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  productName: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
  },
  skuText: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeNormal: {
    backgroundColor: Colors.successLight,
  },
  badgeLow: {
    backgroundColor: Colors.warningLight,
  },
  badgeOut: {
    backgroundColor: Colors.dangerLight,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  badgeTextNormal: {
    color: Colors.success,
  },
  badgeTextLow: {
    color: Colors.warning,
  },
  badgeTextOut: {
    color: Colors.danger,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  metric: {
    flex: 1,
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  metricValue: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.primary,
    marginTop: 2,
  },
  batchValue: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 4,
  },
  divider: {
    width: 1,
    height: 28,
    backgroundColor: Colors.border,
  },
});
