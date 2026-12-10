import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { Colors } from '../../theme/colors';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

export const OperatorProfileScreen = () => {
  const { user, logout } = useAuth();
  const { colors } = useTheme();

  const handleLogout = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert('Sign Out', 'Sign out of active POS terminal?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: logout },
    ]);
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Clean Hero Profile Card */}
      <View style={styles.heroCard}>
        <View style={styles.avatar}>
          <Ionicons name="person" size={28} color="#FFFFFF" />
        </View>
        <Text style={styles.name}>{user?.name || 'Forecourt Operator'}</Text>
        <Text style={styles.subtext}>Sales & POS Operator</Text>
        <View style={styles.activeBadge}>
          <Ionicons name="shield-checkmark" size={13} color="#34D399" />
          <Text style={styles.activeText}>Active Shift Duty</Text>
        </View>
      </View>

      {/* Operator Details Card */}
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.primary }]}>Terminal Credentials</Text>

        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Operator Name</Text>
          <Text style={[styles.val, { color: colors.text }]}>{user?.name || '—'}</Text>
        </View>
        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Email Address</Text>
          <Text style={[styles.val, { color: colors.text }]}>{user?.email || '—'}</Text>
        </View>
        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Assigned Depot</Text>
          <Text style={[styles.val, { color: colors.accent }]}>
            {user?.organization || 'Central Plant Depot'}
          </Text>
        </View>
        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Role</Text>
          <Text style={[styles.val, { color: colors.text }]}>POS Sales Operator</Text>
        </View>
      </View>

      {/* Sign Out Button */}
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
  name: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  subtext: {
    fontSize: 13,
    color: '#94A3B8',
  },
  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 4,
  },
  activeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#34D399',
  },
  card: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 8,
  },
  row: {
    paddingVertical: 10,
    gap: 2,
  },
  divider: {
    height: 1,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
  },
  val: {
    fontSize: 14,
    fontWeight: '700',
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
