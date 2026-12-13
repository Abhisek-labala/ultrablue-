import React from 'react';
import {
  Modal,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { COMPANY_INFO } from '../config/companyInfo';

interface PrivacyPolicyModalProps {
  visible: boolean;
  onClose: () => void;
}

const SECTIONS = [
  {
    title: '1. Information We Collect',
    items: [
      'Account & Business Details: Name, email, phone number, depot assignment, and B2B distributor/KYC details provided during registration or account setup.',
      'Transaction & Billing Data: Customer/fleet name, mobile number, vehicle registration number, requisitions, payment mode/reference, and GST invoice records.',
      'Enquiry Submissions: Name, phone, email, and product enquiry details submitted via Contact Us.',
      'Device Storage: Authentication tokens and theme/session preferences stored securely on your device.',
    ],
  },
  {
    title: '2. How We Use Information',
    items: [
      'To authenticate authorized Distributors, Sales Operators, and Admins (including admin approval before activation).',
      'To process B2B requisitions, manage depot stock/batches, generate GST tax invoices, and maintain credit ledgers and shift reconciliations.',
      'To enable user-initiated sharing of tax invoices via PDF, print, or WhatsApp.',
    ],
  },
  {
    title: '3. Data Sharing & Security',
    items: [
      'We do not sell personal data or show third-party ads. Data is shared only when you initiate sharing (e.g., WhatsApp/PDF share) or as required by law.',
      'All API traffic to https://ultrablueplus.com/api is encrypted in transit via HTTPS/TLS.',
    ],
  },
  {
    title: '4. Your Rights & Contact',
    items: [
      `To request data access, correction, or account deletion, contact ${COMPANY_INFO.name} at ${COMPANY_INFO.email} or ${COMPANY_INFO.salesHotline}.`,
    ],
  },
];

export const PrivacyPolicyModal: React.FC<PrivacyPolicyModalProps> = ({
  visible,
  onClose,
}) => {
  const { colors } = useTheme();

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={[styles.header, { borderBottomColor: colors.border }]}>
            <View style={styles.titleRow}>
              <Ionicons name="shield-checkmark" size={20} color="#0066FF" />
              <Text style={[styles.title, { color: colors.text }]}>Privacy Policy</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
            <Text style={[styles.meta, { color: colors.textSecondary }]}>
              Effective Date: December 13, 2026 • {COMPANY_INFO.name} ({COMPANY_INFO.brandName})
            </Text>

            {SECTIONS.map((sec) => (
              <View key={sec.title} style={styles.section}>
                <Text style={[styles.secTitle, { color: colors.text }]}>{sec.title}</Text>
                {sec.items.map((item, idx) => (
                  <Text key={idx} style={[styles.itemText, { color: colors.textSecondary }]}>
                    • {item}
                  </Text>
                ))}
              </View>
            ))}

            <TouchableOpacity
              style={styles.webBtn}
              onPress={() => Linking.openURL('https://ultrablueplus.com/privacy-policy')}
            >
              <Ionicons name="open-outline" size={16} color="#FFFFFF" />
              <Text style={styles.webBtnText}>Open Full Policy on Web</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.72)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '85%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
  },
  closeBtn: {
    padding: 4,
  },
  body: {
    padding: 18,
    gap: 14,
    paddingBottom: 28,
  },
  meta: {
    fontSize: 12,
    lineHeight: 18,
  },
  section: {
    gap: 6,
  },
  secTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  itemText: {
    fontSize: 13,
    lineHeight: 19,
  },
  webBtn: {
    marginTop: 6,
    backgroundColor: '#0066FF',
    borderRadius: 10,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  webBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
