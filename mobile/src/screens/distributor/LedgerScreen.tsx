import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { Colors } from '../../theme/colors';
import { useTheme } from '../../context/ThemeContext';
import { DistributorAPI } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';

const PAGE_SIZE = 5;

interface LedgerTransaction {
  id: string | number;
  type: string;
  amount: number | string;
  balance_after?: number | string;
  reference_no?: string;
  invoice_number?: string;
  payment_method?: string;
  notes?: string;
  created_at?: string;
}

export const DistributorLedgerScreen = () => {
  const { user } = useAuth();
  const { colors } = useTheme();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [distributorInfo, setDistributorInfo] = useState<any>(null);
  const [transactions, setTransactions] = useState<LedgerTransaction[]>([]);
  const [page, setPage] = useState(1);

  const loadLedger = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const lookupId = user?.id || user?.phone || user?.email;
      if (lookupId) {
        const res = await DistributorAPI.getCreditLedger(lookupId);
        const dist = res?.distributor || res?.data?.distributor || res?.data || res;
        const txs = res?.transactions || res?.data?.transactions || [];
        setDistributorInfo(dist);
        setTransactions(Array.isArray(txs) ? txs : []);
        setPage(1);
      }
    } catch (err) {
      console.warn('Ledger load error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadLedger();
  }, []);

  const creditLimit = parseFloat(String(distributorInfo?.credit_limit ?? 0)) || 0;
  const currentOutstanding =
    parseFloat(String(distributorInfo?.outstanding_credit ?? distributorInfo?.current_outstanding ?? 0)) || 0;
  const availableCredit =
    distributorInfo?.available_credit !== undefined
      ? parseFloat(String(distributorInfo.available_credit)) || 0
      : Math.max(0, creditLimit - currentOutstanding);
  const utilizationPercent =
    creditLimit > 0 ? Math.min(100, Math.round((currentOutstanding / creditLimit) * 100)) : 0;

  const totalPages = Math.max(1, Math.ceil(transactions.length / PAGE_SIZE));
  const paginatedTransactions = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return transactions.slice(start, start + PAGE_SIZE);
  }, [transactions, page]);

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.accent} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Loading Credit Ledger...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={paginatedTransactions}
        keyExtractor={(item, idx) => String(item.id || idx)}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadLedger(true)}
            tintColor={Colors.accent}
          />
        }
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            {/* Credit Summary Card */}
            <View style={[styles.summaryCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.summaryTop}>
                <Text style={[styles.summaryTitle, { color: colors.primary }]}>Credit Facility</Text>
                <Text style={styles.usageBadge}>{utilizationPercent}% Used</Text>
              </View>

              <View style={[styles.progressBarBg, { backgroundColor: colors.background }]}>
                <View
                  style={[
                    styles.progressBarFill,
                    {
                      width: `${utilizationPercent}%`,
                      backgroundColor: utilizationPercent > 80 ? colors.danger : colors.accent,
                    },
                  ]}
                />
              </View>

              <View style={[styles.statsGrid, { borderTopColor: colors.border }]}>
                <View style={styles.statBox}>
                  <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Limit</Text>
                  <Text style={[styles.statVal, { color: colors.primary }]}>
                    ₹{creditLimit.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                  </Text>
                </View>
                <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
                <View style={styles.statBox}>
                  <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Outstanding</Text>
                  <Text style={[styles.statVal, { color: currentOutstanding > 0 ? colors.danger : colors.success }]}>
                    ₹{currentOutstanding.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                  </Text>
                </View>
                <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
                <View style={styles.statBox}>
                  <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Available</Text>
                  <Text style={[styles.statVal, { color: colors.success }]}>
                    ₹{availableCredit.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                  </Text>
                </View>
              </View>
            </View>

            <Text style={[styles.sectionTitle, { color: colors.primary }]}>
              Transactions ({transactions.length})
            </Text>
          </View>
        }
        ListEmptyComponent={
          <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="receipt-outline" size={34} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>No Credit Transactions Yet</Text>
            <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
              Invoices billed on credit and settlements will appear here.
            </Text>
          </View>
        }
        ListFooterComponent={
          transactions.length > PAGE_SIZE ? (
            <View style={[styles.paginationBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <TouchableOpacity
                style={[styles.pageBtn, { backgroundColor: colors.background }, page === 1 && styles.pageBtnDisabled]}
                disabled={page === 1}
                onPress={() => setPage((p) => Math.max(1, p - 1))}
              >
                <Ionicons
                  name="chevron-back"
                  size={16}
                  color={page === 1 ? colors.textMuted : colors.primary}
                />
                <Text style={[styles.pageBtnText, { color: colors.primary }, page === 1 && { color: colors.textMuted }]}>
                  Prev
                </Text>
              </TouchableOpacity>

              <Text style={[styles.pageInfo, { color: colors.textSecondary }]}>
                Page {page} of {totalPages}
              </Text>

              <TouchableOpacity
                style={[styles.pageBtn, { backgroundColor: colors.background }, page === totalPages && styles.pageBtnDisabled]}
                disabled={page === totalPages}
                onPress={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                <Text
                  style={[styles.pageBtnText, { color: colors.primary }, page === totalPages && { color: colors.textMuted }]}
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
        renderItem={({ item }) => {
          const isDebit = item.type === 'DEBIT_INVOICE';
          const amt = parseFloat(String(item.amount ?? 0)) || 0;
          const balAfter = parseFloat(String(item.balance_after ?? 0)) || 0;
          const dateStr = item.created_at
            ? new Date(item.created_at).toLocaleString('en-IN', {
                timeZone: 'Asia/Kolkata',
                day: '2-digit',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })
            : '-';
          const refText = item.reference_no || item.invoice_number || '-';

          return (
            <View style={[styles.txCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              {/* Top: Type Badge + Amount */}
              <View style={styles.txTop}>
                <View style={[styles.typeBadge, isDebit ? styles.debitBg : styles.creditBg]}>
                  <Text style={[styles.typeText, isDebit ? styles.debitText : styles.creditText]}>
                    {isDebit ? 'DEBIT (Credit Purchase)' : 'CREDIT (Settlement)'}
                  </Text>
                </View>

                <Text style={[styles.txAmount, isDebit ? styles.debitText : styles.creditText]}>
                  {isDebit ? '+ ' : '- '}₹
                  {amt.toLocaleString('en-IN', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </Text>
              </View>

              {/* Date & Reference */}
              <View style={styles.txMetaRow}>
                <Text style={[styles.txDate, { color: colors.textMuted }]}>{dateStr}</Text>
                <Text style={[styles.txRef, { color: colors.primary }]}>Ref: {refText}</Text>
              </View>

              {/* Balance After & Payment Mode */}
              <View style={[styles.txBottom, { borderTopColor: colors.border }]}>
                <View>
                  <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>Payment Mode</Text>
                  <Text style={[styles.metaValue, { color: colors.text }]}>{item.payment_method || '-'}</Text>
                </View>

                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>Balance After</Text>
                  <Text style={[styles.metaValue, { color: colors.text }]}>
                    ₹
                    {balAfter.toLocaleString('en-IN', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </Text>
                </View>
              </View>

              {!!item.notes && (
                <Text style={[styles.txNotes, { color: colors.textSecondary }]} numberOfLines={2}>
                  {item.notes}
                </Text>
              )}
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
  headerBlock: {
    gap: 14,
  },
  summaryCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  summaryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.primary,
  },
  usageBadge: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.accent,
  },
  progressBarBg: {
    height: 8,
    backgroundColor: '#E2E8F0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    height: 26,
    backgroundColor: Colors.border,
  },
  statLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  statVal: {
    fontSize: 15,
    fontWeight: '900',
    color: Colors.primary,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.primary,
  },
  emptyCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 6,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  emptySubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  txCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 8,
  },
  txTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  debitBg: {
    backgroundColor: '#FEE2E2',
  },
  creditBg: {
    backgroundColor: '#DCFCE7',
  },
  typeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  debitText: {
    color: '#DC2626',
  },
  creditText: {
    color: '#15803D',
  },
  txAmount: {
    fontSize: 15,
    fontWeight: '900',
  },
  txMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  txDate: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  txRef: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },
  txBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  metaLabel: {
    fontSize: 10.5,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  metaValue: {
    fontSize: 12.5,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 1,
  },
  txNotes: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontStyle: 'italic',
  },
  paginationBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: 4,
  },
  pageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: Colors.background,
  },
  pageBtnDisabled: {
    opacity: 0.5,
  },
  pageBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  pageInfo: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
});
