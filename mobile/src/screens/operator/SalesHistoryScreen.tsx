import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { Colors } from '../../theme/colors';
import { OperatorAPI, Invoice } from '../../api';
import { Ionicons } from '@expo/vector-icons';
import {
  printReceiptDirect,
  printOrShareReceipt,
  shareViaWhatsAppDirect,
  InvoiceReceiptData,
} from '../../utils/receiptGenerator';
import * as Haptics from 'expo-haptics';

export const SalesHistoryScreen = () => {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchInvoices = async () => {
    try {
      const data = await OperatorAPI.getInvoices();
      setInvoices(Array.isArray(data) ? data : []);
    } catch (err) {
      console.warn('Invoices fetch error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
  }, []);

  const buildReceiptData = (inv: Invoice): InvoiceReceiptData => {
    const grandTotal = parseFloat(String(inv.grand_total ?? inv.total_amount ?? 0)) || 0;
    const subtotal = parseFloat(String(inv.subtotal ?? grandTotal)) || 0;
    const discount = parseFloat(String(inv.discount_amount ?? 0)) || 0;
    const taxable =
      parseFloat(String(inv.taxable_amount ?? 0)) ||
      Math.round((grandTotal / 1.18) * 100) / 100;
    const cgst =
      parseFloat(String(inv.cgst_amount ?? 0)) ||
      Math.round(((grandTotal - taxable) / 2) * 100) / 100;
    const sgst =
      parseFloat(String(inv.sgst_amount ?? 0)) ||
      Math.round(((grandTotal - taxable) / 2) * 100) / 100;

    return {
      invoiceNumber: inv.invoice_number,
      date: inv.created_at
        ? new Date(inv.created_at).toLocaleString('en-IN', {
            timeZone: 'Asia/Kolkata',
            dateStyle: 'medium',
            timeStyle: 'short',
          })
        : 'N/A',
      customerName: inv.customer_name || 'Counter Customer',
      customerPhone: inv.customer_phone || '',
      vehicleNumber: inv.vehicle_number,
      operatorName: inv.operator_name,
      depotLocation: inv.location_name,
      paymentMethod: inv.payment_method || 'CASH',
      paymentStatus:
        inv.payment_status ||
        ((inv.payment_method || '').toLowerCase().includes('credit')
          ? 'CREDIT (30 DAYS)'
          : 'PAID (100% SETTLED)'),
      discount,
      items: (inv.items || []).map((i) => {
        const itemQty = parseInt(String(i.qty ?? i.quantity ?? 1), 10) || 1;
        const unitPrice = parseFloat(String(i.unit_price ?? 0)) || 0;
        const totalLine = parseFloat(String(i.line_total ?? itemQty * unitPrice)) || 0;
        return {
          name: i.product_name || i.sku,
          sku: i.sku,
          hsn: '31021000',
          qty: itemQty,
          unitPrice,
          total: totalLine,
        };
      }),
      subtotal,
      taxable,
      cgst,
      sgst,
      grandTotal,
    };
  };

  const handlePrint = async (inv: Invoice) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await printReceiptDirect(buildReceiptData(inv));
  };

  const handleSend = async (inv: Invoice) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await shareViaWhatsAppDirect(buildReceiptData(inv));
  };

  const handleDownload = async (inv: Invoice) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await printOrShareReceipt(buildReceiptData(inv));
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return invoices;
    return invoices.filter(
      (i) =>
        i.customer_name?.toLowerCase().includes(q) ||
        i.customer_phone?.toLowerCase().includes(q) ||
        i.vehicle_number?.toLowerCase().includes(q) ||
        i.invoice_number?.toLowerCase().includes(q)
    );
  }, [invoices, search]);

  const totalSalesAmount = useMemo(
    () =>
      filtered.reduce(
        (sum, inv) => sum + (parseFloat(String(inv.grand_total ?? inv.total_amount ?? 0)) || 0),
        0
      ),
    [filtered]
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.accent} />
        <Text style={styles.loadingText}>Loading Sales Slips...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Vyapar-style Top Summary Strip */}
      <View style={styles.summaryStrip}>
        <View style={styles.summaryCol}>
          <Text style={styles.summaryLabel}>Total Sales</Text>
          <Text style={styles.summaryValue}>
            ₹{totalSalesAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryCol}>
          <Text style={styles.summaryLabel}>Sales Slips</Text>
          <Text style={styles.summaryCount}>{filtered.length}</Text>
        </View>
      </View>

      {/* Search Bar */}
      <View style={styles.searchWrapper}>
        <Ionicons name="search-outline" size={18} color={Colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search party, phone, vehicle, or invoice #"
          placeholderTextColor={Colors.textMuted}
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id || item.invoice_number)}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchInvoices();
            }}
            tintColor={Colors.accent}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="receipt-outline" size={46} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>No Sales Slips Found</Text>
            <Text style={styles.emptySub}>
              Create your first invoice from the POS Billing tab.
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const amount = parseFloat(String(item.grand_total ?? item.total_amount ?? 0)) || 0;
          const dateStr = item.created_at
            ? new Date(item.created_at).toLocaleString('en-IN', {
                timeZone: 'Asia/Kolkata',
                day: '2-digit',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              })
            : 'Recent';
          const payMode = (item.payment_method || 'CASH').toUpperCase();
          const isCredit = payMode.includes('CREDIT');

          return (
            <View style={styles.card}>
              {/* Header: Party Name + Invoice # & Date */}
              <View style={styles.cardHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.partyName} numberOfLines={1}>
                    {item.customer_name || 'Counter Customer'}
                  </Text>
                  <Text style={styles.subMeta} numberOfLines={1}>
                    {item.customer_phone || 'No phone'}
                    {item.vehicle_number ? `  •  ${item.vehicle_number}` : ''}
                  </Text>
                </View>

                <View style={styles.rightHeader}>
                  <View style={styles.invBadge}>
                    <Text style={styles.invBadgeText}>{item.invoice_number}</Text>
                  </View>
                  <Text style={styles.dateText}>{dateStr}</Text>
                </View>
              </View>

              {/* Amount & Payment Mode */}
              <View style={styles.amountRow}>
                <View
                  style={[
                    styles.payPill,
                    isCredit ? styles.payPillCredit : styles.payPillPaid,
                  ]}
                >
                  <Text
                    style={[
                      styles.payPillText,
                      isCredit ? styles.payTextCredit : styles.payTextPaid,
                    ]}
                  >
                    {payMode}
                  </Text>
                </View>

                <View style={styles.totalWrap}>
                  <Text style={styles.totalLabel}>Total</Text>
                  <Text style={styles.totalAmount}>
                    ₹{amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </Text>
                </View>
              </View>

              {/* Clear Vyapar-style 3-Button Action Bar: Print | Send | Download */}
              <View style={styles.actionsRow}>
                <TouchableOpacity
                  style={[styles.actionBtn, styles.printBtn]}
                  onPress={() => handlePrint(item)}
                  activeOpacity={0.8}
                >
                  <Ionicons name="print-outline" size={16} color={Colors.primary} />
                  <Text style={[styles.actionText, { color: Colors.primary }]}>Print</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.actionBtn, styles.sendBtn]}
                  onPress={() => handleSend(item)}
                  activeOpacity={0.8}
                >
                  <Ionicons name="logo-whatsapp" size={16} color="#15803D" />
                  <Text style={[styles.actionText, { color: '#15803D' }]}>Send</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.actionBtn, styles.downloadBtn]}
                  onPress={() => handleDownload(item)}
                  activeOpacity={0.8}
                >
                  <Ionicons name="download-outline" size={16} color="#FFFFFF" />
                  <Text style={[styles.actionText, { color: '#FFFFFF' }]}>Download</Text>
                </TouchableOpacity>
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
    paddingHorizontal: 14,
    paddingTop: 14,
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
  summaryStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 12,
  },
  summaryCol: {
    flex: 1,
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.primary,
    marginTop: 2,
  },
  summaryCount: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.accent,
    marginTop: 2,
  },
  summaryDivider: {
    width: 1,
    height: 30,
    backgroundColor: Colors.border,
    marginHorizontal: 14,
  },
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: Colors.text,
  },
  listContent: {
    paddingBottom: 24,
    gap: 12,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 56,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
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
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  partyName: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
  },
  subMeta: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  rightHeader: {
    alignItems: 'flex-end',
    gap: 3,
  },
  invBadge: {
    backgroundColor: Colors.accentLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  invBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.accent,
  },
  dateText: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  amountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  payPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  payPillPaid: {
    backgroundColor: Colors.successLight,
  },
  payPillCredit: {
    backgroundColor: Colors.warningLight,
  },
  payPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  payTextPaid: {
    color: Colors.success,
  },
  payTextCredit: {
    color: Colors.warning,
  },
  totalWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  totalLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  totalAmount: {
    fontSize: 17,
    fontWeight: '900',
    color: Colors.primary,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    borderRadius: 10,
  },
  printBtn: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sendBtn: {
    backgroundColor: '#DCFCE7',
  },
  downloadBtn: {
    backgroundColor: Colors.accent,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
