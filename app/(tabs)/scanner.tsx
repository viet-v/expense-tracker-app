import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { ScanLine, Camera, Image as ImageIcon } from 'lucide-react-native';
import ReceiptScanner from '@/components/ReceiptScanner';

interface ExtractedData {
  amount: number;
  description: string;
  items?: Array<{ name: string; price: number }>;
  confidence: number;
  currency: 'USD' | 'VND';
}

export default function ScannerScreen() {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const [showScanner, setShowScanner] = useState(false);

  const handleScanComplete = (data: ExtractedData) => {
    const formatAmount = (amount: number, currency: string) => {
      if (currency === 'VND') {
        return new Intl.NumberFormat('vi-VN', {
          style: 'currency',
          currency: 'VND',
        }).format(amount);
      }
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
      }).format(amount);
    };

    Alert.alert(
      'Receipt Scanned Successfully!',
      `Added expense: ${formatAmount(data.amount, data.currency)} for ${data.description}`,
      [{ text: 'OK' }]
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>
            {t('scanner.title')}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Scan receipts to automatically track your expenses
          </Text>
        </View>

        <View style={[styles.scannerPreview, { backgroundColor: colors.surface }]}>
          <ScanLine size={64} color={colors.primary} />
          <Text style={[styles.previewTitle, { color: colors.text }]}>
            Ready to Scan
          </Text>
          <Text style={[styles.previewDescription, { color: colors.textSecondary }]}>
            Position your receipt within the camera frame for automatic detection
          </Text>
        </View>

        <View style={styles.features}>
          <Text style={[styles.featuresTitle, { color: colors.text }]}>
            Features
          </Text>
          
          <View style={styles.featuresList}>
            <View style={styles.featureItem}>
              <Camera size={20} color={colors.primary} />
              <View style={styles.featureText}>
                <Text style={[styles.featureTitle, { color: colors.text }]}>
                  Smart Recognition
                </Text>
                <Text style={[styles.featureDescription, { color: colors.textSecondary }]}>
                  Automatically detects amounts and merchant names
                </Text>
              </View>
            </View>

            <View style={styles.featureItem}>
              <ImageIcon size={20} color={colors.primary} />
              <View style={styles.featureText}>
                <Text style={[styles.featureTitle, { color: colors.text }]}>
                  Multiple Languages
                </Text>
                <Text style={[styles.featureDescription, { color: colors.textSecondary }]}>
                  Supports English and Vietnamese receipts
                </Text>
              </View>
            </View>

            <View style={styles.featureItem}>
              <ScanLine size={20} color={colors.primary} />
              <View style={styles.featureText}>
                <Text style={[styles.featureTitle, { color: colors.text }]}>
                  High Accuracy
                </Text>
                <Text style={[styles.featureDescription, { color: colors.textSecondary }]}>
                  Advanced OCR technology for reliable results
                </Text>
              </View>
            </View>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.scanButton, { backgroundColor: colors.primary }]}
          onPress={() => setShowScanner(true)}
        >
          <Camera size={24} color="white" />
          <Text style={[styles.scanButtonText, { color: 'white' }]}>
            Start Scanning
          </Text>
        </TouchableOpacity>

        <Text style={[styles.instructions, { color: colors.textSecondary }]}>
          Make sure your receipt is well-lit and all text is clearly visible for best results
        </Text>
      </View>

      {showScanner && (
        <ReceiptScanner
          onScanComplete={handleScanComplete}
          onClose={() => setShowScanner(false)}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  title: {
    fontSize: 28,
    fontFamily: 'Inter-Bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
    lineHeight: 22,
  },
  scannerPreview: {
    alignItems: 'center',
    padding: 32,
    borderRadius: 16,
    marginBottom: 32,
  },
  previewTitle: {
    fontSize: 20,
    fontFamily: 'Inter-SemiBold',
    marginTop: 16,
    marginBottom: 8,
  },
  previewDescription: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
    lineHeight: 20,
  },
  features: {
    marginBottom: 32,
  },
  featuresTitle: {
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 16,
  },
  featuresList: {
    gap: 16,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  featureText: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 2,
  },
  featureDescription: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    lineHeight: 18,
  },
  scanButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
    marginBottom: 16,
  },
  scanButtonText: {
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
  },
  instructions: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
    lineHeight: 16,
  },
});