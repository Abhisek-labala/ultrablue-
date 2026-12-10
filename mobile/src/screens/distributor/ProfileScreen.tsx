import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { DistributorAPI } from '../../api';
import { Colors } from '../../theme/colors';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

export const DistributorProfileScreen = () => {
  const { user, logout } = useAuth();
  const { colors } = useTheme();
  const [profile, setProfile] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadProfile = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const lookupId = user?.id || user?.phone || user?.email;
      if (lookupId) {
        const res = await DistributorAPI.getCreditLedger(lookupId);
        const dist = res?.distributor || res?.data?.distributor || res?.data || null;
        if (dist) setProfile(dist);
      }
    } catch {
      // Fall back cleanly to auth user metadata
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleLogout = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert('Sign Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: logout },
    ]);
  };

  const companyName = profile?.company_name || user?.organization || 'Distributor Firm';
  const contactName = profile?.contact_person || user?.name || 'Authorized Partner';
  const phone = profile?.phone || user?.phone || '—';
  const email = profile?.email || user?.email || '—';
  const gstin = profile?.gstin || '—';
  const region = [profile?.city, profile?.state].filter(Boolean).join(', ') || 'Odisha';
  const creditLimit = parseFloat(String(profile?.credit_limit ?? 0)) || 0;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadProfile(true)}
          tintColor={Colors.accent}
        />
      }
    >
      {/* Clean Profile Hero */}
      <View style={styles.heroCard}>
        <View style={styles.avatar}>
          <Ionicons name="business" size={28} color="#FFFFFF" />
        </View>
        <Text style={styles.orgName}>{companyName}</Text>
        <Text style={styles.contactName}>{contactName}</Text>
        <View style={styles.verifiedBadge}>
          <Ionicons name="shield-checkmark" size={13} color="#34D399" />
          <Text style={styles.verifiedText}>Verified B2B Distributor</Text>
        </View>
      </View>

      {/* Commercial & KYC Details (Matching Web) */}
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.primary }]}>Commercial Credentials</Text>

        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Company / Firm Name</Text>
          <Text style={[styles.val, { color: colors.text }]}>{companyName}</Text>
        </View>
        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>GSTIN Number</Text>
          <Text style={[styles.val, styles.mono, { color: colors.text }]}>{gstin}</Text>
        </View>
        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Primary Contact</Text>
          <Text style={[styles.val, { color: colors.text }]}>{contactName}</Text>
        </View>
        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Contact Phone</Text>
          <Text style={[styles.val, { color: colors.text }]}>{phone}</Text>
        </View>
        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Email</Text>
          <Text style={[styles.val, { color: colors.text }]}>{email}</Text>
        </View>
        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Authorized Region</Text>
          <Text style={[styles.val, { color: colors.text }]}>{region}</Text>
        </View>
        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Revolving Credit Term</Text>
          <Text style={[styles.val, { color: colors.accent }]}>
            ₹{creditLimit.toLocaleString('en-IN', { maximumFractionDigits: 0 })} (30 Days)
          </Text>
        </View>
      </View>

      {/* Sign Out */}
      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.85}>
        <Ionicons name="log-out-outline" size={18} color={Colors.danger} />
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>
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
    gap: 16,
  },
  heroCard: {
    backgroundColor: Colors.primaryDark,
    borderRadius: 18,
    padding: 22,
    alignItems: 'center',
    gap: 6,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  orgName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  contactName: {
    fontSize: 13,
    color: '#94A3B8',
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 4,
  },
  verifiedText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#34D399',
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.primary,
    marginBottom: 8,
  },
  row: {
    paddingVertical: 10,
    gap: 2,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
  },
  label: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  val: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  mono: {
    letterSpacing: 0.5,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.dangerLight,
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    paddingVertical: 14,
  },
  logoutText: {
    color: Colors.danger,
    fontSize: 14,
    fontWeight: '800',
  },
});
