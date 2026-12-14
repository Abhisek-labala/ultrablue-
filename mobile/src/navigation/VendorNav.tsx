import React from 'react';
import { View, TouchableOpacity, StyleSheet, Platform, StatusBar } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { Logo } from '../components/Logo';
import { VendorEntryScreen } from '../screens/vendor/VendorEntryScreen';
import { VendorHistoryScreen } from '../screens/vendor/VendorHistoryScreen';
import { VendorProfileScreen } from '../screens/vendor/VendorProfileScreen';

const Tab = createBottomTabNavigator();

const VendorTopBar: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { isDark, toggleTheme } = useTheme();
  const topInset =
    Platform.OS === 'android'
      ? Math.max(insets.top, StatusBar.currentHeight || 0, 12)
      : Math.max(insets.top, 12);

  return (
    <View style={[styles.topBar, { paddingTop: topInset + 6 }]}>
      <View style={styles.topBarInner}>
        <Logo size="small" style={styles.logo} />
        <TouchableOpacity style={styles.themeBtn} onPress={toggleTheme} activeOpacity={0.8}>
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

const PurchaseTab = () => <VendorEntryScreen mode="purchase" />;
const SalesTab = () => <VendorEntryScreen mode="sales" />;

export const VendorNav = () => {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const bottomInset = Platform.OS === 'android' ? Math.max(insets.bottom, 12) : Math.max(insets.bottom, 8);

  return (
    <Tab.Navigator
      screenOptions={{
        header: () => <VendorTopBar />,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarAllowFontScaling: false,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 60 + bottomInset,
          paddingBottom: bottomInset,
          paddingTop: 6,
        },
      }}
    >
      <Tab.Screen
        name="Purchase"
        component={PurchaseTab}
        options={{
          title: 'Purchase',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name={focused ? 'cube' : 'cube-outline'} size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Sales"
        component={SalesTab}
        options={{
          title: 'Sales',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name={focused ? 'cart' : 'cart-outline'} size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="History"
        component={VendorHistoryScreen}
        options={{
          title: 'History',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name={focused ? 'receipt' : 'receipt-outline'} size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={VendorProfileScreen}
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
    backgroundColor: '#040D1E',
    paddingHorizontal: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#13274F',
  },
  topBarInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logo: {
    transform: [{ scale: 0.9 }],
  },
  themeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
