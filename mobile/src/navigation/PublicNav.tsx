import React, { useState } from 'react';
import {
  View,
  TouchableOpacity,
  Text,
  StyleSheet,
  Platform,
  StatusBar,
} from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { Logo } from '../components/Logo';
import { PublicHomeScreen } from '../screens/public/PublicHomeScreen';
import { PublicProductsScreen } from '../screens/public/PublicProductsScreen';
import { PublicContactScreen } from '../screens/public/PublicContactScreen';

const Tab = createBottomTabNavigator();

interface PublicNavProps {
  onLoginPress: () => void;
}

const PublicTopBar: React.FC<{ onLoginPress: () => void }> = ({ onLoginPress }) => {
  const insets = useSafeAreaInsets();
  const { isDark, toggleTheme, colors } = useTheme();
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

        <View style={styles.rightActions}>
          <TouchableOpacity
            style={styles.themeBtn}
            onPress={toggleTheme}
            activeOpacity={0.8}
            accessibilityLabel={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            <Ionicons
              name={isDark ? 'sunny-outline' : 'moon-outline'}
              size={17}
              color={isDark ? '#FBBF24' : '#7DD3FC'}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.loginBtn, { backgroundColor: colors.accent }]}
            onPress={onLoginPress}
            activeOpacity={0.82}
          >
            <Ionicons name="person-circle-outline" size={17} color="#FFFFFF" />
            <Text style={styles.loginBtnText}>Login</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

export const PublicNav: React.FC<PublicNavProps> = ({ onLoginPress }) => {
  const [selectedProduct, setSelectedProduct] = useState<string | undefined>(undefined);
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const bottomInset = Platform.OS === 'android' ? Math.max(insets.bottom, 12) : Math.max(insets.bottom, 8);

  return (
    <Tab.Navigator
      screenOptions={{
        header: () => <PublicTopBar onLoginPress={onLoginPress} />,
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
        name="Home"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name={focused ? 'home' : 'home-outline'} size={size} color={color} />
          ),
        }}
      >
        {({ navigation }) => (
          <PublicHomeScreen
            onLoginPress={onLoginPress}
            onNavigateTab={(tab, params) => {
              if (params?.selectedProduct) {
                setSelectedProduct(params.selectedProduct);
              }
              navigation.navigate(tab);
            }}
          />
        )}
      </Tab.Screen>

      <Tab.Screen
        name="Products"
        options={{
          title: 'Products',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name={focused ? 'cube' : 'cube-outline'} size={size} color={color} />
          ),
        }}
      >
        {({ navigation }) => (
          <PublicProductsScreen
            onLoginPress={onLoginPress}
            onEnquireProduct={(productName) => {
              setSelectedProduct(productName);
              navigation.navigate('ContactUs');
            }}
          />
        )}
      </Tab.Screen>

      <Tab.Screen
        name="ContactUs"
        options={{
          title: 'Contact Us',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name={focused ? 'mail' : 'mail-outline'} size={size} color={color} />
          ),
        }}
      >
        {() => <PublicContactScreen preselectedProduct={selectedProduct} />}
      </Tab.Screen>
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
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  themeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0066FF',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  loginBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
