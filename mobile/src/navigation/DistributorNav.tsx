import React from 'react';
import { View, TouchableOpacity, StyleSheet, Platform, StatusBar } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { DistributorDashboardScreen } from '../screens/distributor/DashboardScreen';
import { DistributorCatalogScreen } from '../screens/distributor/CatalogScreen';
import { DistributorOrdersScreen } from '../screens/distributor/OrdersScreen';
import { DistributorLedgerScreen } from '../screens/distributor/LedgerScreen';
import { DistributorProfileScreen } from '../screens/distributor/ProfileScreen';
import { useTheme } from '../context/ThemeContext';
import { Logo } from '../components/Logo';

const Tab = createBottomTabNavigator();

const DistributorTopBar: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { isDark, toggleTheme } = useTheme();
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

        <TouchableOpacity
          style={styles.themeBtn}
          onPress={toggleTheme}
          activeOpacity={0.8}
          accessibilityLabel={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          <Ionicons
            name={isDark ? 'sunny-outline' : 'moon-outline'}
            size={18}
            color={isDark ? '#FBBF24' : '#7DD3FC'}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
};

export const DistributorNav = () => {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const bottomInset = Platform.OS === 'android' ? Math.max(insets.bottom, 12) : Math.max(insets.bottom, 8);

  return (
    <Tab.Navigator
      screenOptions={{
        header: () => <DistributorTopBar />,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarAllowFontScaling: false,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 60 + bottomInset,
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
        name="Dashboard"
        component={DistributorDashboardScreen}
        options={{
          title: 'Overview',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name={focused ? 'grid' : 'grid-outline'} size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Catalog"
        component={DistributorCatalogScreen}
        options={{
          title: 'Catalog',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name={focused ? 'cart' : 'cart-outline'} size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Orders"
        component={DistributorOrdersScreen}
        options={{
          title: 'Requisitions',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name={focused ? 'time' : 'time-outline'} size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Ledger"
        component={DistributorLedgerScreen}
        options={{
          title: 'Ledger',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name={focused ? 'receipt' : 'receipt-outline'} size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={DistributorProfileScreen}
        options={{
          title: 'Account',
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
  themeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
