import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { Colors } from '../../theme/colors';

export const VendorProfileScreen: React.FC = () => {
  const { user, logout } = useAuth();
  const { colors } = useTheme();

  const handleLogout = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => logout() },
    ]);
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Hero Profile Card */}
      <View style={styles.heroCard}>
        <View style={styles.avatar}>
          <Ionicons name="storefront" size={28} color="#FFFFFF" />
        </View>
        <Text style={styles.name}>{user?.name || 'Vendor'}</Text>
        <Text style={styles.subtext}>{user?.organization || 'Authorized Vendor'}</Text>
        <View style={styles.activeBadge}>
          <Ionicons name="shield-checkmark" size={13} color="#34D399" />
          <Text style={styles.activeText}>Approved Vendor Account</Text>
        </View>
      </View>

      {/* Account Details Card */}
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.accent }]}>Vendor Credentials</Text>

        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Vendor Name</Text>
          <Text style={[styles.val, { color: colors.text }]}>{user?.name || '—'}</Text>
        </View>
        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Business / Shop</Text>
          <Text style={[styles.val, { color: colors.text }]}>{user?.organization || '—'}</Text>
        </View>
        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Email Address</Text>
          <Text style={[styles.val, { color: colors.text }]}>{user?.email || '—'}</Text>
        </View>
        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Phone</Text>
          <Text style={[styles.val, { color: colors.text }]}>{user?.phone || '—'}</Text>
        </View>
        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Portal Access</Text>
          <Text style={[styles.val, { color: colors.accent }]}>Purchase & Sales Entry</Text>
        </View>
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.85}>
        <Ionicons name="log-out-outline" size={18} color={Colors.danger} />
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, gap: 16, paddingBottom: 36 },
  heroCard: {
    backgroundColor: '#0A2540',
    borderRadius: 16,
    padding: 22,
    alignItems: 'center',
    gap: 6,
  },
  avatar: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: 'rgba(2, 132, 199, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  name: { color: '#FFFFFF', fontSize: 19, fontWeight: '800' },
  subtext: { color: '#94A3B8', fontSize: 13 },
  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    marginTop: 4,
  },
  activeText: { color: '#34D399', fontSize: 11, fontWeight: '700' },
  card: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    gap: 10,
  },
  sectionTitle: { fontSize: 13, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.4 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 2,
  },
  label: { fontSize: 13, fontWeight: '600' },
  val: { fontSize: 13, fontWeight: '700', maxWidth: '60%', textAlign: 'right' },
  divider: { height: 1 },
  logoutBtn: {
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.35)',
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
    borderRadius: 12,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logoutText: { color: Colors.danger, fontSize: 15, fontWeight: '800' },
});
