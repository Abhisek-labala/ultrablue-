import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Colors } from '../../theme/colors';
import { useTheme } from '../../context/ThemeContext';
import { OperatorAPI, InventoryItem } from '../../api';
import { getApiBaseUrl, DEFAULT_API_URL } from '../../config/constants';
import { getProductImageSource } from '../../utils/productImage';
import { Ionicons } from '@expo/vector-icons';

const PAGE_SIZE = 10;

export const StockCheckScreen = () => {
  const { colors } = useTheme();
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [serverOrigin, setServerOrigin] = useState<string>(
    DEFAULT_API_URL.replace(/\/api\/?$/, '')
  );
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);

  const fetchStock = useCallback(async () => {
    try {
      const [baseUrl, data] = await Promise.all([
        getApiBaseUrl(),
        OperatorAPI.getInventory(),
      ]);
      setServerOrigin(baseUrl.replace(/\/api\/?$/, ''));
      setFailedImages({});
      setInventory(Array.isArray(data) ? data : []);
      setPage(1);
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

  const totalPages = Math.max(1, Math.ceil(inventory.length / PAGE_SIZE));
  const paginatedInventory = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return inventory.slice(start, start + PAGE_SIZE);
  }, [inventory, page]);

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.accent} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
          Loading Stock...
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={paginatedInventory}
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
            tintColor={colors.accent}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="file-tray-outline" size={42} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              No Stock Records Found
            </Text>
            <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
              Pull down to refresh.
            </Text>
          </View>
        }
        ListFooterComponent={
          inventory.length > PAGE_SIZE ? (
            <View
              style={[
                styles.paginationBar,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.pageBtn,
                  { backgroundColor: colors.background },
                  page === 1 && styles.pageBtnDisabled,
                ]}
                disabled={page === 1}
                onPress={() => setPage((p) => Math.max(1, p - 1))}
              >
                <Ionicons
                  name="chevron-back"
                  size={16}
                  color={page === 1 ? colors.textMuted : colors.primary}
                />
                <Text
                  style={[
                    styles.pageBtnText,
                    { color: colors.primary },
                    page === 1 && { color: colors.textMuted },
                  ]}
                >
                  Prev
                </Text>
              </TouchableOpacity>

              <Text style={[styles.pageInfo, { color: colors.textSecondary }]}>
                Page {page} of {totalPages}
              </Text>

              <TouchableOpacity
                style={[
                  styles.pageBtn,
                  { backgroundColor: colors.background },
                  page === totalPages && styles.pageBtnDisabled,
                ]}
                disabled={page === totalPages}
                onPress={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                <Text
                  style={[
                    styles.pageBtnText,
                    { color: colors.primary },
                    page === totalPages && { color: colors.textMuted },
                  ]}
                >
                  Next
                </Text>
                <Ionicons
                  name="chevron-forward"
                  size={16}
                  color={page === totalPages ? colors.textMuted : colors.primary}
                />
              </TouchableOpacity>
            </View>
          ) : undefined
        }
        renderItem={({ item, index }) => {
          const available =
            parseFloat(
              String(
                item.available_stock ??
                  item.stock_units ??
                  item.stock_litres ??
                  0
              )
            ) || 0;
          const minThreshold = parseFloat(String(item.min_threshold ?? 20)) || 20;

          const isOut = available <= 0;
          const isLow = !isOut && available <= minThreshold;

          const statusLabel = isOut ? 'Out' : isLow ? 'Low' : 'In Stock';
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

          const imgKey = String(item.id || index);
          const imageSource = getProductImageSource(item.image_url, serverOrigin);
          const showPlaceholder = !imageSource || failedImages[imgKey];
          const expFormatted = item.expiry_date
            ? new Date(`${item.expiry_date}T00:00:00+05:30`).toLocaleDateString('en-IN', {
                timeZone: 'Asia/Kolkata',
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })
            : null;

          return (
            <View
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              {/* Top Row: Image + Name/Pack + Status */}
              <View style={styles.cardTop}>
                <View style={styles.thumbBox}>
                  {showPlaceholder ? (
                    <Ionicons name="cube-outline" size={26} color={colors.textMuted} />
                  ) : (
                    <Image
                      source={imageSource}
                      style={styles.thumb}
                      resizeMode="contain"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [imgKey]: true }))
                      }
                    />
                  )}
                </View>

                <View style={styles.infoCol}>
                  <Text
                    style={[styles.productName, { color: colors.text }]}
                    numberOfLines={2}
                  >
                    {item.product_name || 'UltraBlue+ DEF'}
                  </Text>
                  <Text
                    style={[styles.packText, { color: colors.textSecondary }]}
                    numberOfLines={1}
                  >
                    {item.pack_size || item.sku}
                    {item.location_name ? ` • ${item.location_name}` : ''}
                  </Text>
                </View>

                <View style={[styles.badge, badgeStyle]}>
                  <Text style={[styles.badgeText, badgeTextStyle]}>
                    {statusLabel}
                  </Text>
                </View>
              </View>

              {/* 3-Section Strip: Stock | Batch No | Expiry Date */}
              <View style={[styles.threeColRow, { backgroundColor: colors.background }]}>
                <View style={styles.metricCell}>
                  <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Stock</Text>
                  <Text
                    style={[
                      styles.stockValue,
                      { color: isOut ? colors.danger : colors.primary },
                    ]}
                    numberOfLines={1}
                  >
                    {available.toLocaleString('en-IN')}
                  </Text>
                </View>

                <View style={[styles.colDivider, { backgroundColor: colors.border }]} />

                <View style={[styles.metricCell, { flex: 1.35 }]}>
                  <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Batch No</Text>
                  <Text style={[styles.metricValue, { color: colors.text, textAlign: 'center' }]}>
                    {item.batch_number || '—'}
                  </Text>
                </View>

                <View style={[styles.colDivider, { backgroundColor: colors.border }]} />

                <View style={styles.metricCell}>
                  <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Expiry Date</Text>
                  <Text style={[styles.metricValue, { color: colors.text }]} numberOfLines={1}>
                    {expFormatted || '—'}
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
  },
  listContent: {
    padding: 16,
    gap: 12,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 14,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 56,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  emptySub: {
    fontSize: 13,
    textAlign: 'center',
  },
  card: {
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    gap: 10,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  thumbBox: {
    width: 54,
    height: 54,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
  },
  thumb: {
    width: '100%',
    height: '100%',
  },
  infoCol: {
    flex: 1,
    gap: 2,
  },
  productName: {
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 19,
  },
  packText: {
    fontSize: 12,
    fontWeight: '600',
  },
  threeColRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    paddingVertical: 9,
    paddingHorizontal: 6,
  },
  metricCell: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 4,
    gap: 2,
  },
  colDivider: {
    width: 1,
    height: 26,
  },
  metricLabel: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  stockValue: {
    fontSize: 15,
    fontWeight: '900',
  },
  metricValue: {
    fontSize: 12,
    fontWeight: '700',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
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
    fontSize: 10,
    fontWeight: '800',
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
  paginationBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    marginTop: 4,
  },
  pageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  pageBtnDisabled: {
    opacity: 0.5,
  },
  pageBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  pageInfo: {
    fontSize: 12,
    fontWeight: '700',
  },
});
