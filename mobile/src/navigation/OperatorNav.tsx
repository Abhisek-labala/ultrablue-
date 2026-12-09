import React from 'react';
import { View, Text, StyleSheet, Platform, StatusBar } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { PosBillingScreen } from '../screens/operator/PosBillingScreen';
import { StockCheckScreen } from '../screens/operator/StockCheckScreen';
import { SalesHistoryScreen } from '../screens/operator/SalesHistoryScreen';
import { ShiftSummaryScreen } from '../screens/operator/ShiftSummaryScreen';
import { OperatorProfileScreen } from '../screens/operator/OperatorProfileScreen';
import { Colors } from '../theme/colors';
import { Logo } from '../components/Logo';

const Tab = createBottomTabNavigator();

const OperatorTopBar: React.FC = () => {
  const insets = useSafeAreaInsets();
  const topInset =
    Platform.OS === 'android'
      ? Math.max(insets.top, StatusBar.currentHeight || 0, 12)
      : Math.max(insets.top, 12);

  return (
    <View style={[styles.topBar, { paddingTop: topInset + 6 }]}>
      <View style={styles.topBarInner}>
        <View style={styles.logoWrap}>
          <Logo size="small" style={styles.logo} />
        </View>

        <View style={styles.badge}>
          <Ionicons name="flash" size={13} color="#38BDF8" />
          <Text style={styles.badgeText}>POS</Text>
        </View>
      </View>
    </View>
  );
};

export const OperatorNav = () => {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, 8);

  return (
    <Tab.Navigator
      screenOptions={{
        header: () => <OperatorTopBar />,
        tabBarActiveTintColor: Colors.accent,
        tabBarInactiveTintColor: Colors.textSecondary,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: Colors.border,
          borderTopWidth: 1,
          height: 54 + bottomInset,
          paddingBottom: bottomInset,
          paddingTop: 6,
          elevation: 8,
          shadowColor: '#0F172A',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.05,
          shadowRadius: 8,
        },
      }}
    >
      <Tab.Screen
        name="POS"
        component={PosBillingScreen}
        options={{
          title: 'POS Billing',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name={focused ? 'flash' : 'flash-outline'} size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Stock"
        component={StockCheckScreen}
        options={{
          title: 'Stock',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name={focused ? 'cube' : 'cube-outline'} size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="History"
        component={SalesHistoryScreen}
        options={{
          title: 'Sales Slips',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name={focused ? 'newspaper' : 'newspaper-outline'} size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Shift"
        component={ShiftSummaryScreen}
        options={{
          title: 'Shift Close',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name={focused ? 'pie-chart' : 'pie-chart-outline'} size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={OperatorProfileScreen}
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name={focused ? 'person' : 'person-outline'} size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  topBar: {
    backgroundColor: '#06142F',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(56, 189, 248, 0.16)',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 5,
  },
  topBarInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 38,
    gap: 12,
  },
  logoWrap: {
    flexShrink: 1,
    maxWidth: '60%',
  },
  logo: {
    alignItems: 'flex-start',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(56, 189, 248, 0.14)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.25)',
  },
  badgeText: {
    color: '#7DD3FC',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});
