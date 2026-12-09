import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Colors } from '../../theme/colors';
import { OperatorAPI, ProductAPI, PromotionAPI, Product, Promotion } from '../../api';
import { useAuth } from '../../context/AuthContext';
import {
  printOrShareReceipt,
  shareViaWhatsAppDirect,
  InvoiceReceiptData,
} from '../../utils/receiptGenerator';

interface CartItem {
  product: Product;
  sku: string;
  name: string;
  packSize: string;
  qty: number;
  unitPrice: number;
  gstRate: number;
  isGstInclusive: boolean;
  availableStock: number;
}

type PaymentMode = 'UPI' | 'Cash' | 'Bank Transfer' | 'Credit';

const PAYMENT_MODES: Array<{ value: PaymentMode; label: string; icon: keyof typeof Ionicons.glyphMap }> = [
  { value: 'UPI', label: 'UPI / QR', icon: 'qr-code-outline' },
  { value: 'Cash', label: 'Direct Cash', icon: 'cash-outline' },
  { value: 'Bank Transfer', label: 'Bank Transfer', icon: 'business-outline' },
  { value: 'Credit', label: 'Revolving Credit', icon: 'card-outline' },
];

export const PosBillingScreen = () => {
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const isSmallPhone = width < 360;
  const numCols = width >= 600 ? 3 : 2;
  const cardWidth = numCols === 3 ? '31.5%' : '48.2%';

  // Data states
  const [locations, setLocations] = useState<any[]>([]);
  const [selectedLocationId, setSelectedLocationId] = useState<string>('');
  const [products, setProducts] = useState<Product[]>([]);
  const [inventory, setInventory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Search
  const [searchQuery, setSearchQuery] = useState('');

  // Customer & Payment fields
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [vehicleNo, setVehicleNo] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMode>('UPI');
  const [paymentRef, setPaymentRef] = useState('');
  const [cashTendered, setCashTendered] = useState('');

  // Cart & Discount
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [discountType, setDiscountType] = useState<'none' | 'percent' | 'amount' | 'coupon'>('none');
  const [discountValue, setDiscountValue] = useState('');
  const [availableCoupons, setAvailableCoupons] = useState<Promotion[]>([]);
  const [appliedCoupon, setAppliedCoupon] = useState<Promotion | null>(null);
  const [couponCodeInput, setCouponCodeInput] = useState('');
  const [couponError, setCouponError] = useState('');

  // Invoice Success Modal
  const [generatedInvoice, setGeneratedInvoice] = useState<InvoiceReceiptData | null>(null);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [locs, prods, inv, promos] = await Promise.all([
        OperatorAPI.getLocations().catch(() => []),
        ProductAPI.getAll().catch(() => []),
        OperatorAPI.getInventory().catch(() => []),
        PromotionAPI.getAll().catch(() => []),
      ]);

      setLocations(locs);
      setProducts((prods || []).filter((p: Product) => p.isActive !== false));
      setInventory(inv);
      setAvailableCoupons(Array.isArray(promos) ? promos : []);

      if (locs.length > 0) {
        const assignedName = user?.organization || '';
        const matchingLoc = locs.find(
          (l: any) =>
            l.name?.toLowerCase().includes(assignedName.toLowerCase()) ||
            assignedName.toLowerCase().includes(l.name?.toLowerCase() || '')
        );
        setSelectedLocationId(matchingLoc ? matchingLoc.id : locs[0].id);
      }
    } catch (err) {
      console.warn('POS load error:', err);
    } finally {
      setLoading(false);
    }
  };

  const getStockForSku = (sku: string): number => {
    const locMatches = inventory.filter(
      (i: any) =>
        (i.location_id === selectedLocationId || i.locationId === selectedLocationId) &&
        i.sku === sku
    );
    if (locMatches.length > 0) {
      return locMatches.reduce(
        (sum: number, item: any) =>
          sum +
          (parseFloat(
            String(
              item.available_stock ??
                item.availableStock ??
                item.stock_units ??
                item.stock_litres ??
                0
            )
          ) || 0),
        0
      );
    }
    const fallback = inventory.find((i: any) => i.sku === sku);
    if (fallback) {
      return (
        parseFloat(
          String(
            fallback.available_stock ??
              fallback.availableStock ??
              fallback.stock_units ??
              fallback.stock_litres ??
              0
          )
        ) || 0
      );
    }
    return 0;
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return products;

    return products
      .map((p) => {
        const productMatches =
          p.name?.toLowerCase().includes(q) ||
          p.category?.toLowerCase().includes(q) ||
          p.capacity?.toLowerCase().includes(q);

        if (productMatches) return p;

        const matchingVariants = (p.packVariants || []).filter(
          (v) =>
            v.sku?.toLowerCase().includes(q) ||
            v.size?.toLowerCase().includes(q)
        );
        if (matchingVariants.length > 0) {
          return { ...p, packVariants: matchingVariants };
        }
        return null;
      })
      .filter(Boolean) as Product[];
  }, [products, searchQuery]);

  const handleAddToCart = (product: Product, sku: string, size: string, price: number, gstRate: number, isGstInclusive: boolean) => {
    Haptics.selectionAsync();
    const stock = getStockForSku(sku);

    if (stock <= 0) {
      Alert.alert(
        'Out of Stock',
        `${product.name} (${size}) is currently out of stock at this location.`
      );
      return;
    }

    setCartItems((prev) => {
      const existing = prev.find((i) => i.sku === sku);
      if (existing) {
        if (existing.qty + 1 > stock) {
          Alert.alert('Stock Limit Reached', `Only ${stock} units available in stock.`);
          return prev;
        }
        return prev.map((i) => (i.sku === sku ? { ...i, qty: i.qty + 1 } : i));
      }
      return [
        ...prev,
        {
          product,
          sku,
          name: `${product.name} (${size})`,
          packSize: size,
          qty: 1,
          unitPrice: price,
          gstRate,
          isGstInclusive,
          availableStock: stock,
        },
      ];
    });
  };

  const handleUpdateQty = (sku: string, delta: number) => {
    Haptics.selectionAsync();
    setCartItems((prev) =>
      prev
        .map((item) => {
          if (item.sku === sku) {
            const next = item.qty + delta;
            if (next > item.availableStock) {
              Alert.alert(
                'Stock Limit',
                `Cannot bill more than physical depot stock (${item.availableStock}).`
              );
              return item;
            }
            return { ...item, qty: next };
          }
          return item;
        })
        .filter((item) => item.qty > 0)
    );
  };

  const handleRemoveItem = (sku: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCartItems((prev) => prev.filter((i) => i.sku !== sku));
  };

  const handleApplyCoupon = (codeToApply?: string) => {
    const code = (codeToApply ?? couponCodeInput).trim().toUpperCase();
    if (!code) {
      setCouponError('Please enter a coupon code.');
      return;
    }
    const found = availableCoupons.find(
      (p) => (p.promo_code || '').trim().toUpperCase() === code
    );
    if (!found) {
      setCouponError(`Coupon "${code}" is invalid or expired.`);
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setAppliedCoupon(found);
    setDiscountType('coupon');
    setCouponCodeInput('');
    setCouponError('');
  };

  const handleClearCoupon = () => {
    setAppliedCoupon(null);
    setCouponCodeInput('');
    setCouponError('');
    setDiscountType('none');
  };

  // Billing Totals, Discount & GST Round-Off (matching web SalesOperatorTerminal)
  const subtotal = cartItems.reduce((acc, i) => acc + i.unitPrice * i.qty, 0);
  const totalQty = cartItems.reduce((acc, i) => acc + i.qty, 0);

  let calculatedDiscount = 0;
  if (discountType === 'percent') {
    const pct = Math.max(0, Math.min(100, parseFloat(discountValue) || 0));
    calculatedDiscount = (subtotal * pct) / 100;
  } else if (discountType === 'amount') {
    const amt = Math.max(0, parseFloat(discountValue) || 0);
    calculatedDiscount = Math.min(subtotal, amt);
  } else if (discountType === 'coupon' && appliedCoupon) {
    const text = appliedCoupon.discount_percent || '';
    const matchPct = text.match(/(\d+(\.\d+)?)\s*%/);
    const matchAmt = text.match(/₹\s*(\d+(\.\d+)?)/);
    if (matchPct) {
      const pct = parseFloat(matchPct[1]);
      calculatedDiscount = (subtotal * pct) / 100;
    } else if (matchAmt) {
      const amt = parseFloat(matchAmt[1]);
      calculatedDiscount = Math.min(subtotal, amt);
    } else {
      calculatedDiscount = (subtotal * 10) / 100;
    }
  }
  calculatedDiscount = Math.round(calculatedDiscount * 100) / 100;

  const discountRatio = subtotal > 0 ? calculatedDiscount / subtotal : 0;
  let totalTaxable = 0;
  let totalCgst = 0;
  let totalSgst = 0;
  let calculatedGrandTotal = 0;

  cartItems.forEach((item) => {
    const rawLine = item.unitPrice * item.qty;
    const lineNet = Math.max(0, rawLine - rawLine * discountRatio);
    const rate = item.gstRate || 18;
    const isIncl = item.isGstInclusive !== false;

    if (isIncl) {
      const lineTaxable = lineNet / (1 + rate / 100);
      const lineTax = lineNet - lineTaxable;
      totalTaxable += lineTaxable;
      totalCgst += lineTax / 2;
      totalSgst += lineTax / 2;
      calculatedGrandTotal += lineNet;
    } else {
      const lineTax = lineNet * (rate / 100);
      totalTaxable += lineNet;
      totalCgst += lineTax / 2;
      totalSgst += lineTax / 2;
      calculatedGrandTotal += lineNet + lineTax;
    }
  });

  const taxable = Math.round(totalTaxable * 100) / 100;
  const cgst = Math.round(totalCgst * 100) / 100;
  const sgst = Math.round(totalSgst * 100) / 100;
  const unroundedGrandTotal = Math.round(calculatedGrandTotal * 100) / 100;

  // Standard GST Rounding Off (Section 170 of CGST Act 2017)
  const grandTotal = Math.round(unroundedGrandTotal);
  const roundOff = Math.round((grandTotal - unroundedGrandTotal) * 100) / 100;

  const changeReturn =
    paymentMethod === 'Cash' && parseFloat(cashTendered) > grandTotal
      ? parseFloat(cashTendered) - grandTotal
      : 0;

  const handleGenerateInvoice = async () => {
    if (cartItems.length === 0) {
      Alert.alert('Empty Cart', 'Tap a product above to add it to the bill.');
      return;
    }

    const cleanDigits = customerPhone.replace(/\D/g, '');
    const normalized10 =
      cleanDigits.length === 12 && cleanDigits.startsWith('91')
        ? cleanDigits.slice(2)
        : cleanDigits;

    if (!/^[6-9]\d{9}$/.test(normalized10)) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert(
        'Mobile Required',
        'Please enter a valid 10-digit customer mobile number starting with 6-9.'
      );
      return;
    }

    if (paymentMethod === 'Bank Transfer' && !paymentRef.trim()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('UTR Required', 'Please enter the Bank UTR / IMPS Reference Number.');
      return;
    }

    if (!selectedLocationId) {
      Alert.alert('Station Missing', 'Please select a dispensing depot.');
      return;
    }

    const isCredit = paymentMethod === 'Credit';
    const effectivePaymentMethod = isCredit ? 'Revolving Credit (30 Days)' : paymentMethod;

    setSubmitting(true);
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      const payload = {
        customer_name: customerName.trim() || 'Counter Customer',
        customer_phone: `+91${normalized10}`,
        vehicle_number: vehicleNo.trim()
          ? vehicleNo.trim().toUpperCase().replace(/\s+/g, '-')
          : 'Direct Counter Sale',
        location_id: selectedLocationId,
        operator_name: user?.name || 'Sales Operator',
        payment_method: effectivePaymentMethod,
        payment_ref:
          paymentMethod === 'Cash' || isCredit ? undefined : paymentRef.trim() || undefined,
        discount_amount: calculatedDiscount,
        discount_type: discountType,
        coupon_code: appliedCoupon?.promo_code || null,
        payment_mode: isCredit ? 'FULL_CREDIT' : 'FULL_PAID',
        paid_amount: isCredit ? 0 : grandTotal,
        credit_amount: isCredit ? grandTotal : 0,
        items: cartItems.map((item) => ({
          sku: item.sku,
          product_name: item.name,
          qty: item.qty,
          unit_price: item.unitPrice,
        })),
      };

      const result = await OperatorAPI.createInvoice(payload as any);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      const invNo =
        result.invoice_number ||
        result.data?.invoice_number ||
        `INV-${Date.now().toString().slice(-6)}`;
      const depotName =
        locations.find((l) => l.id === selectedLocationId)?.name || 'Central Plant Depot';

      const receiptData: InvoiceReceiptData = {
        invoiceNumber: invNo,
        date: new Date().toLocaleString('en-IN', {
          timeZone: 'Asia/Kolkata',
          dateStyle: 'medium',
          timeStyle: 'short',
        }),
        customerName: payload.customer_name,
        customerPhone: payload.customer_phone,
        vehicleNumber: payload.vehicle_number,
        operatorName: user?.name || 'Duty Operator',
        depotLocation: depotName,
        paymentMethod: effectivePaymentMethod,
        paymentStatus: isCredit ? 'CREDIT (30 DAYS)' : 'PAID (100% SETTLED)',
        discount: calculatedDiscount,
        items: cartItems.map((i) => ({
          name: i.name,
          sku: i.sku,
          hsn: '31021000',
          qty: i.qty,
          unitPrice: i.unitPrice,
          total: i.qty * i.unitPrice,
        })),
        subtotal,
        taxable,
        cgst,
        sgst,
        grandTotal,
      };

      setGeneratedInvoice(receiptData);
      setIsSuccessModalOpen(true);

      setCustomerPhone('');
      setVehicleNo('');
      setCustomerName('');
      setCartItems([]);
      setCashTendered('');
      setPaymentRef('');
      setDiscountType('none');
      setDiscountValue('');
      setAppliedCoupon(null);
      setCouponCodeInput('');
      setCouponError('');
      setSearchQuery('');
    } catch (err: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      const msg = err.response?.data?.message || err.message || 'Invoice billing failed.';
      Alert.alert('Billing Error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.accent} />
        <Text style={styles.loadingText}>Loading POS Terminal...</Text>
      </View>
    );
  }

  const depotName =
    locations.find((l) => l.id === selectedLocationId)?.name || 'Central Plant Depot';

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Compact Depot Status Bar */}
        <View style={styles.depotBar}>
          <View style={styles.depotLeft}>
            <Ionicons name="location-outline" size={16} color={Colors.accent} />
            <Text style={styles.depotName} numberOfLines={1}>
              {depotName}
            </Text>
          </View>
          <View style={styles.livePill}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>READY</Text>
          </View>
        </View>

        {/* 2. Search & Select Products */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>1. Select Products</Text>

          <View style={styles.searchBar}>
            <Ionicons name="search-outline" size={18} color={Colors.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search product, SKU, or pack size..."
              placeholderTextColor={Colors.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={18} color={Colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          {filteredProducts.length === 0 ? (
            <Text style={styles.noMatchText}>No products match "{searchQuery}".</Text>
          ) : (
            <View style={styles.variantGrid}>
              {filteredProducts.flatMap((p) => {
                const variants =
                  p.packVariants && p.packVariants.length > 0
                    ? p.packVariants
                    : [
                        {
                          sku: `SKU-${p.id}`,
                          size: p.capacity || 'Standard',
                          mrp: p.mrp || 65,
                          gstRate: p.gstRate || 18,
                          isGstInclusive: p.isGstInclusive !== false,
                        },
                      ];

                return variants.map((v) => {
                  const stock = getStockForSku(v.sku);
                  const isOut = stock <= 0;
                  const price = v.mrp || p.mrp || 65;
                  const gstRate = v.gstRate || p.gstRate || 18;
                  const isIncl = v.isGstInclusive ?? p.isGstInclusive ?? true;
                  const inCartQty = cartItems.find((c) => c.sku === v.sku)?.qty || 0;

                  return (
                    <TouchableOpacity
                      key={`${p.id}-${v.sku}`}
                      style={[
                        styles.variantCard,
                        { width: cardWidth },
                        inCartQty > 0 && styles.variantCardActive,
                        isOut && styles.variantCardDisabled,
                      ]}
                      onPress={() =>
                        handleAddToCart(p, v.sku, v.size, price, gstRate, isIncl)
                      }
                      disabled={isOut}
                      activeOpacity={0.78}
                    >
                      <View style={styles.variantTop}>
                        <Text
                          style={[
                            styles.variantTitle,
                            isOut && { color: Colors.textMuted },
                          ]}
                          numberOfLines={2}
                        >
                          {p.name}
                        </Text>
                        {inCartQty > 0 && (
                          <View style={styles.qtyBadge}>
                            <Text style={styles.qtyBadgeText}>×{inCartQty}</Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.variantSize} numberOfLines={1}>
                        {v.size}
                      </Text>
                      <View style={styles.variantBottom}>
                        <Text style={styles.variantPrice}>₹{Number(price).toFixed(2)}</Text>
                        <Text
                          style={[
                            styles.variantStock,
                            { color: isOut ? Colors.danger : Colors.success },
                          ]}
                        >
                          {isOut ? 'Out' : `${stock} left`}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                });
              })}
            </View>
          )}
        </View>

        {/* 3. Cart, Discount & Round-Off Breakdown */}
        {cartItems.length > 0 && (
          <View style={styles.card}>
            <View style={styles.cartHeader}>
              <Text style={styles.sectionTitle}>2. Current Bill ({totalQty})</Text>
              <TouchableOpacity onPress={() => setCartItems([])}>
                <Text style={styles.clearText}>Clear</Text>
              </TouchableOpacity>
            </View>

            {cartItems.map((item) => (
              <View key={item.sku} style={styles.cartItem}>
                <View style={styles.cartTopRow}>
                  <Text style={styles.cartItemName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <TouchableOpacity
                    onPress={() => handleRemoveItem(item.sku)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons name="trash-outline" size={17} color={Colors.danger} />
                  </TouchableOpacity>
                </View>

                <View style={styles.cartBottomRow}>
                  <Text style={styles.cartRate}>₹{item.unitPrice.toFixed(2)} each</Text>

                  <View style={styles.stepper}>
                    <TouchableOpacity
                      style={styles.stepBtn}
                      onPress={() => handleUpdateQty(item.sku, -1)}
                    >
                      <Ionicons name="remove" size={16} color={Colors.primary} />
                    </TouchableOpacity>
                    <Text style={styles.stepQty}>{item.qty}</Text>
                    <TouchableOpacity
                      style={[styles.stepBtn, styles.stepBtnAdd]}
                      onPress={() => handleUpdateQty(item.sku, 1)}
                    >
                      <Ionicons name="add" size={16} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>

                  <Text style={styles.cartTotal}>
                    ₹{(item.qty * item.unitPrice).toFixed(2)}
                  </Text>
                </View>
              </View>
            ))}

            {/* Counter Discount & Coupon (Matching Web: None | % | Fixed ₹ | Coupon) */}
            <View style={styles.discountBlock}>
              <Text style={styles.discountLabel}>Counter Discount & Coupon</Text>
              <View style={styles.discountPills}>
                {[
                  { id: 'none', label: 'None' },
                  { id: 'percent', label: 'Percent %' },
                  { id: 'amount', label: 'Fixed ₹' },
                  { id: 'coupon', label: 'Coupon' },
                ].map((opt) => {
                  const active = discountType === opt.id;
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      style={[styles.discPill, active && styles.discPillActive]}
                      onPress={() => {
                        Haptics.selectionAsync();
                        const next = opt.id as 'none' | 'percent' | 'amount' | 'coupon';
                        setDiscountType(next);
                        setCouponError('');
                        if (next !== 'percent' && next !== 'amount') setDiscountValue('');
                        if (next !== 'coupon') setAppliedCoupon(null);
                      }}
                    >
                      <Text style={[styles.discText, active && styles.discTextActive]}>
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {(discountType === 'percent' || discountType === 'amount') && (
                <TextInput
                  style={styles.input}
                  placeholder={discountType === 'percent' ? 'Discount % (e.g. 5)' : 'Discount Amount ₹'}
                  placeholderTextColor={Colors.textMuted}
                  value={discountValue}
                  onChangeText={setDiscountValue}
                  keyboardType="numeric"
                />
              )}

              {discountType === 'coupon' && (
                <View style={styles.couponBox}>
                  {appliedCoupon ? (
                    <View style={styles.appliedCouponBar}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.appliedCouponCode}>
                          Coupon {appliedCoupon.promo_code} Applied
                        </Text>
                        <Text style={styles.appliedCouponSub}>
                          {appliedCoupon.discount_percent || appliedCoupon.title}
                        </Text>
                      </View>
                      <TouchableOpacity onPress={handleClearCoupon}>
                        <Ionicons name="close-circle" size={20} color={Colors.danger} />
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <>
                      <View style={styles.couponInputRow}>
                        <TextInput
                          style={[styles.input, { flex: 1 }]}
                          placeholder="Enter coupon code"
                          placeholderTextColor={Colors.textMuted}
                          value={couponCodeInput}
                          onChangeText={(t) => {
                            setCouponCodeInput(t.toUpperCase());
                            setCouponError('');
                          }}
                          autoCapitalize="characters"
                        />
                        <TouchableOpacity
                          style={styles.applyCouponBtn}
                          onPress={() => handleApplyCoupon()}
                        >
                          <Text style={styles.applyCouponText}>Apply</Text>
                        </TouchableOpacity>
                      </View>
                      {!!couponError && (
                        <Text style={styles.couponErrText}>{couponError}</Text>
                      )}
                      {availableCoupons.filter((c) => c.promo_code).length > 0 && (
                        <ScrollView
                          horizontal
                          showsHorizontalScrollIndicator={false}
                          contentContainerStyle={styles.couponChipsRow}
                        >
                          {availableCoupons
                            .filter((c) => c.promo_code)
                            .map((c) => (
                              <TouchableOpacity
                                key={String(c.id)}
                                style={styles.couponChip}
                                onPress={() => handleApplyCoupon(c.promo_code)}
                              >
                                <Text style={styles.couponChipText}>
                                  {c.promo_code} ({c.discount_percent || 'Offer'})
                                </Text>
                              </TouchableOpacity>
                            ))}
                        </ScrollView>
                      )}
                    </>
                  )}
                </View>
              )}
            </View>

            {/* Tax & Round-Off Summary */}
            <View style={styles.breakdownBox}>
              <View style={styles.breakRow}>
                <Text style={styles.breakLabel}>Subtotal</Text>
                <Text style={styles.breakValue}>₹{subtotal.toFixed(2)}</Text>
              </View>
              {calculatedDiscount > 0 && (
                <View style={styles.breakRow}>
                  <Text style={[styles.breakLabel, { color: Colors.success }]}>Discount</Text>
                  <Text style={[styles.breakValue, { color: Colors.success }]}>
                    - ₹{calculatedDiscount.toFixed(2)}
                  </Text>
                </View>
              )}
              <View style={styles.breakRow}>
                <Text style={styles.breakLabel}>Taxable + GST (CGST + SGST)</Text>
                <Text style={styles.breakValue}>
                  ₹{taxable.toFixed(2)} + ₹{(cgst + sgst).toFixed(2)}
                </Text>
              </View>
              {Math.abs(roundOff) > 0.001 && (
                <View style={styles.breakRow}>
                  <Text style={styles.breakLabel}>Round Off (Nearest ₹1)</Text>
                  <Text style={[styles.breakValue, { color: roundOff >= 0 ? Colors.success : Colors.warning }]}>
                    {roundOff >= 0 ? `+ ₹${roundOff.toFixed(2)}` : `- ₹${Math.abs(roundOff).toFixed(2)}`}
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* 4. Customer Details */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>3. Customer</Text>

          <View style={styles.phoneRow}>
            <Text style={styles.countryCode}>+91</Text>
            <TextInput
              style={styles.phoneInput}
              placeholder="Customer Mobile *"
              placeholderTextColor={Colors.textMuted}
              value={customerPhone}
              onChangeText={setCustomerPhone}
              keyboardType="phone-pad"
              maxLength={10}
            />
          </View>

          <View style={[styles.twoCol, isSmallPhone && { flexDirection: 'column' }]}>
            <TextInput
              style={[styles.input, !isSmallPhone && { flex: 1 }]}
              placeholder="Vehicle No. (Optional)"
              placeholderTextColor={Colors.textMuted}
              value={vehicleNo}
              onChangeText={(t) => setVehicleNo(t.toUpperCase())}
              autoCapitalize="characters"
            />
            <TextInput
              style={[styles.input, !isSmallPhone && { flex: 1 }]}
              placeholder="Customer Name"
              placeholderTextColor={Colors.textMuted}
              value={customerName}
              onChangeText={setCustomerName}
            />
          </View>
        </View>

        {/* 5. All 4 Payment Modes */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>4. Mode of Payment</Text>
          <View style={styles.payGrid}>
            {PAYMENT_MODES.map((m) => {
              const active = paymentMethod === m.value;
              return (
                <TouchableOpacity
                  key={m.value}
                  style={[styles.payCard, active && styles.payCardActive]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setPaymentMethod(m.value);
                    setPaymentRef('');
                  }}
                  activeOpacity={0.82}
                >
                  <Ionicons
                    name={m.icon}
                    size={16}
                    color={active ? '#FFFFFF' : Colors.textSecondary}
                  />
                  <Text style={[styles.payText, active && styles.payTextActive]} numberOfLines={1}>
                    {m.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {paymentMethod === 'UPI' && (
            <TextInput
              style={[styles.input, { marginTop: 4 }]}
              placeholder="UPI Ref / UTR Number (Optional)"
              placeholderTextColor={Colors.textMuted}
              value={paymentRef}
              onChangeText={setPaymentRef}
            />
          )}

          {paymentMethod === 'Bank Transfer' && (
            <TextInput
              style={[styles.input, { marginTop: 4 }]}
              placeholder="Bank UTR / IMPS Reference No *"
              placeholderTextColor={Colors.textMuted}
              value={paymentRef}
              onChangeText={setPaymentRef}
              autoCapitalize="characters"
            />
          )}

          {paymentMethod === 'Cash' && (
            <View style={styles.cashRow}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder={`Cash Received (₹${grandTotal})`}
                placeholderTextColor={Colors.textMuted}
                value={cashTendered}
                onChangeText={setCashTendered}
                keyboardType="numeric"
              />
              <View style={styles.changeBox}>
                <Text style={styles.changeLabel}>Change</Text>
                <Text style={styles.changeValue}>₹{changeReturn.toFixed(2)}</Text>
              </View>
            </View>
          )}

          {paymentMethod === 'Credit' && (
            <View style={styles.creditNote}>
              <Ionicons name="information-circle-outline" size={16} color={Colors.accent} />
              <Text style={styles.creditNoteText}>
                Billed under Revolving Credit (30 Days)
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Sticky Bottom Checkout Bar */}
      <View style={styles.checkoutBar}>
        <View style={styles.totalBlock}>
          <Text style={styles.totalMeta}>
            {totalQty > 0
              ? `${totalQty} item${totalQty > 1 ? 's' : ''} • Rounded`
              : 'No items added'}
          </Text>
          <Text style={styles.totalAmount}>₹{grandTotal.toLocaleString('en-IN')}</Text>
        </View>

        <TouchableOpacity
          style={[
            styles.billBtn,
            (submitting || cartItems.length === 0) && styles.billBtnMuted,
          ]}
          onPress={handleGenerateInvoice}
          disabled={submitting}
          activeOpacity={0.85}
        >
          {submitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Ionicons name="receipt-outline" size={18} color="#FFFFFF" />
              <Text style={styles.billBtnText}>Generate Bill</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Invoice Success Modal */}
      <Modal visible={isSuccessModalOpen} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalSheet,
              { paddingBottom: Math.max(insets.bottom, 16) + 8 },
            ]}
          >
            <View style={styles.sheetTop}>
              <View style={styles.sheetTitleWrap}>
                <Ionicons name="checkmark-circle" size={26} color={Colors.success} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.sheetTitle}>
                    Invoice #{generatedInvoice?.invoiceNumber}
                  </Text>
                  <Text style={styles.sheetSub}>Tax Invoice Generated</Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => setIsSuccessModalOpen(false)}>
                <Ionicons name="close" size={24} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.previewCard}>
              <View style={styles.previewRow}>
                <Text style={styles.previewLabel}>Customer</Text>
                <Text style={styles.previewVal}>
                  {generatedInvoice?.customerName} ({generatedInvoice?.customerPhone})
                </Text>
              </View>
              {!!generatedInvoice?.vehicleNumber && (
                <View style={styles.previewRow}>
                  <Text style={styles.previewLabel}>Vehicle</Text>
                  <Text style={styles.previewVal}>{generatedInvoice?.vehicleNumber}</Text>
                </View>
              )}
              <View style={styles.previewRow}>
                <Text style={styles.previewLabel}>Total Payable</Text>
                <Text style={[styles.previewVal, { color: Colors.accent, fontWeight: '800' }]}>
                  ₹{generatedInvoice?.grandTotal.toLocaleString('en-IN')} ({generatedInvoice?.paymentMethod})
                </Text>
              </View>
            </View>

            <View style={styles.sheetActions}>
              <TouchableOpacity
                style={styles.whatsappBtn}
                onPress={() => {
                  if (generatedInvoice) shareViaWhatsAppDirect(generatedInvoice);
                }}
              >
                <Ionicons name="logo-whatsapp" size={18} color="#FFFFFF" />
                <Text style={styles.actionBtnText}>Share on WhatsApp</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.printBtn}
                onPress={() => {
                  if (generatedInvoice) printOrShareReceipt(generatedInvoice);
                }}
              >
                <Ionicons name="download-outline" size={18} color={Colors.accent} />
                <Text style={[styles.actionBtnText, { color: Colors.accent }]}>
                  Download / Print PDF
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 14,
    paddingBottom: 24,
    gap: 12,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
    gap: 10,
  },
  loadingText: {
    color: Colors.textSecondary,
    fontSize: 14,
  },
  depotBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  depotLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    marginRight: 8,
  },
  depotName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.successLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.success,
  },
  liveText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.success,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 42,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: Colors.text,
  },
  noMatchText: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    paddingVertical: 12,
  },
  productGroup: {
    gap: 8,
    paddingTop: 4,
  },
  productName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  variantGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  variantCard: {
    backgroundColor: Colors.background,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 3,
  },
  variantCardActive: {
    backgroundColor: Colors.accentLight,
    borderColor: Colors.accent,
    borderWidth: 1.5,
  },
  variantCardDisabled: {
    opacity: 0.55,
    backgroundColor: Colors.dangerLight,
    borderColor: '#FECACA',
  },
  variantTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 4,
  },
  variantTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
    lineHeight: 17,
  },
  variantSize: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  variantBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  qtyBadge: {
    backgroundColor: Colors.accent,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
  },
  qtyBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  variantPrice: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.primary,
  },
  variantStock: {
    fontSize: 11,
    fontWeight: '600',
  },
  cartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  clearText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.danger,
  },
  cartItem: {
    backgroundColor: Colors.background,
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  cartTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  cartItemName: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  cartBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cartRate: {
    fontSize: 12,
    color: Colors.textSecondary,
    minWidth: 64,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnAdd: {
    backgroundColor: Colors.primary,
  },
  stepQty: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
    minWidth: 20,
    textAlign: 'center',
  },
  cartTotal: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
    minWidth: 60,
    textAlign: 'right',
  },
  discountBlock: {
    gap: 8,
    paddingTop: 4,
  },
  discountLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  discountPills: {
    flexDirection: 'row',
    gap: 8,
  },
  discPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  discPillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  discText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  discTextActive: {
    color: '#FFFFFF',
  },
  couponBox: {
    gap: 8,
  },
  couponInputRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  applyCouponBtn: {
    backgroundColor: Colors.accent,
    paddingHorizontal: 16,
    height: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  applyCouponText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  couponErrText: {
    fontSize: 11,
    color: Colors.danger,
    fontWeight: '600',
  },
  couponChipsRow: {
    gap: 8,
  },
  couponChip: {
    backgroundColor: Colors.accentLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
  },
  couponChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.accent,
  },
  appliedCouponBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.successLight,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.success,
  },
  appliedCouponCode: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.success,
  },
  appliedCouponSub: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  breakdownBox: {
    backgroundColor: Colors.background,
    borderRadius: 10,
    padding: 12,
    gap: 6,
  },
  breakRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  breakLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  breakValue: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
  },
  countryCode: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.accent,
    marginRight: 8,
  },
  phoneInput: {
    flex: 1,
    height: 44,
    fontSize: 14,
    color: Colors.text,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
  },
  input: {
    height: 44,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 14,
    color: Colors.text,
  },
  payGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  payCard: {
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    paddingHorizontal: 8,
    borderRadius: 10,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  payCardActive: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  payText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  payTextActive: {
    color: '#FFFFFF',
  },
  cashRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  changeBox: {
    backgroundColor: Colors.successLight,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
  },
  changeLabel: {
    fontSize: 10,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  changeValue: {
    fontSize: 15,
    fontWeight: '900',
    color: Colors.success,
  },
  creditNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.accentLight,
    padding: 10,
    borderRadius: 10,
  },
  creditNoteText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.primary,
  },
  checkoutBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#06142F',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(56, 189, 248, 0.16)',
  },
  totalBlock: {
    flex: 1,
  },
  totalMeta: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '600',
  },
  totalAmount: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  billBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: Colors.accent,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 24,
  },
  billBtnMuted: {
    opacity: 0.65,
  },
  billBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
  },
  sheetTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingBottom: 12,
  },
  sheetTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  sheetSub: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  previewCard: {
    backgroundColor: Colors.background,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    marginVertical: 14,
    gap: 8,
  },
  previewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  previewLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  previewVal: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text,
    textAlign: 'right',
    flexShrink: 1,
  },
  sheetActions: {
    gap: 10,
  },
  whatsappBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#25D366',
    paddingVertical: 13,
    borderRadius: 12,
  },
  printBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.accentLight,
    paddingVertical: 13,
    borderRadius: 12,
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
});
