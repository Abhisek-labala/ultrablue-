import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Modal,
  Alert,
} from 'react-native';
import { Colors } from '../../theme/colors';
import { useTheme } from '../../context/ThemeContext';
import { OperatorAPI, Invoice } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

type ShiftFilter = 'today' | 'weekly' | 'monthly' | 'custom';

const FILTER_OPTIONS: Array<{ id: ShiftFilter; label: string }> = [
  { id: 'today', label: 'Today' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'custom', label: 'Custom' },
];

const REC_PAGE_SIZE = 5;

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const WEEK_DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const toIstDateKey = (d: Date): string => {
  if (isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
};

const toIsoDate = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const formatDisplayDate = (iso: string): string => {
  const d = new Date(`${iso}T00:00:00+05:30`);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const ShiftSummaryScreen = () => {
  const { user } = useAuth();
  const { colors } = useTheme();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [reconciliations, setReconciliations] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [savingReconcile, setSavingReconcile] = useState(false);
  const [recPage, setRecPage] = useState(1);

  const todayIso = toIstDateKey(new Date());
  const [shiftFilter, setShiftFilter] = useState<ShiftFilter>('today');
  const [customFrom, setCustomFrom] = useState(todayIso);
  const [customTo, setCustomTo] = useState(todayIso);

  // Visual Calendar Date Picker Modal State
  const [pickerTarget, setPickerTarget] = useState<'from' | 'to' | null>(null);
  const [pickerCursor, setPickerCursor] = useState<Date>(new Date());

  const loadShiftData = async () => {
    try {
      const [invs, recs] = await Promise.all([
        OperatorAPI.getInvoices().catch(() => []),
        OperatorAPI.getReconciliations().catch(() => []),
      ]);
      setInvoices(Array.isArray(invs) ? invs : []);
      setReconciliations(Array.isArray(recs) ? recs : []);
      setRecPage(1);
    } catch (err) {
      console.warn('Shift fetch error:', err);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadShiftData();
  }, []);

  const getAmt = (inv: Invoice): number =>
    parseFloat(String(inv.grand_total ?? inv.total_amount ?? 0)) || 0;

  const filteredInvoices = useMemo(() => {
    const now = new Date();
    const todayKey = toIstDateKey(now);
    const weekAgoKey = toIstDateKey(new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000));
    const monthPrefix = todayKey.slice(0, 7);

    return invoices.filter((inv) => {
      if (!inv.created_at) return false;
      const d = new Date(inv.created_at);
      const invKey = toIstDateKey(d);
      if (!invKey) return false;

      if (shiftFilter === 'today') {
        return invKey === todayKey;
      }
      if (shiftFilter === 'weekly') {
        return invKey >= weekAgoKey && invKey <= todayKey;
      }
      if (shiftFilter === 'monthly') {
        return invKey.startsWith(monthPrefix) && invKey <= todayKey;
      }
      if (shiftFilter === 'custom') {
        return invKey >= customFrom && invKey <= customTo;
      }
      return true;
    });
  }, [invoices, shiftFilter, customFrom, customTo]);

  // Filtered View Totals
  const totalBills = filteredInvoices.length;
  const totalRevenue = filteredInvoices.reduce((sum, inv) => sum + getAmt(inv), 0);
  const upiTotal = filteredInvoices
    .filter((inv) => (inv.payment_method || '').toLowerCase().includes('upi'))
    .reduce((sum, inv) => sum + getAmt(inv), 0);
  const cashTotal = filteredInvoices
    .filter((inv) => (inv.payment_method || '').toLowerCase().includes('cash'))
    .reduce((sum, inv) => sum + getAmt(inv), 0);
  const bankTotal = filteredInvoices
    .filter((inv) => (inv.payment_method || '').toLowerCase().includes('bank'))
    .reduce((sum, inv) => sum + getAmt(inv), 0);
  const creditTotal = filteredInvoices
    .filter((inv) => (inv.payment_method || '').toLowerCase().includes('credit'))
    .reduce((sum, inv) => sum + getAmt(inv), 0);

  // Current Date (Today Only in IST) Totals for End Shift & Reconcile
  const todayInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      if (!inv.created_at) return false;
      return toIstDateKey(new Date(inv.created_at)) === todayIso;
    });
  }, [invoices, todayIso]);

  const recTotalPages = Math.max(1, Math.ceil(reconciliations.length / REC_PAGE_SIZE));
  const paginatedReconciliations = useMemo(() => {
    const start = (recPage - 1) * REC_PAGE_SIZE;
    return reconciliations.slice(start, start + REC_PAGE_SIZE);
  }, [reconciliations, recPage]);

  const filterLabelMap: Record<ShiftFilter, string> = {
    today: 'Today',
    weekly: 'Last 7 Days',
    monthly: 'This Month',
    custom: `${formatDisplayDate(customFrom)} – ${formatDisplayDate(customTo)}`,
  };

  const openDatePicker = (target: 'from' | 'to') => {
    const baseIso = target === 'from' ? customFrom : customTo;
    const parsed = new Date(`${baseIso}T00:00:00`);
    setPickerCursor(isNaN(parsed.getTime()) ? new Date() : parsed);
    setPickerTarget(target);
  };

  const handleSelectDay = (day: number) => {
    const selected = new Date(pickerCursor.getFullYear(), pickerCursor.getMonth(), day);
    const iso = toIsoDate(selected);
    if (pickerTarget === 'from') {
      setCustomFrom(iso);
      if (iso > customTo) setCustomTo(iso);
    } else if (pickerTarget === 'to') {
      setCustomTo(iso);
      if (iso < customFrom) setCustomFrom(iso);
    }
    setPickerTarget(null);
  };

  const calendarCells = useMemo(() => {
    const year = pickerCursor.getFullYear();
    const month = pickerCursor.getMonth();
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<number | null> = [];
    for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return cells;
  }, [pickerCursor]);

  const handleCloseShift = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    const tRev = todayInvoices.reduce((s, i) => s + getAmt(i), 0);
    const tCash = todayInvoices
      .filter((i) => (i.payment_method || '').toLowerCase().includes('cash'))
      .reduce((s, i) => s + getAmt(i), 0);
    const tUpi = todayInvoices
      .filter((i) => (i.payment_method || '').toLowerCase().includes('upi'))
      .reduce((s, i) => s + getAmt(i), 0);
    const tBank = todayInvoices
      .filter((i) => (i.payment_method || '').toLowerCase().includes('bank'))
      .reduce((s, i) => s + getAmt(i), 0);
    const tCredit = todayInvoices
      .filter((i) => (i.payment_method || '').toLowerCase().includes('credit'))
      .reduce((s, i) => s + getAmt(i), 0);

    Alert.alert(
      'End Shift & Daily Reconciliation',
      `Current Date: ${formatDisplayDate(todayIso)}\nBills: ${todayInvoices.length}\nTotal Revenue: ₹${tRev.toFixed(2)}\n\n• Cash: ₹${tCash.toFixed(2)}\n• UPI / QR: ₹${tUpi.toFixed(2)}\n• Bank Transfer: ₹${tBank.toFixed(2)}\n• Credit: ₹${tCredit.toFixed(2)}\n\nConfirm today's shift handover?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm & Settle',
          onPress: async () => {
            try {
              setSavingReconcile(true);
              const res = await OperatorAPI.createReconciliation({
                reconcile_date: todayIso,
                location_name: user?.organization || 'Central Plant Depot',
                operator_name: user?.name || 'Sales Operator',
                bills_count: todayInvoices.length,
                total_revenue: tRev,
                cash_amount: tCash,
                upi_amount: tUpi,
                bank_amount: tBank,
                credit_amount: tCredit,
              });
              if (res?.data) {
                const saved = res.data;
                setReconciliations((prev) =>
                  prev.some((r) => r.id === saved.id)
                    ? prev.map((r) => (r.id === saved.id ? saved : r))
                    : [saved, ...prev]
                );
              }
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              Alert.alert('Shift Reconciled', `Saved (${res?.data?.reconcile_code || 'OK'}).`);
            } catch (err: any) {
              Alert.alert('Save Failed', err.response?.data?.message || 'Unable to save shift reconciliation.');
            } finally {
              setSavingReconcile(false);
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadShiftData();
          }}
          tintColor={Colors.accent}
        />
      }
    >
      {/* Duty Banner */}
      <View style={[styles.dutyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.dutyTitle, { color: colors.primary }]}>Active Shift Terminal</Text>
          <Text style={[styles.dutySub, { color: colors.textSecondary }]} numberOfLines={1}>
            {user?.name} • {user?.organization || 'Station 01'}
          </Text>
        </View>
        <View style={styles.liveBadge}>
          <Text style={styles.liveText}>ACTIVE</Text>
        </View>
      </View>

      {/* Period Filter Pills */}
      <View style={[styles.filterCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.filterRow}>
          {FILTER_OPTIONS.map((opt) => {
            const active = shiftFilter === opt.id;
            return (
              <TouchableOpacity
                key={opt.id}
                style={[
                  styles.filterPill,
                  { backgroundColor: colors.background, borderColor: colors.border },
                  active && styles.filterPillActive,
                ]}
                onPress={() => {
                  Haptics.selectionAsync();
                  setShiftFilter(opt.id);
                }}
              >
                <Text
                  style={[
                    styles.filterText,
                    { color: colors.textSecondary },
                    active && styles.filterTextActive,
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {shiftFilter === 'custom' && (
          <View style={styles.customRow}>
            <TouchableOpacity
              style={[styles.dateBtn, { backgroundColor: colors.background, borderColor: colors.border }]}
              onPress={() => openDatePicker('from')}
              activeOpacity={0.8}
            >
              <Text style={[styles.dateLabel, { color: colors.textSecondary }]}>From</Text>
              <View style={styles.dateValueRow}>
                <Ionicons name="calendar-outline" size={15} color={colors.accent} />
                <Text style={[styles.dateValue, { color: colors.text }]}>{formatDisplayDate(customFrom)}</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.dateBtn, { backgroundColor: colors.background, borderColor: colors.border }]}
              onPress={() => openDatePicker('to')}
              activeOpacity={0.8}
            >
              <Text style={[styles.dateLabel, { color: colors.textSecondary }]}>To</Text>
              <View style={styles.dateValueRow}>
                <Ionicons name="calendar-outline" size={15} color={colors.accent} />
                <Text style={[styles.dateValue, { color: colors.text }]}>{formatDisplayDate(customTo)}</Text>
              </View>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Primary KPI Card */}
      <View style={styles.kpiCard}>
        <Text style={styles.kpiLabel}>Shift Revenue ({filterLabelMap[shiftFilter]})</Text>
        <Text style={styles.kpiValue}>
          ₹{totalRevenue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </Text>
        <Text style={styles.kpiSub}>{totalBills} Invoices</Text>
      </View>

      {/* Separate 4-Mode Payment Split */}
      <Text style={[styles.sectionTitle, { color: colors.primary }]}>Payment Split</Text>
      <View style={styles.splitGrid}>
        <View style={[styles.splitBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Ionicons name="qr-code-outline" size={20} color={colors.accent} />
          <Text style={[styles.splitLabel, { color: colors.textSecondary }]}>UPI / QR</Text>
          <Text style={[styles.splitVal, { color: colors.text }]}>
            ₹{upiTotal.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </Text>
        </View>
        <View style={[styles.splitBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Ionicons name="cash-outline" size={20} color={colors.success} />
          <Text style={[styles.splitLabel, { color: colors.textSecondary }]}>Cash</Text>
          <Text style={[styles.splitVal, { color: colors.text }]}>
            ₹{cashTotal.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </Text>
        </View>
        <View style={[styles.splitBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Ionicons name="business-outline" size={20} color="#0284C7" />
          <Text style={[styles.splitLabel, { color: colors.textSecondary }]}>Bank Transfer</Text>
          <Text style={[styles.splitVal, { color: colors.text }]}>
            ₹{bankTotal.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </Text>
        </View>
        <View style={[styles.splitBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Ionicons name="card-outline" size={20} color={colors.warning} />
          <Text style={[styles.splitLabel, { color: colors.textSecondary }]}>Credit</Text>
          <Text style={[styles.splitVal, { color: colors.text }]}>
            ₹{creditTotal.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
          </Text>
        </View>
      </View>

      {/* End Shift & Reconcile (Today Only) */}
      <TouchableOpacity
        style={[styles.settleBtn, savingReconcile && { opacity: 0.7 }]}
        onPress={handleCloseShift}
        disabled={savingReconcile}
      >
        <Ionicons name="checkmark-done-circle" size={20} color="#FFFFFF" />
        <Text style={styles.settleText}>
          {savingReconcile ? 'Saving...' : 'End Shift & Reconcile (Today)'}
        </Text>
      </TouchableOpacity>

      {/* Saved Reconciliations List */}
      {reconciliations.length > 0 && (
        <View style={styles.historyBlock}>
          <Text style={[styles.sectionTitle, { color: colors.primary }]}>
            Saved Reconciliations ({reconciliations.length})
          </Text>
          {paginatedReconciliations.map((rec) => (
            <View key={rec.id || rec.reconcile_code} style={[styles.recCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.recTop}>
                <Text style={[styles.recCode, { color: colors.accent }]}>{rec.reconcile_code}</Text>
                <Text style={[styles.recTotal, { color: colors.primary }]}>
                  ₹{Number(rec.total_revenue || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </Text>
              </View>
              <Text style={[styles.recMeta, { color: colors.textSecondary }]}>
                {rec.reconcile_date} • {rec.bills_count} Bills • {rec.operator_name}
              </Text>
            </View>
          ))}

          {reconciliations.length > REC_PAGE_SIZE && (
            <View style={[styles.paginationBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <TouchableOpacity
                style={[styles.pageBtn, { backgroundColor: colors.background }, recPage === 1 && styles.pageBtnDisabled]}
                disabled={recPage === 1}
                onPress={() => setRecPage((p) => Math.max(1, p - 1))}
              >
                <Ionicons name="chevron-back" size={16} color={recPage === 1 ? colors.textMuted : colors.primary} />
                <Text style={[styles.pageBtnText, { color: colors.primary }, recPage === 1 && { color: colors.textMuted }]}>
                  Prev
                </Text>
              </TouchableOpacity>

              <Text style={[styles.pageInfo, { color: colors.textSecondary }]}>
                Page {recPage} of {recTotalPages}
              </Text>

              <TouchableOpacity
                style={[styles.pageBtn, { backgroundColor: colors.background }, recPage === recTotalPages && styles.pageBtnDisabled]}
                disabled={recPage === recTotalPages}
                onPress={() => setRecPage((p) => Math.min(recTotalPages, p + 1))}
              >
                <Text style={[styles.pageBtnText, { color: colors.primary }, recPage === recTotalPages && { color: colors.textMuted }]}>
                  Next
                </Text>
                <Ionicons name="chevron-forward" size={16} color={recPage === recTotalPages ? colors.textMuted : colors.primary} />
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}

      {/* Calendar Date Picker Modal */}
      <Modal visible={pickerTarget !== null} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.calendarCard, { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }]}>
            <View style={styles.calHeader}>
              <TouchableOpacity
                onPress={() =>
                  setPickerCursor(
                    new Date(pickerCursor.getFullYear(), pickerCursor.getMonth() - 1, 1)
                  )
                }
              >
                <Ionicons name="chevron-back" size={22} color={colors.primary} />
              </TouchableOpacity>

              <Text style={[styles.calTitle, { color: colors.primary }]}>
                {MONTH_NAMES[pickerCursor.getMonth()]} {pickerCursor.getFullYear()}
              </Text>

              <TouchableOpacity
                onPress={() =>
                  setPickerCursor(
                    new Date(pickerCursor.getFullYear(), pickerCursor.getMonth() + 1, 1)
                  )
                }
              >
                <Ionicons name="chevron-forward" size={22} color={colors.primary} />
              </TouchableOpacity>
            </View>

            <View style={styles.weekRow}>
              {WEEK_DAYS.map((wd) => (
                <Text key={wd} style={[styles.weekDayText, { color: colors.textMuted }]}>
                  {wd}
                </Text>
              ))}
            </View>

            <View style={styles.daysGrid}>
              {calendarCells.map((day, idx) => {
                if (day === null) {
                  return <View key={`empty-${idx}`} style={styles.dayCell} />;
                }
                const cellIso = toIsoDate(
                  new Date(pickerCursor.getFullYear(), pickerCursor.getMonth(), day)
                );
                const selectedIso = pickerTarget === 'from' ? customFrom : customTo;
                const isSelected = cellIso === selectedIso;

                return (
                  <TouchableOpacity
                    key={`day-${day}`}
                    style={[styles.dayCell, isSelected && styles.dayCellSelected]}
                    onPress={() => handleSelectDay(day)}
                  >
                    <Text style={[styles.dayText, { color: colors.text }, isSelected && styles.dayTextSelected]}>
                      {day}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={[styles.calCloseBtn, { backgroundColor: colors.background }]}
              onPress={() => setPickerTarget(null)}
            >
              <Text style={[styles.calCloseText, { color: colors.textSecondary }]}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
    gap: 14,
  },
  dutyCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  dutyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.primary,
  },
  dutySub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  liveBadge: {
    backgroundColor: Colors.successLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  liveText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.success,
  },
  filterCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 6,
  },
  filterPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Colors.background,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterPillActive: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  customRow: {
    flexDirection: 'row',
    gap: 10,
  },
  dateBtn: {
    flex: 1,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 3,
  },
  dateLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  dateValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dateValue: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  kpiCard: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    padding: 20,
  },
  kpiLabel: {
    color: '#93C5FD',
    fontSize: 12,
    fontWeight: '600',
  },
  kpiValue: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '900',
    marginVertical: 4,
  },
  kpiSub: {
    color: '#E0F2FE',
    fontSize: 12,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.primary,
  },
  splitGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  splitBox: {
    width: '48.2%',
    backgroundColor: Colors.surface,
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 4,
  },
  splitLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  splitVal: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
  },
  settleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.accent,
    borderRadius: 12,
    paddingVertical: 14,
    marginTop: 4,
  },
  settleText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  historyBlock: {
    gap: 8,
    marginTop: 4,
  },
  recCard: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 4,
  },
  recTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  recCode: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.accent,
  },
  recTotal: {
    fontSize: 14,
    fontWeight: '900',
    color: Colors.primary,
  },
  recMeta: {
    fontSize: 11,
    color: Colors.textSecondary,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  calendarCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 16,
    gap: 12,
  },
  calHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  calTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.primary,
  },
  weekRow: {
    flexDirection: 'row',
  },
  weekDayText: {
    width: '14.28%',
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
  },
  dayCellSelected: {
    backgroundColor: Colors.accent,
  },
  dayText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
  },
  dayTextSelected: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  calCloseBtn: {
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: Colors.background,
  },
  calCloseText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
});
