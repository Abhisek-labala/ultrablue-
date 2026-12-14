import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { VendorEntryAPI } from '../../api';

const PAGE_SIZE = 10;

export const VendorHistoryScreen: React.FC = () => {
  const { colors } = useTheme();
  const [tab, setTab] = useState<'sales' | 'purchases'>('sales');
  const [sales, setSales] = useState<any[]>([]);
  const [purchases, setPurchases] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const loadHistory = async () => {
    try {
      const [sList, pList] = await Promise.all([
        VendorEntryAPI.getSales().catch(() => []),
        VendorEntryAPI.getPurchases().catch(() => []),
      ]);
      setSales(Array.isArray(sList) ? sList : []);
      setPurchases(Array.isArray(pList) ? pList : []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [])
  );

  const activeList = tab === 'sales' ? sales : purchases;

  const filteredData = useMemo(() => {
    if (!search.trim()) return activeList;
    const q = search.toLowerCase();
    return activeList.filter((item) => {
      const num = String(item.sale_number || item.purchase_number || '').toLowerCase();
      const cust = String(item.customer_name || '').toLowerCase();
      const phone = String(item.customer_phone || '').toLowerCase();
      const veh = String(item.vehicle_number || '').toLowerCase();
      const bill = String(item.supplier_bill_no || '').toLowerCase();
      const itemsStr = (item.items || []).map((i: any) => i.product_name || '').join(' ').toLowerCase();
      return (
        num.includes(q) ||
        cust.includes(q) ||
        phone.includes(q) ||
        veh.includes(q) ||
        bill.includes(q) ||
        itemsStr.includes(q)
      );
    });
  }, [activeList, search]);

  const totalValue = useMemo(
    () => activeList.reduce((sum, x) => sum + Number(x.grand_total || 0), 0),
    [activeList]
  );

  const totalPages = Math.max(1, Math.ceil(filteredData.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedData = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredData.slice(start, start + PAGE_SIZE);
  }, [filteredData, safePage]);

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 80}
    >
      {/* Summary Strip */}
      <View style={[styles.summaryStrip, { backgroundColor: '#0A2540' }]}>
        <View>
          <Text style={styles.summaryLabel}>
            {tab === 'sales' ? 'Total Sales Entries' : 'Total Purchase Entries'}
          </Text>
          <Text style={styles.summaryCount}>{activeList.length} records</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.summaryLabel}>Total Value</Text>
          <Text style={styles.summaryValue}>₹{totalValue.toLocaleString('en-IN')}</Text>
        </View>
      </View>

      {/* Mode Switcher */}
      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[
            styles.tabBtn,
            { backgroundColor: tab === 'sales' ? colors.accent : colors.surface, borderColor: colors.border },
          ]}
          onPress={() => {
            setTab('sales');
            setCurrentPage(1);
          }}
        >
          <Ionicons name="cart-outline" size={16} color={tab === 'sales' ? '#fff' : colors.text} />
          <Text style={[styles.tabText, { color: tab === 'sales' ? '#fff' : colors.text }]}>
            Sales ({sales.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.tabBtn,
            { backgroundColor: tab === 'purchases' ? colors.accent : colors.surface, borderColor: colors.border },
          ]}
          onPress={() => {
            setTab('purchases');
            setCurrentPage(1);
          }}
        >
          <Ionicons name="cube-outline" size={16} color={tab === 'purchases' ? '#fff' : colors.text} />
          <Text style={[styles.tabText, { color: tab === 'purchases' ? '#fff' : colors.text }]}>
            Purchases ({purchases.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View style={[styles.searchBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Ionicons name="search-outline" size={16} color={colors.textMuted} />
        <TextInput
          style={[styles.searchInput, { color: colors.text }]}
          placeholder={
            tab === 'sales'
              ? 'Search sale #, customer, phone, vehicle, item...'
              : 'Search purchase #, bill #, item...'
          }
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={(text) => {
            setSearch(text);
            setCurrentPage(1);
          }}
        />
        {search.length > 0 && (
          <TouchableOpacity
            onPress={() => {
              setSearch('');
              setCurrentPage(1);
            }}
          >
            <Ionicons name="close-circle" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <ActivityIndicator color={colors.accent} style={{ marginTop: 32 }} />
      ) : (
        <FlatList
          data={paginatedData}
          keyExtractor={(item) => String(item.id)}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadHistory();
              }}
            />
          }
          contentContainerStyle={{ padding: 14, paddingTop: 6, gap: 10, paddingBottom: 32 }}
          ListEmptyComponent={
            <View style={{ alignItems: 'center', marginTop: 40, gap: 8 }}>
              <Ionicons name="receipt-outline" size={36} color={colors.textMuted} />
              <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                No {tab} entries recorded yet.
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.rowBetween}>
                <Text style={[styles.title, { color: colors.accent }]}>
                  {tab === 'sales' ? item.sale_number : item.purchase_number}
                </Text>
                <Text style={[styles.amount, { color: colors.text }]}>
                  ₹{Number(item.grand_total || 0).toLocaleString('en-IN')}
                </Text>
              </View>

              {tab === 'sales' ? (
                <View style={styles.metaBlock}>
                  <Text style={[styles.metaBold, { color: colors.text }]}>
                    {item.customer_name}
                  </Text>
                  <Text style={[styles.meta, { color: colors.textSecondary }]}>
                    {item.customer_phone} • {item.vehicle_number}
                  </Text>
                </View>
              ) : (
                <Text style={[styles.meta, { color: colors.textSecondary }]}>
                  Supplier Bill: {item.supplier_bill_no || 'N/A'}
                </Text>
              )}

              <View style={[styles.itemsBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
                {(item.items || []).map((i: any, idx: number) => {
                  const name = String(i.product_name || 'Item').trim();
                  const pack = String(i.pack_size || '').trim();
                  const showPack = pack && pack.toLowerCase() !== name.toLowerCase();
                  return (
                    <Text key={idx} style={[styles.itemsText, { color: colors.text }]}>
                      • {name}
                      {showPack ? ` (${pack})` : ''} × {i.quantity}
                    </Text>
                  );
                })}
              </View>

              <View style={styles.rowBetween}>
                <View style={styles.payBadge}>
                  <Text style={styles.payBadgeText}>{item.payment_method || 'UPI'}</Text>
                </View>
                <Text style={[styles.dateText, { color: colors.textMuted }]}>
                  {item.created_at ? new Date(item.created_at).toLocaleString('en-IN') : ''}
                </Text>
              </View>
            </View>
          )}
          ListFooterComponent={
            filteredData.length > PAGE_SIZE ? (
              <View style={[styles.paginationBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <TouchableOpacity
                  style={[styles.pageBtn, safePage <= 1 && styles.pageBtnDisabled]}
                  disabled={safePage <= 1}
                  onPress={() => setCurrentPage((p) => Math.max(1, p - 1))}
                >
                  <Ionicons name="chevron-back" size={16} color={safePage <= 1 ? colors.textMuted : '#fff'} />
                  <Text style={[styles.pageBtnText, safePage <= 1 && { color: colors.textMuted }]}>Prev</Text>
                </TouchableOpacity>
                <Text style={[styles.pageInfo, { color: colors.text }]}>
                  Page {safePage} of {totalPages} ({filteredData.length})
                </Text>
                <TouchableOpacity
                  style={[styles.pageBtn, safePage >= totalPages && styles.pageBtnDisabled]}
                  disabled={safePage >= totalPages}
                  onPress={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                >
                  <Text style={[styles.pageBtnText, safePage >= totalPages && { color: colors.textMuted }]}>Next</Text>
                  <Ionicons name="chevron-forward" size={16} color={safePage >= totalPages ? colors.textMuted : '#fff'} />
                </TouchableOpacity>
              </View>
            ) : undefined
          }
        />
      )}
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  summaryStrip: {
    margin: 14,
    marginBottom: 8,
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: { color: '#94A3B8', fontSize: 11, fontWeight: '600' },
  summaryCount: { color: '#FFFFFF', fontSize: 16, fontWeight: '800', marginTop: 2 },
  summaryValue: { color: '#38BDF8', fontSize: 17, fontWeight: '800', marginTop: 2 },
  tabRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 14, paddingBottom: 8 },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabText: { fontWeight: '700', fontSize: 13 },
  searchBox: {
    marginHorizontal: 14,
    marginBottom: 6,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: { flex: 1, paddingVertical: 9, fontSize: 13 },
  card: { borderWidth: 1, borderRadius: 12, padding: 14, gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 14, fontWeight: '800' },
  amount: { fontSize: 16, fontWeight: '800' },
  metaBlock: { gap: 2 },
  metaBold: { fontSize: 13, fontWeight: '700' },
  meta: { fontSize: 12 },
  itemsBox: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 8,
    gap: 3,
  },
  itemsText: { fontSize: 12, lineHeight: 17 },
  payBadge: {
    backgroundColor: 'rgba(2, 132, 199, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  payBadgeText: { color: '#0284C7', fontSize: 11, fontWeight: '700' },
  dateText: { fontSize: 11 },
  paginationBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    marginTop: 4,
  },
  pageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#0284C7',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  pageBtnDisabled: {
    backgroundColor: 'rgba(148,163,184,0.2)',
  },
  pageBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  pageInfo: { fontSize: 12, fontWeight: '700' },
});
