import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
  TextInput,
  ScrollView,
  Image,
  RefreshControl,
  KeyboardAvoidingView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../theme/colors';
import { ProductAPI, DistributorAPI, Product } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { getApiBaseUrl, DEFAULT_API_URL } from '../../config/constants';
import { getProductImageSource } from '../../utils/productImage';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

interface CartItem {
  product: Product;
  sku: string;
  packSize: string;
  quantity: number;
  unitPrice: number;
}

export const DistributorCatalogScreen = () => {
  const { user } = useAuth();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [products, setProducts] = useState<Product[]>([]);
  const [serverOrigin, setServerOrigin] = useState<string>(
    DEFAULT_API_URL.replace(/\/api\/?$/, '')
  );
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [cart, setCart] = useState<{ [sku: string]: CartItem }>({});
  const [showCheckout, setShowCheckout] = useState(false);
  const [orderNotes, setOrderNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const [baseUrl, data] = await Promise.all([
        getApiBaseUrl(),
        ProductAPI.getAll(),
      ]);
      setServerOrigin(baseUrl.replace(/\/api\/?$/, ''));
      setFailedImages({});
      setProducts((data || []).filter((p) => p.isActive !== false));
    } catch {
      Alert.alert('Error', 'Unable to fetch wholesale catalog');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const updateCartQty = (
    product: Product,
    sku: string,
    packSize: string,
    price: number,
    delta: number
  ) => {
    Haptics.selectionAsync();
    setCart((prev) => {
      const existing = prev[sku];
      const newQty = (existing?.quantity || 0) + delta;

      if (newQty <= 0) {
        const next = { ...prev };
        delete next[sku];
        return next;
      }

      return {
        ...prev,
        [sku]: {
          product,
          sku,
          packSize,
          quantity: newQty,
          unitPrice: price,
        },
      };
    });
  };

  const cartList = Object.values(cart);
  const totalAmount = cartList.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  const totalItemsCount = cartList.reduce((sum, item) => sum + item.quantity, 0);

  const handlePlaceRequisition = async () => {
    if (cartList.length === 0) return;
    setSubmitting(true);
    try {
      await DistributorAPI.createOrder({
        distributor_id: user?.id,
        distributor_name: user?.name || 'Distributor',
        distributor_company: user?.organization || 'Partner Firm',
        distributor_phone: user?.phone || '9853675971',
        distributor_email: user?.email,
        order_notes: orderNotes,
        items: cartList.map((item) => ({
          product_id: item.product.id,
          sku: item.sku,
          product_name: item.product.name,
          pack_size: item.packSize,
          quantity: item.quantity,
          unit_price: item.unitPrice,
        })),
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert(
        'Requisition Placed',
        'Your B2B order has been submitted for approval.',
        [
          {
            text: 'OK',
            onPress: () => {
              setCart({});
              setShowCheckout(false);
              setOrderNotes('');
            },
          },
        ]
      );
    } catch (err: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Submission Failed', err.response?.data?.message || err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.accent} />
        <Text style={styles.loadingText}>Loading Catalog...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={products}
        keyExtractor={(item) => String(item.id)}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.listContent,
          totalItemsCount > 0 && { paddingBottom: 92 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadProducts(true)}
            tintColor={Colors.accent}
          />
        }
        renderItem={({ item }) => {
          const variants =
            item.packVariants && item.packVariants.length > 0
              ? item.packVariants
              : [
                  {
                    sku: `SKU-${item.id}`,
                    size: item.capacity || 'Standard',
                    distributorPrice: item.distributorPrice || item.mrp || 0,
                    mrp: item.mrp || 0,
                    gstRate: item.gstRate || 18,
                    isGstInclusive: item.isGstInclusive,
                  },
                ];

          const imgKey = String(item.id);
          const imageSource = getProductImageSource(item.imageUrl, serverOrigin);
          const showPlaceholder = !imageSource || failedImages[imgKey];

          return (
            <View style={[styles.productCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              {/* Clean Header */}
              <View style={styles.cardHeader}>
                <View style={styles.thumbBox}>
                  {showPlaceholder ? (
                    <Ionicons name="cube-outline" size={28} color={Colors.textMuted} />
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

                <View style={{ flex: 1, gap: 4 }}>
                  <View style={styles.categoryPill}>
                    <Text style={styles.categoryText}>
                      {(item.category || 'DEF').toUpperCase()}
                    </Text>
                  </View>
                  <Text style={[styles.productName, { color: colors.text }]} numberOfLines={2}>
                    {item.name}
                  </Text>
                </View>
              </View>

              {/* Minimal Variant Rows */}
              <View style={styles.variantsList}>
                {variants.map((v) => {
                  const qty = cart[v.sku]?.quantity || 0;
                  const price = v.distributorPrice > 0 ? v.distributorPrice : v.mrp;

                  return (
                    <View
                      key={v.sku}
                      style={[
                        styles.variantRow,
                        { backgroundColor: colors.background, borderColor: colors.border },
                        qty > 0 && { backgroundColor: colors.accentLight, borderColor: colors.accent },
                      ]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.variantSize, { color: colors.text }]}>{v.size}</Text>
                        <View style={styles.priceLine}>
                          <Text style={[styles.wholesalePrice, { color: colors.primary }]}>
                            ₹{price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </Text>
                          {v.mrp > price && (
                            <Text style={styles.mrpText}>
                              ₹{v.mrp.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                            </Text>
                          )}
                        </View>
                      </View>

                      {qty === 0 ? (
                        <TouchableOpacity
                          style={styles.addBtn}
                          onPress={() => updateCartQty(item, v.sku, v.size, price, 1)}
                          activeOpacity={0.8}
                        >
                          <Ionicons name="add" size={16} color={Colors.accent} />
                          <Text style={styles.addBtnText}>Add</Text>
                        </TouchableOpacity>
                      ) : (
                        <View style={styles.stepper}>
                          <TouchableOpacity
                            style={styles.stepBtn}
                            onPress={() => updateCartQty(item, v.sku, v.size, price, -1)}
                          >
                            <Ionicons name="remove" size={15} color={Colors.primary} />
                          </TouchableOpacity>
                          <Text style={styles.stepQty}>{qty}</Text>
                          <TouchableOpacity
                            style={[styles.stepBtn, styles.stepBtnAdd]}
                            onPress={() => updateCartQty(item, v.sku, v.size, price, 1)}
                          >
                            <Ionicons name="add" size={15} color="#FFFFFF" />
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            </View>
          );
        }}
      />

      {/* Sticky Bottom Checkout Bar */}
      {totalItemsCount > 0 && (
        <View style={styles.checkoutBar}>
          <View>
            <Text style={styles.checkoutMeta}>
              {totalItemsCount} {totalItemsCount === 1 ? 'Pack' : 'Packs'}
            </Text>
            <Text style={styles.checkoutTotal}>
              ₹{totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.checkoutBtn}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowCheckout(true);
            }}
            activeOpacity={0.85}
          >
            <Text style={styles.checkoutBtnText}>Review Order</Text>
            <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      )}

      {/* Checkout Review Modal */}
      <Modal
        visible={showCheckout}
        animationType="slide"
        transparent
        onRequestClose={() => setShowCheckout(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior="padding"
        >
          <View
            style={[
              styles.modalSheet,
              { paddingBottom: Math.max(insets.bottom, 16) + 8 },
            ]}
          >
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Review Requisition</Text>
              <TouchableOpacity onPress={() => setShowCheckout(false)}>
                <Ionicons name="close" size={24} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={{ maxHeight: 280, flexShrink: 1, marginVertical: 10 }}
              keyboardShouldPersistTaps="handled"
            >
              {cartList.map((item) => (
                <View key={item.sku} style={styles.sheetItemRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.sheetItemName}>{item.product.name}</Text>
                    <Text style={styles.sheetItemSub}>
                      {item.packSize} • {item.quantity} × ₹{item.unitPrice.toFixed(2)}
                    </Text>
                  </View>
                  <Text style={styles.sheetItemTotal}>
                    ₹{(item.quantity * item.unitPrice).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </Text>
                </View>
              ))}
            </ScrollView>

            <TextInput
              style={styles.notesInput}
              placeholder="Delivery notes (Optional)"
              placeholderTextColor={Colors.textMuted}
              value={orderNotes}
              onChangeText={setOrderNotes}
              multiline
            />

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Estimated Total</Text>
              <Text style={styles.totalValue}>
                ₹{totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.submitOrderBtn, submitting && { opacity: 0.7 }]}
              onPress={handlePlaceRequisition}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitOrderText}>Submit Requisition</Text>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
    gap: 14,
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
  productCard: {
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
    alignItems: 'center',
    gap: 12,
  },
  thumbBox: {
    width: 72,
    height: 72,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
  },
  thumb: {
    width: '100%',
    height: '100%',
  },
  categoryPill: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.accentLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  categoryText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.accent,
  },
  productName: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
    lineHeight: 20,
  },
  variantsList: {
    gap: 8,
  },
  variantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.background,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  variantRowActive: {
    backgroundColor: Colors.accentLight,
    borderColor: Colors.accent,
  },
  variantSize: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  priceLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  wholesalePrice: {
    fontSize: 14,
    fontWeight: '900',
    color: Colors.primary,
  },
  mrpText: {
    fontSize: 11,
    color: Colors.textMuted,
    textDecorationLine: 'line-through',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.accent,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
  },
  addBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.accent,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepBtn: {
    width: 28,
    height: 28,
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
    minWidth: 18,
    textAlign: 'center',
  },
  checkoutBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#06142F',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(56, 189, 248, 0.16)',
  },
  checkoutMeta: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '600',
  },
  checkoutTotal: {
    fontSize: 19,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  checkoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.accent,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 22,
  },
  checkoutBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '92%',
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text,
  },
  sheetItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  sheetItemName: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  sheetItemSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  sheetItemTotal: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.primary,
  },
  notesInput: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    padding: 12,
    fontSize: 13,
    color: Colors.text,
    minHeight: 60,
    marginTop: 6,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 14,
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  totalValue: {
    fontSize: 19,
    fontWeight: '900',
    color: Colors.primary,
  },
  submitOrderBtn: {
    backgroundColor: Colors.accent,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  submitOrderText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
});
