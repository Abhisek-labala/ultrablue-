import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../context/ThemeContext';
import { ProductAPI, VendorEntryAPI, Product } from '../../api';

interface CartItem {
  sku: string;
  productName: string;
  packSize: string;
  qty: number;
  unitPrice: number;
  gstRate: number;
  isGstInclusive: boolean;
}

interface Props {
  mode: 'purchase' | 'sales';
}

const PHONE_REGEX = /^(\+91[\-\s]?)?[6-9]\d{9}$/;
const VEHICLE_REGEX = /^([A-Za-z]{2}[\s-]?[0-9]{1,2}[\s-]?[A-Za-z]{0,3}[\s-]?[0-9]{4}|[0-9]{2}[\s-]?BH[\s-]?[0-9]{4}[\s-]?[A-Za-z]{1,2}|Counter Sale|Direct Counter Sale)$/i;

export const VendorEntryScreen: React.FC<Props> = ({ mode }) => {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const isPurchase = mode === 'purchase';
  const scrollRef = useRef<any>(null);

  const numCols = width >= 600 ? 3 : 2;
  const cardWidth = numCols === 3 ? '31.5%' : '48.2%';

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [qtyDrafts, setQtyDrafts] = useState<Record<string, string>>({});
  const [inventoryBySku, setInventoryBySku] = useState<Record<string, number>>({});

  // Purchase-only optional field
  const [supplierBillNo, setSupplierBillNo] = useState('');

  // Sales-only mandatory fields (same as Operator)
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [vehicleNo, setVehicleNo] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'Cash' | 'Bank Transfer'>('UPI');
  const [paymentRef, setPaymentRef] = useState('');
  const [notes, setNotes] = useState('');

  const loadCatalogAndInventory = () => {
    Promise.all([
      ProductAPI.getAll().catch(() => []),
      VendorEntryAPI.getInventory().catch(() => []),
    ])
      .then(([list, invList]) => {
        setProducts((list || []).filter((p) => p.isActive !== false));
        const map: Record<string, number> = {};
        (invList || []).forEach((row: any) => {
          const avail = Number(row.available_qty || 0);
          if (row.sku) map[row.sku] = avail;
          if (row.variant_id && !(row.variant_id in map)) map[row.variant_id] = avail;
          if (row.product_id && !(row.product_id in map)) map[row.product_id] = avail;
        });
        setInventoryBySku(map);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCatalogAndInventory();
  }, []);

  const itemOptions = useMemo(() => {
    const opts: Array<Omit<CartItem, 'qty'>> = [];
    products.forEach((p) => {
      const variants = p.packVariants && p.packVariants.length > 0
        ? p.packVariants
        : [{
            sku: String(p.id),
            size: p.capacity || 'Standard',
            mrp: p.mrp || 0,
            distributorPrice: p.distributorPrice || p.mrp || 0,
            gstRate: p.gstRate || 18,
            isGstInclusive: p.isGstInclusive ?? true,
          }];

      variants.forEach((v) => {
        opts.push({
          sku: v.sku,
          productName: p.name,
          packSize: v.size,
          unitPrice: Number(v.mrp ?? p.mrp ?? 0),
          gstRate: Number(v.gstRate || p.gstRate || 18),
          isGstInclusive: v.isGstInclusive ?? p.isGstInclusive ?? true,
        });
      });
    });

    if (!searchQuery.trim()) return opts;
    const q = searchQuery.toLowerCase();
    return opts.filter(
      (i) =>
        i.productName.toLowerCase().includes(q) ||
        i.sku.toLowerCase().includes(q) ||
        i.packSize.toLowerCase().includes(q)
    );
  }, [products, searchQuery]);

  const cartQtyMap = useMemo(() => {
    const map: Record<string, number> = {};
    cart.forEach((c) => {
      map[c.sku] = c.qty;
    });
    return map;
  }, [cart]);

  const addItem = (item: Omit<CartItem, 'qty'>) => {
    if (!isPurchase) {
      const avail = inventoryBySku[item.sku] ?? 0;
      if (avail <= 0) {
        Alert.alert('Out of Stock', `No available stock for ${item.productName}. Record a Purchase Entry first.`);
        return;
      }
      const existing = cart.find((c) => c.sku === item.sku);
      if (existing && existing.qty >= avail) {
        Alert.alert('Stock Limit', `Only ${avail} unit(s) available in your stock for ${item.productName}.`);
        return;
      }
    }
    Haptics.selectionAsync();
    setCart((prev) => {
      const existing = prev.find((c) => c.sku === item.sku);
      if (existing) {
        return prev.map((c) => (c.sku === item.sku ? { ...c, qty: c.qty + 1 } : c));
      }
      return [...prev, { ...item, qty: 1 }];
    });
  };

  const updateQty = (sku: string, delta: number) => {
    if (!isPurchase && delta > 0) {
      const avail = inventoryBySku[sku] ?? 0;
      const current = cart.find((c) => c.sku === sku)?.qty ?? 0;
      if (current + delta > avail) {
        Alert.alert('Stock Limit', `Cannot sell more than available stock (${avail}).`);
        return;
      }
    }
    Haptics.selectionAsync();
    setQtyDrafts((prev) => {
      if (!(sku in prev)) return prev;
      const next = { ...prev };
      delete next[sku];
      return next;
    });
    setCart((prev) =>
      prev
        .map((c) => (c.sku === sku ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  };

  const handleQtyTextChange = (sku: string, val: string) => {
    const cleaned = val.replace(/[^0-9]/g, '');
    if (cleaned === '') {
      setQtyDrafts((prev) => ({ ...prev, [sku]: '' }));
      return;
    }
    let parsed = Math.max(1, parseInt(cleaned, 10) || 1);
    if (!isPurchase) {
      const avail = inventoryBySku[sku] ?? 0;
      if (avail > 0 && parsed > avail) {
        Alert.alert('Stock Limit', `Only ${avail} unit(s) available in your stock.`);
        parsed = avail;
      }
    }
    setQtyDrafts((prev) => {
      if (!(sku in prev)) return prev;
      const next = { ...prev };
      delete next[sku];
      return next;
    });
    setCart((prev) => prev.map((c) => (c.sku === sku ? { ...c, qty: parsed } : c)));
  };

  const handleQtyEndEditing = (sku: string) => {
    setQtyDrafts((prev) => {
      if (!(sku in prev)) return prev;
      const next = { ...prev };
      delete next[sku];
      return next;
    });
  };

  const updateUnitPrice = (sku: string, val: string) => {
    const cleaned = val.replace(/[^0-9.]/g, '');
    const price = parseFloat(cleaned);
    setCart((prev) =>
      prev.map((c) => (c.sku === sku ? { ...c, unitPrice: isNaN(price) ? 0 : price } : c))
    );
  };

  const totals = useMemo(() => {
    let taxable = 0;
    let gst = 0;
    let grand = 0;
    cart.forEach((item) => {
      const lineNet = item.unitPrice * item.qty;
      if (item.isGstInclusive) {
        const lineTax = lineNet / (1 + item.gstRate / 100);
        taxable += lineTax;
        gst += lineNet - lineTax;
        grand += lineNet;
      } else {
        const lineGst = lineNet * (item.gstRate / 100);
        taxable += lineNet;
        gst += lineGst;
        grand += lineNet + lineGst;
      }
    });
    const grandTotal = Math.round(grand);
    const roundOff = Math.round((grandTotal - grand) * 100) / 100;
    return {
      taxable: Math.round(taxable * 100) / 100,
      gst: Math.round(gst * 100) / 100,
      roundOff,
      grandTotal,
    };
  }, [cart]);

  const handleSubmit = async () => {
    if (cart.length === 0) {
      Alert.alert('No Items', 'Please add at least one item.');
      return;
    }

    if (!isPurchase) {
      if (customerName.trim().length < 3) {
        Alert.alert('Required', 'Customer / Fleet Name is required (min 3 characters).');
        return;
      }
      if (!PHONE_REGEX.test(customerPhone.trim())) {
        Alert.alert('Invalid Phone', 'Enter a valid 10-digit Indian mobile number.');
        return;
      }
      if (!VEHICLE_REGEX.test(vehicleNo.trim())) {
        Alert.alert('Invalid Vehicle No', 'Enter a valid Vehicle Number (e.g. OD05AX4892).');
        return;
      }
    }

    try {
      setSubmitting(true);
      const itemsPayload = cart.map((c) => ({
        sku: c.sku,
        qty: c.qty,
        unit_price: c.unitPrice,
      }));

      const res = isPurchase
        ? await VendorEntryAPI.createPurchase({
            supplier_bill_no: supplierBillNo.trim() || null,
            payment_method: paymentMethod,
            payment_ref: paymentRef.trim() || null,
            notes: notes.trim() || null,
            items: itemsPayload,
          })
        : await VendorEntryAPI.createSale({
            customer_name: customerName.trim(),
            customer_phone: customerPhone.trim(),
            vehicle_number: vehicleNo.trim().toUpperCase(),
            payment_method: paymentMethod,
            payment_ref: paymentRef.trim() || null,
            notes: notes.trim() || null,
            items: itemsPayload,
          });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Success', res?.message || 'Entry recorded successfully.');
      setCart([]);
      setSupplierBillNo('');
      setCustomerName('');
      setCustomerPhone('');
      setVehicleNo('');
      setPaymentRef('');
      setNotes('');
      loadCatalogAndInventory();
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Failed to save entry.';
      Alert.alert('Error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 80}
    >
      <ScrollView
        ref={scrollRef}
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header Banner */}
        <View style={[styles.heroBanner, { backgroundColor: '#0A2540' }]}>
          <View style={styles.heroTopRow}>
            <View style={styles.heroIconWrap}>
              <Ionicons
                name={isPurchase ? 'cube-outline' : 'cart-outline'}
                size={22}
                color="#38BDF8"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroTitle}>
                {isPurchase ? 'Purchase Entry' : 'Sales Entry'}
              </Text>
              <Text style={styles.heroSub}>
                {isPurchase
                  ? 'Record inward item purchases from Admin catalog'
                  : 'Record customer sales with vehicle & contact details'}
              </Text>
            </View>
            {cart.length > 0 && (
              <View style={styles.cartBadgePill}>
                <Text style={styles.cartBadgeText}>
                  {cart.reduce((s, c) => s + c.qty, 0)} items
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Customer & Vehicle Mandatory Fields (Sales Only) */}
        {!isPurchase ? (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons name="person-circle-outline" size={18} color={colors.accent} />
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Customer & Vehicle Details *
              </Text>
            </View>

            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
              Customer / Fleet Name *
            </Text>
            <View style={[styles.inputWrap, { borderColor: colors.border, backgroundColor: colors.background }]}>
              <Ionicons name="person-outline" size={16} color={colors.textMuted} />
              <TextInput
                style={[styles.inputInner, { color: colors.text }]}
                placeholder="e.g. Kalinga Transport Co."
                placeholderTextColor={colors.textMuted}
                value={customerName}
                onChangeText={setCustomerName}
              />
            </View>

            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
              Customer Mobile (10 digits) *
            </Text>
            <View style={[styles.inputWrap, { borderColor: colors.border, backgroundColor: colors.background }]}>
              <Ionicons name="call-outline" size={16} color={colors.textMuted} />
              <TextInput
                style={[styles.inputInner, { color: colors.text }]}
                placeholder="e.g. 9853675971"
                placeholderTextColor={colors.textMuted}
                keyboardType="phone-pad"
                value={customerPhone}
                onChangeText={setCustomerPhone}
              />
            </View>

            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
              Vehicle Registration Number *
            </Text>
            <View style={[styles.inputWrap, { borderColor: colors.border, backgroundColor: colors.background }]}>
              <Ionicons name="car-outline" size={16} color={colors.textMuted} />
              <TextInput
                style={[styles.inputInner, { color: colors.text }]}
                placeholder="e.g. OD05AX4892"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="characters"
                value={vehicleNo}
                onChangeText={(t) => setVehicleNo(t.toUpperCase())}
              />
            </View>
          </View>
        ) : (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons name="document-text-outline" size={18} color={colors.accent} />
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Purchase Reference
              </Text>
            </View>
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
              Supplier Bill / Invoice No. (Optional)
            </Text>
            <View style={[styles.inputWrap, { borderColor: colors.border, backgroundColor: colors.background }]}>
              <Ionicons name="receipt-outline" size={16} color={colors.textMuted} />
              <TextInput
                style={[styles.inputInner, { color: colors.text }]}
                placeholder="e.g. SUP-INV-2026-001"
                placeholderTextColor={colors.textMuted}
                value={supplierBillNo}
                onChangeText={setSupplierBillNo}
              />
            </View>
          </View>
        )}

        {/* Admin Items Search & Selection */}
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.sectionHeaderRow}>
            <Ionicons name="pricetags-outline" size={18} color={colors.accent} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Select Items
            </Text>
          </View>

          <View style={[styles.inputWrap, { borderColor: colors.border, backgroundColor: colors.background }]}>
            <Ionicons name="search-outline" size={16} color={colors.textMuted} />
            <TextInput
              style={[styles.inputInner, { color: colors.text }]}
              placeholder="Search product or SKU..."
              placeholderTextColor={colors.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={18} color={colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          {loading ? (
            <ActivityIndicator color={colors.accent} style={{ marginVertical: 20 }} />
          ) : itemOptions.length === 0 ? (
            <Text style={{ color: colors.textSecondary, textAlign: 'center', paddingVertical: 16 }}>
              No matching items found.
            </Text>
          ) : (
            <View style={styles.grid}>
              {itemOptions.map((item) => {
                const inCartQty = cartQtyMap[item.sku] || 0;
                const avail = inventoryBySku[item.sku] ?? 0;
                const outOfStock = !isPurchase && avail <= 0;
                const showPack =
                  item.packSize &&
                  item.packSize.trim().toLowerCase() !== item.productName.trim().toLowerCase();
                return (
                  <TouchableOpacity
                    key={item.sku}
                    activeOpacity={outOfStock ? 1 : 0.8}
                    style={[
                      styles.itemCard,
                      {
                        width: cardWidth as any,
                        borderColor: inCartQty > 0 ? colors.accent : colors.border,
                        backgroundColor: colors.background,
                        opacity: outOfStock ? 0.55 : 1,
                      },
                    ]}
                    onPress={() => addItem(item)}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.itemName, { color: colors.text }]} numberOfLines={2}>
                        {item.productName}
                      </Text>
                      <Text style={{ fontSize: 10, fontWeight: '700', color: avail > 0 ? '#10B981' : '#EF4444', marginTop: 2 }}>
                        Stock: {avail}
                      </Text>
                      {showPack && (
                        <Text style={[styles.itemMeta, { color: colors.textSecondary }]} numberOfLines={1}>
                          {item.packSize}
                        </Text>
                      )}
                    </View>

                    <View style={styles.itemFooter}>
                      <Text style={[styles.itemPrice, { color: colors.accent }]}>
                        ₹{item.unitPrice.toLocaleString('en-IN')}
                      </Text>
                      <View
                        style={[
                          styles.addPill,
                          { backgroundColor: inCartQty > 0 ? '#10B981' : colors.accent },
                        ]}
                      >
                        <Text style={styles.addPillText}>
                          {inCartQty > 0 ? `✓ ${inCartQty}` : '+ Add'}
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>

        {/* Cart & Checkout */}
        {cart.length > 0 && (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={[styles.sectionHeaderRow, { justifyContent: 'space-between' }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="list-outline" size={18} color={colors.accent} />
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  Selected Items ({cart.length})
                </Text>
              </View>
              <TouchableOpacity onPress={() => setCart([])}>
                <Text style={{ color: '#EF4444', fontSize: 12, fontWeight: '700' }}>Clear All</Text>
              </TouchableOpacity>
            </View>

            {cart.map((c) => {
              const lineTotal = c.unitPrice * c.qty;
              return (
                <View key={c.sku} style={[styles.cartRow, { borderBottomColor: colors.border }]}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={[styles.itemName, { color: colors.text }]} numberOfLines={1}>
                      {c.productName}
                    </Text>
                    <Text style={[styles.itemMeta, { color: colors.textSecondary }]}>
                      {c.packSize} • Line: ₹{lineTotal.toLocaleString('en-IN')}
                    </Text>
                  </View>

                  <TextInput
                    style={[styles.priceInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }]}
                    keyboardType="numeric"
                    value={String(c.unitPrice)}
                    onChangeText={(val) => updateUnitPrice(c.sku, val)}
                  />

                  <View style={styles.qtyRow}>
                    <TouchableOpacity onPress={() => updateQty(c.sku, -1)} style={styles.qtyBtn}>
                      <Ionicons name="remove" size={14} color="#fff" />
                    </TouchableOpacity>
                    <TextInput
                      style={[
                        styles.qtyInput,
                        { color: colors.text, borderColor: colors.border, backgroundColor: colors.background },
                      ]}
                      keyboardType="number-pad"
                      value={c.sku in qtyDrafts ? qtyDrafts[c.sku] : String(c.qty)}
                      onChangeText={(val) => handleQtyTextChange(c.sku, val)}
                      onEndEditing={() => handleQtyEndEditing(c.sku)}
                      selectTextOnFocus
                    />
                    <TouchableOpacity onPress={() => updateQty(c.sku, 1)} style={styles.qtyBtn}>
                      <Ionicons name="add" size={14} color="#fff" />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}

            {/* Payment Mode */}
            <Text style={[styles.fieldLabel, { color: colors.textSecondary, marginTop: 4 }]}>
              Payment Mode
            </Text>
            <View style={styles.payRow}>
              {(['UPI', 'Cash', 'Bank Transfer'] as const).map((pm) => (
                <TouchableOpacity
                  key={pm}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setPaymentMethod(pm);
                  }}
                  style={[
                    styles.payChip,
                    { borderColor: colors.border, backgroundColor: colors.background },
                    paymentMethod === pm && { backgroundColor: colors.accent, borderColor: colors.accent },
                  ]}
                >
                  <Text
                    style={{
                      color: paymentMethod === pm ? '#fff' : colors.text,
                      fontWeight: '700',
                      fontSize: 12,
                    }}
                  >
                    {pm}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.fieldLabel, { color: colors.textSecondary, marginTop: 4 }]}>
              Payment Ref / Notes (Optional)
            </Text>
            <View style={[styles.inputWrap, { borderColor: colors.border, backgroundColor: colors.background }]}>
              <Ionicons name="create-outline" size={16} color={colors.textMuted} />
              <TextInput
                style={[styles.inputInner, { color: colors.text }]}
                placeholder="UTR / Reference or remarks..."
                placeholderTextColor={colors.textMuted}
                value={notes}
                onChangeText={setNotes}
                onFocus={() => setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 150)}
              />
            </View>

            {/* Totals Breakdown */}
            <View style={[styles.totalsBox, { backgroundColor: colors.background, borderColor: colors.border }]}>
              <View style={styles.totalRow}>
                <Text style={[styles.totalSubLabel, { color: colors.textSecondary }]}>Taxable Value</Text>
                <Text style={[styles.totalSubVal, { color: colors.text }]}>
                  ₹{totals.taxable.toLocaleString('en-IN')}
                </Text>
              </View>
              <View style={styles.totalRow}>
                <Text style={[styles.totalSubLabel, { color: colors.textSecondary }]}>GST (CGST + SGST)</Text>
                <Text style={[styles.totalSubVal, { color: colors.text }]}>
                  ₹{totals.gst.toLocaleString('en-IN')}
                </Text>
              </View>
              <View style={styles.totalRow}>
                <Text style={[styles.totalSubLabel, { color: colors.textSecondary }]}>Round Off</Text>
                <Text
                  style={[
                    styles.totalSubVal,
                    {
                      color:
                        Math.abs(totals.roundOff) < 0.001
                          ? colors.textSecondary
                          : totals.roundOff >= 0
                          ? '#10B981'
                          : '#F59E0B',
                    },
                  ]}
                >
                  {Math.abs(totals.roundOff) < 0.001
                    ? '₹0.00'
                    : totals.roundOff >= 0
                    ? `+₹${totals.roundOff.toFixed(2)}`
                    : `-₹${Math.abs(totals.roundOff).toFixed(2)}`}
                </Text>
              </View>
              <View style={[styles.totalDivider, { backgroundColor: colors.border }]} />
              <View style={styles.totalRow}>
                <Text style={[styles.totalLabel, { color: colors.text }]}>Grand Total</Text>
                <Text style={[styles.totalValue, { color: colors.accent }]}>
                  ₹{totals.grandTotal.toLocaleString('en-IN')}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
              onPress={handleSubmit}
              disabled={submitting}
              activeOpacity={0.85}
            >
              {submitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Ionicons name="checkmark-circle-outline" size={20} color="#fff" />
                  <Text style={styles.submitBtnText}>
                    {isPurchase ? 'Save Purchase Entry' : 'Save Sales Entry'}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 14, paddingBottom: 80, gap: 12 },
  heroBanner: {
    borderRadius: 14,
    padding: 14,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  heroIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: 'rgba(56, 189, 248, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: '800' },
  heroSub: { color: '#94A3B8', fontSize: 12, marginTop: 2 },
  cartBadgePill: {
    backgroundColor: '#0284C7',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  cartBadgeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  card: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 10 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionTitle: { fontSize: 15, fontWeight: '800' },
  fieldLabel: { fontSize: 12, fontWeight: '600', marginBottom: -4 },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    gap: 8,
  },
  inputInner: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 14,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4 },
  itemCard: {
    borderWidth: 1.2,
    borderRadius: 12,
    padding: 10,
    minHeight: 98,
    justifyContent: 'space-between',
    gap: 8,
  },
  itemName: { fontSize: 13, fontWeight: '700' },
  itemMeta: { fontSize: 11, marginTop: 2 },
  itemFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  itemPrice: { fontSize: 13, fontWeight: '800' },
  addPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  addPillText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  cartRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    gap: 6,
  },
  priceInput: {
    width: 68,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 5,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'right',
  },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  qtyBtn: {
    backgroundColor: '#0284C7',
    width: 26,
    height: 26,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyInput: {
    width: 44,
    borderWidth: 1,
    borderRadius: 7,
    paddingHorizontal: 4,
    paddingVertical: 3,
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
  },
  payRow: { flexDirection: 'row', gap: 8 },
  payChip: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
  },
  totalsBox: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    gap: 6,
    marginTop: 4,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalSubLabel: { fontSize: 12, fontWeight: '600' },
  totalSubVal: { fontSize: 12, fontWeight: '700' },
  totalDivider: { height: 1, marginVertical: 2 },
  totalLabel: { fontSize: 14, fontWeight: '800' },
  totalValue: { fontSize: 18, fontWeight: '800' },
  submitBtn: {
    backgroundColor: '#0284C7',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  submitBtnText: { color: '#fff', fontSize: 15, fontWeight: '800' },
});
