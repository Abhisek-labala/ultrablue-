import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { useTheme } from '../../context/ThemeContext';
import { ProductAPI, Product } from '../../api';
import { getApiBaseUrl, DEFAULT_API_URL } from '../../config/constants';
import { getProductImageSource } from '../../utils/productImage';
import { PrivacyPolicyModal } from '../../components/PrivacyPolicyModal';

interface PublicProductsScreenProps {
  onEnquireProduct: (productName: string) => void;
  onLoginPress: () => void;
}

export const PublicProductsScreen: React.FC<PublicProductsScreenProps> = ({
  onEnquireProduct,
}) => {
  const { colors } = useTheme();
  const [products, setProducts] = useState<Product[]>([]);
  const [serverOrigin, setServerOrigin] = useState<string>(
    DEFAULT_API_URL.replace(/\/api\/?$/, '')
  );
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPrivacy, setShowPrivacy] = useState(false);

  const loadProducts = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const [baseUrl, data] = await Promise.all([
        getApiBaseUrl(),
        ProductAPI.getAll(),
      ]);
      setServerOrigin(baseUrl.replace(/\/api\/?$/, ''));
      setFailedImages({});
      setProducts((data || []).filter((p) => p.isActive !== false));
    } catch {
      setError('Unable to load products. Pull down or tap retry.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  if (loading) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <Ionicons name="cloud-offline-outline" size={40} color={colors.textMuted} />
        <Text style={[styles.errorText, { color: colors.textSecondary }]}>{error}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={() => loadProducts()}>
          <Text style={styles.retryBtnText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList
        style={[styles.container, { backgroundColor: colors.background }]}
        data={products}
      keyExtractor={(item) => String(item.id)}
      contentContainerStyle={styles.list}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadProducts(true)}
          tintColor={Colors.accent}
        />
      }
      ListEmptyComponent={
        <View style={styles.centered}>
          <Ionicons name="cube-outline" size={40} color={Colors.textMuted} />
          <Text style={styles.errorText}>No products available.</Text>
        </View>
      }
      renderItem={({ item }) => {
        const key = String(item.id);
        const imageSource = getProductImageSource(item.imageUrl, serverOrigin);
        const showPlaceholder = !imageSource || failedImages[key];

        return (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {/* Product Image */}
            <View style={[styles.imageFrame, { backgroundColor: colors.background }]}>
              {showPlaceholder ? (
                <View style={styles.placeholder}>
                  <Ionicons name="cube-outline" size={42} color={colors.textMuted} />
                </View>
              ) : (
                <Image
                  source={imageSource}
                  style={styles.image}
                  resizeMode="contain"
                  onError={() =>
                    setFailedImages((prev) => ({ ...prev, [key]: true }))
                  }
                />
              )}

              <View style={styles.categoryPill}>
                <Text style={styles.categoryText}>
                  {(item.category || 'DEF').toUpperCase()}
                </Text>
              </View>
            </View>

            {/* Product Details */}
            <View style={styles.body}>
              <View style={styles.titleRow}>
                <Text style={[styles.name, { color: colors.text }]} numberOfLines={2}>
                  {item.name}
                </Text>
                {!!item.capacity && (
                  <View style={[styles.capacityPill, { backgroundColor: colors.accentLight }]}>
                    <Text style={[styles.capacityText, { color: colors.accent }]}>{item.capacity}</Text>
                  </View>
                )}
              </View>

              {!!(item.bestFor || item.description) && (
                <Text style={[styles.desc, { color: colors.textSecondary }]} numberOfLines={2}>
                  {item.bestFor || item.description}
                </Text>
              )}

              <View style={[styles.footerRow, { borderTopColor: colors.border }]}>
                <View>
                  <Text style={[styles.priceLabel, { color: colors.textMuted }]}>MRP</Text>
                  <Text style={[styles.price, { color: colors.primary }]}>
                    ₹{Number(item.mrp || 0).toLocaleString('en-IN')}
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.enquireBtn}
                  onPress={() => onEnquireProduct(item.name)}
                >
                  <Text style={styles.enquireText}>Get Quote</Text>
                  <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        );
      }}
      ListFooterComponent={
        <TouchableOpacity
          onPress={() => setShowPrivacy(true)}
          style={{ alignSelf: 'center', paddingVertical: 12 }}
        >
          <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '600', textDecorationLine: 'underline' }}>
            Privacy Policy
          </Text>
        </TouchableOpacity>
      }
    />
    <PrivacyPolicyModal visible={showPrivacy} onClose={() => setShowPrivacy(false)} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  list: {
    padding: 16,
    gap: 16,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: Colors.background,
    gap: 12,
  },
  errorText: {
    color: Colors.textSecondary,
    fontSize: 14,
    textAlign: 'center',
  },
  retryBtn: {
    backgroundColor: Colors.accent,
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  imageFrame: {
    height: 170,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 14,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryPill: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: 'rgba(10, 37, 64, 0.85)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  categoryText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  body: {
    padding: 16,
    gap: 8,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  name: {
    flex: 1,
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
    lineHeight: 22,
  },
  capacityPill: {
    backgroundColor: Colors.accentLight,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  capacityText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.accent,
  },
  desc: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  priceLabel: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  price: {
    fontSize: 19,
    fontWeight: '900',
    color: Colors.primary,
  },
  enquireBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.accent,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 22,
  },
  enquireText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
