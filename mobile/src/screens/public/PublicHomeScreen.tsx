import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../theme/colors';
import { useTheme } from '../../context/ThemeContext';
import { ProductAPI, Product } from '../../api';
import { COMPANY_INFO } from '../../config/companyInfo';
import { getApiBaseUrl, DEFAULT_API_URL } from '../../config/constants';
import { getProductImageSource } from '../../utils/productImage';
import { PrivacyPolicyModal } from '../../components/PrivacyPolicyModal';

interface PublicHomeScreenProps {
  onNavigateTab: (tab: 'Products' | 'ContactUs', params?: { selectedProduct?: string }) => void;
  onLoginPress: () => void;
}

export const PublicHomeScreen: React.FC<PublicHomeScreenProps> = ({
  onNavigateTab,
}) => {
  const { colors } = useTheme();
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [serverOrigin, setServerOrigin] = useState<string>(
    DEFAULT_API_URL.replace(/\/api\/?$/, '')
  );
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [showPrivacy, setShowPrivacy] = useState(false);

  useEffect(() => {
    Promise.all([getApiBaseUrl(), ProductAPI.getAll()])
      .then(([baseUrl, data]) => {
        setServerOrigin(baseUrl.replace(/\/api\/?$/, ''));
        setFeaturedProducts((data || []).filter((p) => p.isActive !== false).slice(0, 4));
      })
      .catch(() => {});
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
      {/* Minimal Hero */}
      <View style={styles.hero}>
        <Text style={styles.heroTitle}>Pure DEF for Modern Fleets</Text>
        <Text style={styles.heroSubtitle}>
          ISO 22241 certified 32.5% AUS 32 by {COMPANY_INFO.manufacturer}.
        </Text>

        <View style={styles.heroActions}>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => onNavigateTab('Products')}
            activeOpacity={0.85}
          >
            <Text style={styles.primaryBtnText}>Products</Text>
            <Ionicons name="arrow-forward" size={15} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={() => onNavigateTab('ContactUs')}
            activeOpacity={0.85}
          >
            <Text style={styles.secondaryBtnText}>Contact Us</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Minimal Highlights */}
      <View style={styles.pillarsRow}>
        <View style={[styles.pillar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Ionicons name="shield-checkmark-outline" size={18} color={colors.accent} />
          <Text style={[styles.pillarText, { color: colors.text }]}>BIS Certified</Text>
        </View>
        <View style={[styles.pillar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Ionicons name="water-outline" size={18} color={colors.accent} />
          <Text style={[styles.pillarText, { color: colors.text }]}>Lab Tested</Text>
        </View>
        <View style={[styles.pillar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Ionicons name="flash-outline" size={18} color={colors.accent} />
          <Text style={[styles.pillarText, { color: colors.text }]}>24/7 Dispatch</Text>
        </View>
      </View>

      {/* Featured Products */}
      {featuredProducts.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Products</Text>
            <TouchableOpacity onPress={() => onNavigateTab('Products')}>
              <Text style={[styles.seeAll, { color: colors.accent }]}>View all</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.carousel}
          >
            {featuredProducts.map((item) => {
              const key = String(item.id);
              const imageSource = getProductImageSource(item.imageUrl, serverOrigin);
              const showPlaceholder = !imageSource || failedImages[key];

              return (
                <TouchableOpacity
                  key={key}
                  style={[styles.productCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  onPress={() => onNavigateTab('ContactUs', { selectedProduct: item.name })}
                  activeOpacity={0.85}
                >
                  <View style={[styles.imageBox, { backgroundColor: colors.background }]}>
                    {showPlaceholder ? (
                      <Ionicons name="cube-outline" size={28} color={colors.textMuted} />
                    ) : (
                      <Image
                        source={imageSource}
                        style={styles.productImage}
                        resizeMode="contain"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [key]: true }))
                        }
                      />
                    )}
                  </View>
                  <Text style={[styles.productName, { color: colors.text }]} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={[styles.productPrice, { color: colors.primary }]}>
                    ₹{Number(item.mrp || 0).toLocaleString('en-IN')}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Minimal Contact Bar */}
      <View style={[styles.contactBar, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.contactTitle, { color: colors.text }]}>Need bulk pricing?</Text>
          <Text style={[styles.contactSub, { color: colors.textSecondary }]}>{COMPANY_INFO.salesHotline}</Text>
        </View>

        <TouchableOpacity
          style={[styles.callIconBtn, { backgroundColor: colors.background, borderColor: colors.border }]}
          onPress={() =>
            Linking.openURL(`tel:${COMPANY_INFO.salesHotline.replace(/\s+/g, '')}`)
          }
        >
          <Ionicons name="call-outline" size={18} color={colors.primary} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.quoteBtn}
          onPress={() => onNavigateTab('ContactUs')}
        >
          <Text style={styles.quoteBtnText}>Get Quote</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        onPress={() => setShowPrivacy(true)}
        style={{ alignSelf: 'center', paddingVertical: 6 }}
      >
        <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '600', textDecorationLine: 'underline' }}>
          Privacy Policy
        </Text>
      </TouchableOpacity>
    </ScrollView>

    <PrivacyPolicyModal visible={showPrivacy} onClose={() => setShowPrivacy(false)} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: 18,
    paddingBottom: 32,
    gap: 20,
  },
  hero: {
    backgroundColor: Colors.primaryDark,
    borderRadius: 22,
    padding: 24,
    gap: 10,
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 30,
  },
  heroSubtitle: {
    fontSize: 13,
    color: '#94A3B8',
    lineHeight: 19,
  },
  heroActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.accent,
    paddingVertical: 12,
    borderRadius: 24,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  secondaryBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingVertical: 12,
    borderRadius: 24,
  },
  secondaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  pillarsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  pillar: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pillarText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.text,
  },
  section: {
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  seeAll: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.accent,
  },
  carousel: {
    gap: 12,
  },
  productCard: {
    width: 152,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 6,
  },
  imageBox: {
    height: 92,
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
    marginBottom: 2,
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  productName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  productPrice: {
    fontSize: 14,
    fontWeight: '900',
    color: Colors.primary,
  },
  contactBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  contactTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
  },
  contactSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  callIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quoteBtn: {
    backgroundColor: Colors.accent,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
  },
  quoteBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
