import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Modal,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { AuthAPI } from '../../api';
import { Colors } from '../../theme/colors';
import { Logo } from '../../components/Logo';
import { PrivacyPolicyModal } from '../../components/PrivacyPolicyModal';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface LoginScreenProps {
  onBack?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onBack }) => {
  const { login, serverUrl, setServerUrl, isLoading } = useAuth();
  const insets = useSafeAreaInsets();

  const [selectedRole, setSelectedRole] = useState<'operator' | 'distributor' | 'vendor'>('operator');
  const [showVendorRegister, setShowVendorRegister] = useState(false);
  const [regName, setRegName] = useState('');
  const [regBusiness, setRegBusiness] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regLoading, setRegLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfig, setShowConfig] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [tempUrl, setTempUrl] = useState(serverUrl);

  const roleMeta = {
    operator: {
      title: 'Sales & Plant POS Operator',
      subtitle: 'Real-time retail billing, thermal GST receipts, dispensing nozzle counter',
      icon: 'speedometer-outline' as const,
      demoEmail: 'operator@ultrablue.in',
    },
    distributor: {
      title: 'Wholesale B2B Distributor',
      subtitle: 'Wholesale requisitions, live B2B price lists, credit facility ledger',
      icon: 'briefcase-outline' as const,
      demoEmail: 'distributor@ultrablue.in',
    },
    vendor: {
      title: 'Authorized Vendor',
      subtitle: 'Record item purchase entries and direct customer sales entries',
      icon: 'storefront-outline' as const,
      demoEmail: 'vendor@ultrablue.in',
    },
  };

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Required Fields', 'Please enter your email and password / PIN.');
      return;
    }
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await login(email.trim(), password, selectedRole);
    } catch (err: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      if (err.message === 'Network Error' || !err.response) {
        Alert.alert(
          'Network Connection Error',
          `Cannot connect to:\n${serverUrl}\n\nPlease check:\n1. Your Laravel backend is running:\n   php artisan serve --host=0.0.0.0 --port=8000\n2. Your phone and PC are on the same Wi-Fi network.`,
          [
            { text: 'Configure URL', onPress: () => { setTempUrl(serverUrl); setShowConfig(true); } },
            { text: 'OK' },
          ]
        );
      } else {
        const msg = err.response?.data?.message || err.message || 'Login failed.';
        Alert.alert('Sign In Failed', msg);
      }
    }
  };

  const handleVendorRegister = async () => {
    if (!regName.trim() || !regBusiness.trim() || !regPhone.trim() || !regEmail.trim() || regPassword.length < 6) {
      Alert.alert('Required Fields', 'Please fill all fields (password must be at least 6 characters).');
      return;
    }
    try {
      setRegLoading(true);
      const res = await AuthAPI.register({
        fullName: regName.trim(),
        companyName: regBusiness.trim(),
        phone: regPhone.trim(),
        email: regEmail.trim(),
        password: regPassword,
        role: 'vendor',
      });
      setShowVendorRegister(false);
      setRegName('');
      setRegBusiness('');
      setRegPhone('');
      setRegEmail('');
      setRegPassword('');
      Alert.alert(
        'Registration Submitted',
        res?.message || 'Your Vendor account is pending Admin approval before you can sign in.'
      );
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Registration failed.';
      Alert.alert('Registration Error', msg);
    } finally {
      setRegLoading(false);
    }
  };

  const fillQuickDemo = (role: 'operator' | 'distributor' | 'vendor') => {
    Haptics.selectionAsync();
    setSelectedRole(role);
    setEmail(roleMeta[role].demoEmail);
    setPassword('password');
  };

  const handleSaveServerUrl = async () => {
    if (!tempUrl.trim()) return;
    await setServerUrl(tempUrl.trim());
    setShowConfig(false);
    Alert.alert('Updated', 'API Base URL updated successfully.');
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      {onBack && (
        <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
          <TouchableOpacity
            style={styles.backToSiteBtn}
            onPress={onBack}
            activeOpacity={0.75}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="arrow-back" size={16} color="#00C8F5" />
            <Text style={styles.backToSiteText}>Back to Website</Text>
          </TouchableOpacity>
        </View>
      )}
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          !onBack && { paddingTop: Math.max(insets.top, 20) + 20 },
          { paddingBottom: Math.max(insets.bottom, 20) + 20 }
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Brand Header with Web Logo */}
        <View style={styles.header}>
          <Logo size="medium" style={styles.logoWrapper} />
          <Text style={styles.portalTitle}>Portal Login</Text>
          <Text style={styles.portalSubtitle}>
            Industrial DEF Dispensing & Wholesale Terminal
          </Text>
        </View>

        {/* Role Tabs for Mobile (Sales Operator, Distributor, Vendor) */}
        <View style={styles.roleTabsContainer}>
          {(['operator', 'distributor', 'vendor'] as const).map((r) => {
            const isActive = selectedRole === r;
            const meta = roleMeta[r];
            return (
              <TouchableOpacity
                key={r}
                style={[styles.roleTab, isActive && styles.roleTabActive]}
                onPress={() => {
                  Haptics.selectionAsync();
                  setSelectedRole(r);
                }}
              >
                <Ionicons
                  name={meta.icon}
                  size={15}
                  color={isActive ? '#fff' : Colors.textSecondary}
                  style={{ marginRight: 4 }}
                />
                <Text style={[styles.roleTabText, isActive && styles.roleTabTextActive]}>
                  {r === 'operator' ? 'OPERATOR' : r === 'distributor' ? 'DISTRIBUTOR' : 'VENDOR'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Form Card */}
        <View style={styles.card}>
          <Text style={styles.inputLabel}>
            {selectedRole === 'operator' ? 'Operator ID / Email' : 'Email Address'} *
          </Text>
          <View style={styles.inputWrapper}>
            <Ionicons name="mail-outline" size={18} color={Colors.textMuted} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="e.g. operator@ultrablue.in"
              placeholderTextColor={Colors.textMuted}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <Text style={styles.inputLabel}>
            {selectedRole === 'operator' ? 'Terminal PIN / Password' : 'Password'} *
          </Text>
          <View style={styles.inputWrapper}>
            <Ionicons name="lock-closed-outline" size={18} color={Colors.textMuted} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="••••••••"
              placeholderTextColor={Colors.textMuted}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
            />
            <TouchableOpacity
              onPress={() => setShowPassword((prev) => !prev)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
            >
              <Ionicons
                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                size={20}
                color={Colors.textMuted}
              />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.submitButton, isLoading && styles.submitButtonDisabled]}
            onPress={handleLogin}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <View style={styles.buttonInner}>
                <Ionicons name="log-in-outline" size={20} color="#fff" style={{ marginRight: 8 }} />
                <Text style={styles.submitButtonText}>
                  Sign In to {selectedRole === 'operator' ? 'POS Terminal' : selectedRole === 'vendor' ? 'Vendor Portal' : 'B2B Wholesale Portal'}
                </Text>
              </View>
            )}
          </TouchableOpacity>

          {selectedRole === 'vendor' && (
            <TouchableOpacity
              onPress={() => setShowVendorRegister(true)}
              style={{ alignSelf: 'center', marginTop: 14, paddingVertical: 6 }}
            >
              <Text style={{ color: Colors.accent, fontSize: 13, fontWeight: '700' }}>
                New Vendor? Register for Admin Approval
              </Text>
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity
          onPress={() => setShowPrivacy(true)}
          style={{ alignSelf: 'center', marginTop: 18, paddingVertical: 6 }}
        >
          <Text style={{ color: '#94A3B8', fontSize: 12, fontWeight: '600', textDecorationLine: 'underline' }}>
            Privacy Policy
          </Text>
        </TouchableOpacity>
      </ScrollView>

      <PrivacyPolicyModal visible={showPrivacy} onClose={() => setShowPrivacy(false)} />

      {/* Vendor Self-Registration Modal */}
      <Modal visible={showVendorRegister} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Vendor Registration</Text>
              <Text style={styles.modalSubtitle}>
                Submit your details. Once Admin approves your account, you can log in.
              </Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Full Name *"
                placeholderTextColor={Colors.textMuted}
                value={regName}
                onChangeText={setRegName}
              />
              <TextInput
                style={styles.modalInput}
                placeholder="Business / Shop Name *"
                placeholderTextColor={Colors.textMuted}
                value={regBusiness}
                onChangeText={setRegBusiness}
              />
              <TextInput
                style={styles.modalInput}
                placeholder="10-digit Mobile Number *"
                placeholderTextColor={Colors.textMuted}
                keyboardType="phone-pad"
                value={regPhone}
                onChangeText={setRegPhone}
              />
              <TextInput
                style={styles.modalInput}
                placeholder="Email Address *"
                placeholderTextColor={Colors.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                value={regEmail}
                onChangeText={setRegEmail}
              />
              <TextInput
                style={styles.modalInput}
                placeholder="Password (min 6 chars) *"
                placeholderTextColor={Colors.textMuted}
                secureTextEntry
                value={regPassword}
                onChangeText={setRegPassword}
              />
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
                <TouchableOpacity
                  style={[styles.submitButton, { flex: 1, backgroundColor: '#475569' }]}
                  onPress={() => setShowVendorRegister(false)}
                >
                  <Text style={styles.submitButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.submitButton, { flex: 1 }]}
                  onPress={handleVendorRegister}
                  disabled={regLoading}
                >
                  {regLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitButtonText}>Submit</Text>}
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* Server IP Config Modal */}
      <Modal visible={showConfig} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Backend Server API URL</Text>
            <Text style={styles.modalSubtitle}>
              Ensure your computer's Wi-Fi IP is entered (e.g. http://192.168.1.9:8000/api) and Laravel is started with:
              {"\n"}`php artisan serve --host=0.0.0.0 --port=8000`
            </Text>
            <TextInput
              style={styles.modalInput}
              value={tempUrl}
              onChangeText={setTempUrl}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="http://192.168.1.9:8000/api"
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalBtnCancel]}
                onPress={() => setShowConfig(false)}
              >
                <Text style={styles.modalBtnTextCancel}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalBtnSave]}
                onPress={handleSaveServerUrl}
              >
                <Text style={styles.modalBtnTextSave}>Save & Reconnect</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A1A2F', // Deep Midnight Navy matching Web Login
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
    paddingTop: 12,
    paddingBottom: 40,
  },
  topBar: {
    paddingHorizontal: 20,
    paddingBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backToSiteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 24,
    backgroundColor: 'rgba(0, 200, 245, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(0, 200, 245, 0.35)',
  },
  backToSiteText: {
    color: '#00C8F5',
    fontSize: 13,
    fontWeight: '700',
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  logoWrapper: {
    marginBottom: 14,
  },
  portalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  portalSubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 4,
    textAlign: 'center',
  },
  roleTabsContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 12,
    padding: 4,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  roleTab: {
    flex: 1,
    flexDirection: 'row',
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  roleTabActive: {
    backgroundColor: '#0066FF', // UltraBlue Accent Blue
  },
  roleTabText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.5,
  },
  roleTabTextActive: {
    color: '#FFFFFF',
  },
  roleBanner: {
    backgroundColor: 'rgba(0, 102, 255, 0.12)',
    borderLeftWidth: 4,
    borderLeftColor: '#0066FF',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  roleBannerTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#60A5FA',
  },
  roleBannerSub: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
    lineHeight: 16,
  },
  card: {
    backgroundColor: '#0F2744',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 6,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#CBD5E1',
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 10,
    paddingHorizontal: 12,
    marginBottom: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    height: 46,
    fontSize: 14,
    color: '#FFFFFF',
  },
  submitButton: {
    backgroundColor: '#0066FF',
    borderRadius: 12,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  buttonInner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  demoSection: {
    marginTop: 18,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    paddingTop: 12,
  },
  demoLabel: {
    fontSize: 11,
    color: '#64748B',
    marginBottom: 8,
  },
  demoButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  demoBtn: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  demoBtnActive: {
    backgroundColor: 'rgba(0, 102, 255, 0.25)',
    borderColor: '#0066FF',
  },
  demoBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94A3B8',
  },
  demoBtnTextActive: {
    color: '#60A5FA',
    fontWeight: 'bold',
  },
  serverPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    marginTop: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 20,
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    maxWidth: '90%',
  },
  serverPillText: {
    fontSize: 11,
    color: '#94A3B8',
    maxWidth: 220,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#0F2744',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 6,
  },
  modalSubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    marginBottom: 16,
    lineHeight: 18,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    color: '#FFFFFF',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    marginBottom: 18,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  modalBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  modalBtnCancel: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  modalBtnSave: {
    backgroundColor: '#0066FF',
  },
  modalBtnTextCancel: {
    color: '#94A3B8',
    fontWeight: '600',
  },
  modalBtnTextSave: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});
