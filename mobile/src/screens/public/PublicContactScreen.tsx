import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Colors } from '../../theme/colors';
import { useTheme } from '../../context/ThemeContext';
import { EnquiryAPI, ProductAPI } from '../../api';
import { COMPANY_INFO } from '../../config/companyInfo';
import { PrivacyPolicyModal } from '../../components/PrivacyPolicyModal';

interface PublicContactScreenProps {
  preselectedProduct?: string;
}

const FALLBACK_PACKS = [
  '10L Jerrycan',
  '20L Bucket',
  '210L Drum',
  '1000L IBC Tote',
  'Bulk Tanker',
];

export const PublicContactScreen: React.FC<PublicContactScreenProps> = ({
  preselectedProduct,
}) => {
  const { colors } = useTheme();
  const [packOptions, setPackOptions] = useState<string[]>(FALLBACK_PACKS);
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [packVariant, setPackVariant] = useState(preselectedProduct || FALLBACK_PACKS[1]);
  const [quantity, setQuantity] = useState('');
  const [message, setMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);
  const [showPrivacy, setShowPrivacy] = useState(false);

  useEffect(() => {
    if (preselectedProduct) {
      setPackVariant(preselectedProduct);
    }
  }, [preselectedProduct]);

  useEffect(() => {
    ProductAPI.getAll()
      .then((products) => {
        const names = (products || [])
          .filter((p) => p.isActive !== false && p.name)
          .map((p) => p.name);
        if (names.length > 0) {
          setPackOptions(names);
          if (!preselectedProduct) {
            setPackVariant(names[0]);
          }
        }
      })
      .catch(() => {});
  }, [preselectedProduct]);

  const validatePhone = (val: string): boolean => {
    const clean = val.replace(/\D/g, '');
    return (
      (clean.length === 10 && /^[6-9]\d{9}$/.test(clean)) ||
      (clean.length === 12 && /^91[6-9]\d{9}$/.test(clean)) ||
      (clean.length === 11 && /^0[6-9]\d{9}$/.test(clean))
    );
  };

  const handleSubmit = async () => {
    if (name.trim().length < 2) {
      Alert.alert('Required', 'Please enter your name.');
      return;
    }
    if (company.trim().length < 2) {
      Alert.alert('Required', 'Please enter your company or fleet name.');
      return;
    }
    if (!validatePhone(phone.trim())) {
      Alert.alert('Required', 'Please enter a valid 10-digit mobile number.');
      return;
    }
    if (location.trim().length < 2) {
      Alert.alert('Required', 'Please enter your city / state.');
      return;
    }
    if (!quantity.trim()) {
      Alert.alert('Required', 'Please enter estimated quantity.');
      return;
    }

    setSubmitting(true);
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const res = await EnquiryAPI.create({
        name: name.trim(),
        company_name: company.trim(),
        phone: phone.trim(),
        location: location.trim(),
        product_requested: packVariant.trim(),
        estimated_quantity: quantity.trim(),
        message: message.trim() ? message.trim() : null,
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setSubmittedCode(res?.inquiry_code || 'INQ-RECEIVED');
    } catch (err: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      const serverErrors = err.response?.data?.errors;
      if (serverErrors && typeof serverErrors === 'object') {
        const firstKey = Object.keys(serverErrors)[0];
        const firstMsg = Array.isArray(serverErrors[firstKey])
          ? serverErrors[firstKey][0]
          : serverErrors[firstKey];
        Alert.alert('Validation Error', String(firstMsg));
      } else {
        Alert.alert(
          'Submission Failed',
          err.response?.data?.message || `Unable to submit. Please call ${COMPANY_INFO.salesHotline}.`
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setSubmittedCode(null);
    setName('');
    setCompany('');
    setPhone('');
    setLocation('');
    setQuantity('');
    setMessage('');
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {submittedCode ? (
          <View style={[styles.successCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="checkmark-circle" size={48} color={colors.success} />
            <Text style={[styles.successTitle, { color: colors.text }]}>Enquiry Submitted</Text>
            <Text style={styles.codeText}>Ref: {submittedCode}</Text>
            <Text style={[styles.successBody, { color: colors.textSecondary }]}>
              Thank you, {name}. Our team will contact you shortly regarding {packVariant}.
            </Text>
            <TouchableOpacity style={styles.submitBtn} onPress={resetForm}>
              <Text style={styles.submitBtnText}>Submit Another</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={[styles.formCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.heading, { color: colors.text }]}>Contact Us</Text>
            <Text style={[styles.subtext, { color: colors.textSecondary }]}>
              Send your requirement and our team will get back to you.
            </Text>

            <TextInput
              style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
              placeholder="Your Name *"
              placeholderTextColor={colors.textMuted}
              value={name}
              onChangeText={setName}
            />

            <TextInput
              style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
              placeholder="Company / Fleet Name *"
              placeholderTextColor={colors.textMuted}
              value={company}
              onChangeText={setCompany}
            />

            <TextInput
              style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
              placeholder="Mobile Number *"
              placeholderTextColor={colors.textMuted}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
            />

            <TextInput
              style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
              placeholder="City / State *"
              placeholderTextColor={colors.textMuted}
              value={location}
              onChangeText={setLocation}
            />

            <Text style={[styles.label, { color: colors.textSecondary }]}>Product</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}
            >
              {packOptions.map((opt) => {
                const selected = packVariant === opt;
                return (
                  <TouchableOpacity
                    key={opt}
                    style={[
                      styles.chip,
                      { backgroundColor: colors.background, borderColor: colors.border },
                      selected && styles.chipSelected,
                    ]}
                    onPress={() => setPackVariant(opt)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: colors.textSecondary },
                        selected && styles.chipTextSelected,
                      ]}
                    >
                      {opt}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <TextInput
              style={[styles.input, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
              placeholder="Estimated Quantity (e.g. 50 Buckets) *"
              placeholderTextColor={colors.textMuted}
              value={quantity}
              onChangeText={setQuantity}
            />

            <TextInput
              style={[styles.input, styles.textArea, { backgroundColor: colors.background, borderColor: colors.border, color: colors.text }]}
              placeholder="Message (Optional)"
              placeholderTextColor={colors.textMuted}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
              value={message}
              onChangeText={setMessage}
            />

            <TouchableOpacity
              style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}
              onPress={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.submitBtnText}>Submit</Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        <Text style={styles.footerInfo}>
          {COMPANY_INFO.salesHotline}  •  {COMPANY_INFO.email}
        </Text>

        <TouchableOpacity
          onPress={() => setShowPrivacy(true)}
          style={{ alignSelf: 'center', paddingVertical: 6 }}
        >
          <Text style={{ color: '#38BDF8', fontSize: 12, fontWeight: '600', textDecorationLine: 'underline' }}>
            Privacy Policy
          </Text>
        </TouchableOpacity>
      </ScrollView>

      <PrivacyPolicyModal visible={showPrivacy} onClose={() => setShowPrivacy(false)} />
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: 16,
    gap: 16,
  },
  formCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  heading: {
    fontSize: 19,
    fontWeight: '800',
    color: Colors.text,
  },
  subtext: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginTop: 2,
  },
  input: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: Colors.text,
  },
  textArea: {
    minHeight: 76,
  },
  chipsRow: {
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  chipTextSelected: {
    color: '#FFFFFF',
  },
  submitBtn: {
    backgroundColor: Colors.accent,
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 4,
  },
  submitBtnDisabled: {
    opacity: 0.7,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  successCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  successTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  codeText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.success,
  },
  successBody: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
  footerInfo: {
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
  },
});
