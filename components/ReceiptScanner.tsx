import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Image,
  Platform,
  Dimensions,
  ActivityIndicator,
  Modal,
  TextInput,
  ScrollView,
} from 'react-native';
import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useExpenses, ExpenseCategory, ExpenseLabel } from '@/contexts/ExpenseContext';
import { Camera as CameraIcon, Image as ImageIcon, RotateCcw, X, Check, CircleAlert as AlertCircle, RefreshCw, CreditCard as Edit3 } from 'lucide-react-native';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface ExtractedData {
  amount: number;
  description: string;
  items?: Array<{ name: string; price: number }>;
  confidence: number;
  currency: 'USD' | 'VND';
}

interface ScannerProps {
  onScanComplete: (data: ExtractedData) => void;
  onClose: () => void;
}

export default function ReceiptScanner({ onScanComplete, onClose }: ScannerProps) {
  const { colors } = useTheme();
  const { t, language } = useLanguage();
  const { addExpense } = useExpenses();
  
  const [facing, setFacing] = useState<CameraType>('back');
  const [permission, requestPermission] = useCameraPermissions();
  const [isProcessing, setIsProcessing] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [extractedData, setExtractedData] = useState<ExtractedData | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  
  const cameraRef = useRef<CameraView>(null);

  // Scanner viewport dimensions (90% width, 80% height)
  const scannerWidth = screenWidth * 0.9;
  const scannerHeight = screenHeight * 0.8;

  const toggleCameraFacing = useCallback(() => {
    setFacing(current => (current === 'back' ? 'front' : 'back'));
  }, []);

  const simulateOCR = useCallback(async (imageUri: string): Promise<ExtractedData> => {
    // Simulate processing delay
    await new Promise(resolve => setTimeout(resolve, 2000 + Math.random() * 1000));
    
    // Removed the simulated OCR failure that was causing crashes
    // if (Math.random() < 0.1 && retryCount < 2) {
    //   throw new Error('OCR processing failed');
    // }

    // Mock multilingual OCR results based on language preference
    const mockResults = {
      en: [
        {
          amount: 45.50,
          description: 'Grocery Store Receipt',
          items: [
            { name: 'Milk', price: 3.99 },
            { name: 'Bread', price: 2.50 },
            { name: 'Eggs', price: 4.99 },
            { name: 'Apples', price: 5.99 },
          ],
          confidence: 0.92,
          currency: 'USD' as const,
        },
        {
          amount: 23.75,
          description: 'Restaurant Bill',
          items: [
            { name: 'Burger', price: 12.99 },
            { name: 'Fries', price: 4.99 },
            { name: 'Drink', price: 2.99 },
            { name: 'Tax', price: 2.78 },
          ],
          confidence: 0.88,
          currency: 'USD' as const,
        },
      ],
      vi: [
        {
          amount: 125000,
          description: 'Hóa đơn siêu thị',
          items: [
            { name: 'Sữa tươi', price: 25000 },
            { name: 'Bánh mì', price: 15000 },
            { name: 'Trứng gà', price: 35000 },
            { name: 'Táo', price: 50000 },
          ],
          confidence: 0.89,
          currency: 'VND' as const,
        },
        {
          amount: 85000,
          description: 'Hóa đơn nhà hàng',
          items: [
            { name: 'Phở bò', price: 45000 },
            { name: 'Nước ngọt', price: 15000 },
            { name: 'Chả giò', price: 25000 },
          ],
          confidence: 0.91,
          currency: 'VND' as const,
        },
      ],
    };

    const results = mockResults[language as keyof typeof mockResults] || mockResults.en;
    return results[Math.floor(Math.random() * results.length)];
  }, [language, retryCount]);

  const processImage = useCallback(async (imageUri: string) => {
    setIsProcessing(true);
    setError(null);
    
    try {
      const data = await simulateOCR(imageUri);
      
      // Validate extracted data
      if (!data.amount || data.amount <= 0) {
        throw new Error('Invalid amount detected');
      }
      
      if (!data.description || data.description.trim().length === 0) {
        throw new Error('No description found');
      }
      
      if (data.confidence < 0.7) {
        throw new Error('Low confidence scan - please try again');
      }
      
      setExtractedData(data);
      setRetryCount(0);
    } catch (error) {
      console.error('OCR processing error:', error);
      setError(error instanceof Error ? error.message : 'Processing failed');
      setRetryCount(prev => prev + 1);
    } finally {
      setIsProcessing(false);
    }
  }, [simulateOCR]);

  const takePicture = useCallback(async () => {
    if (!cameraRef.current) return;
    
    try {
      setError(null);
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        base64: false,
      });
      
      if (photo?.uri) {
        setCapturedImage(photo.uri);
        await processImage(photo.uri);
      }
    } catch (error) {
      console.error('Camera error:', error);
      setError('Failed to capture image');
    }
  }, [processImage]);

  const pickImage = useCallback(async () => {
    try {
      setError(null);
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [3, 4],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setCapturedImage(result.assets[0].uri);
        await processImage(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Image picker error:', error);
      setError('Failed to select image');
    }
  }, [processImage]);

  const retryProcessing = useCallback(async () => {
    if (capturedImage) {
      await processImage(capturedImage);
    }
  }, [capturedImage, processImage]);

  const handleSaveExpense = useCallback((data: ExtractedData) => {
    try {
      // Convert VND to USD for storage consistency (mock conversion)
      const amountInUSD = data.currency === 'VND' ? data.amount / 24000 : data.amount;
      
      addExpense({
        amount: amountInUSD,
        description: data.description,
        category: 'other' as ExpenseCategory,
        label: 'nice-to-have' as ExpenseLabel,
        date: new Date().toISOString(),
        imageUri: capturedImage || undefined,
        notes: `Scanned receipt - Confidence: ${Math.round(data.confidence * 100)}%`,
      });
      
      onScanComplete(data);
      onClose();
    } catch (error) {
      console.error('Save expense error:', error);
      setError('Failed to save expense');
    }
  }, [addExpense, capturedImage, onScanComplete, onClose]);

  const resetScanner = useCallback(() => {
    setCapturedImage(null);
    setExtractedData(null);
    setError(null);
    setRetryCount(0);
    setIsProcessing(false);
  }, []);

  // Web fallback
  if (Platform.OS === 'web') {
    return (
      <Modal visible animationType="slide" presentationStyle="fullScreen">
        <View style={[styles.container, { backgroundColor: colors.background }]}>
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <X size={24} color={colors.text} />
            </TouchableOpacity>
            <Text style={[styles.title, { color: colors.text }]}>
              {t('scanner.title')}
            </Text>
            <View style={{ width: 24 }} />
          </View>

          {isProcessing ? (
            <View style={[styles.processingContainer, { backgroundColor: colors.surface }]}>
              {capturedImage && (
                <Image source={{ uri: capturedImage }} style={styles.capturedImage} />
              )}
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={[styles.processingText, { color: colors.text }]}>
                {t('scanner.processing')}
              </Text>
            </View>
          ) : extractedData ? (
            <ExtractedDataView
              data={extractedData}
              colors={colors}
              t={t}
              onSave={() => handleSaveExpense(extractedData)}
              onEdit={() => setShowEditModal(true)}
              onRetry={retryProcessing}
              imageUri={capturedImage}
            />
          ) : (
            <View style={styles.webFallbackContainer}>
              <View style={[styles.webFallbackContent, { backgroundColor: colors.surface }]}>
                <ImageIcon size={64} color={colors.textSecondary} />
                <Text style={[styles.webFallbackTitle, { color: colors.text }]}>
                  {t('scanner.webNotSupported')}
                </Text>
                <Text style={[styles.webFallbackDescription, { color: colors.textSecondary }]}>
                  {t('scanner.webFallbackDescription')}
                </Text>
                
                <TouchableOpacity
                  style={[styles.uploadButton, { backgroundColor: colors.primary }]}
                  onPress={pickImage}
                >
                  <ImageIcon size={20} color="white" />
                  <Text style={[styles.uploadButtonText, { color: 'white' }]}>
                    {t('scanner.selectPhoto')}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {error && (
            <ErrorView
              error={error}
              colors={colors}
              onRetry={retryProcessing}
              onReset={resetScanner}
              canRetry={!!capturedImage}
            />
          )}
        </View>
      </Modal>
    );
  }

  // Native camera implementation
  if (!permission) {
    return <View />;
  }

  if (!permission.granted) {
    return (
      <Modal visible animationType="slide" presentationStyle="fullScreen">
        <View style={[styles.container, { backgroundColor: colors.background }]}>
          <View style={styles.permissionContainer}>
            <Text style={[styles.permissionText, { color: colors.text }]}>
              We need camera permission to scan receipts
            </Text>
            <TouchableOpacity
              style={[styles.permissionButton, { backgroundColor: colors.primary }]}
              onPress={requestPermission}
            >
              <Text style={[styles.permissionButtonText, { color: 'white' }]}>
                Grant Permission
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal visible animationType="slide" presentationStyle="fullScreen">
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <X size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: colors.text }]}>
            {t('scanner.title')}
          </Text>
          <View style={{ width: 24 }} />
        </View>

        {isProcessing ? (
          <View style={[styles.processingContainer, { backgroundColor: colors.surface }]}>
            {capturedImage && (
              <Image source={{ uri: capturedImage }} style={styles.capturedImage} />
            )}
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.processingText, { color: colors.text }]}>
              {t('scanner.processing')}
            </Text>
          </View>
        ) : extractedData ? (
          <ExtractedDataView
            data={extractedData}
            colors={colors}
            t={t}
            onSave={() => handleSaveExpense(extractedData)}
            onEdit={() => setShowEditModal(true)}
            onRetry={retryProcessing}
            imageUri={capturedImage}
          />
        ) : (
          <View style={styles.cameraContainer}>
            <CameraView 
              ref={cameraRef}
              style={[styles.camera, { width: scannerWidth, height: scannerHeight }]} 
              facing={facing}
            >
              <View style={styles.overlay}>
                <View style={[styles.scanFrame, { borderColor: colors.primary }]} />
                
                <View style={styles.controls}>
                  <TouchableOpacity
                    style={[styles.controlButton, { backgroundColor: colors.surface }]}
                    onPress={pickImage}
                  >
                    <ImageIcon size={24} color={colors.text} />
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={[styles.captureButton, { backgroundColor: colors.primary }]}
                    onPress={takePicture}
                  >
                    <CameraIcon size={32} color="white" />
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={[styles.controlButton, { backgroundColor: colors.surface }]}
                    onPress={toggleCameraFacing}
                  >
                    <RotateCcw size={24} color={colors.text} />
                  </TouchableOpacity>
                </View>
              </View>
            </CameraView>
          </View>
        )}

        {error && (
          <ErrorView
            error={error}
            colors={colors}
            onRetry={retryProcessing}
            onReset={resetScanner}
            canRetry={!!capturedImage}
          />
        )}

        {/* Edit Modal */}
        {showEditModal && extractedData && (
          <EditDataModal
            data={extractedData}
            colors={colors}
            t={t}
            onSave={(editedData) => {
              setExtractedData(editedData);
              setShowEditModal(false);
            }}
            onClose={() => setShowEditModal(false)}
          />
        )}
      </View>
    </Modal>
  );
}

// Extracted Data View Component
function ExtractedDataView({
  data,
  colors,
  t,
  onSave,
  onEdit,
  onRetry,
  imageUri,
}: {
  data: ExtractedData;
  colors: any;
  t: (key: string) => string;
  onSave: () => void;
  onEdit: () => void;
  onRetry: () => void;
  imageUri: string | null;
}) {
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

  return (
    <ScrollView style={styles.resultContainer} showsVerticalScrollIndicator={false}>
      {imageUri && (
        <Image source={{ uri: imageUri }} style={styles.resultImage} />
      )}
      
      <View style={[styles.resultCard, { backgroundColor: colors.surface }]}>
        <View style={styles.resultHeader}>
          <Text style={[styles.resultTitle, { color: colors.text }]}>
            Scan Results
          </Text>
          <View style={styles.confidenceContainer}>
            <Text style={[styles.confidenceText, { color: colors.textSecondary }]}>
              {Math.round(data.confidence * 100)}% confidence
            </Text>
          </View>
        </View>

        <View style={styles.resultItem}>
          <Text style={[styles.resultLabel, { color: colors.textSecondary }]}>
            Total Amount
          </Text>
          <Text style={[styles.resultValue, { color: colors.text }]}>
            {formatAmount(data.amount, data.currency)}
          </Text>
        </View>

        <View style={styles.resultItem}>
          <Text style={[styles.resultLabel, { color: colors.textSecondary }]}>
            Description
          </Text>
          <Text style={[styles.resultValue, { color: colors.text }]}>
            {data.description}
          </Text>
        </View>

        {data.items && data.items.length > 0 && (
          <View style={styles.itemsContainer}>
            <Text style={[styles.itemsTitle, { color: colors.textSecondary }]}>
              Items
            </Text>
            {data.items.map((item, index) => (
              <View key={index} style={styles.itemRow}>
                <Text style={[styles.itemName, { color: colors.text }]}>
                  {item.name}
                </Text>
                <Text style={[styles.itemPrice, { color: colors.text }]}>
                  {formatAmount(item.price, data.currency)}
                </Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.actionButton, styles.editButton, { borderColor: colors.border }]}
            onPress={onEdit}
          >
            <Edit3 size={16} color={colors.text} />
            <Text style={[styles.actionButtonText, { color: colors.text }]}>
              Edit
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.retryButton, { borderColor: colors.warning }]}
            onPress={onRetry}
          >
            <RefreshCw size={16} color={colors.warning} />
            <Text style={[styles.actionButtonText, { color: colors.warning }]}>
              Retry
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.saveButton, { backgroundColor: colors.primary }]}
            onPress={onSave}
          >
            <Check size={16} color="white" />
            <Text style={[styles.actionButtonText, { color: 'white' }]}>
              Save
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

// Error View Component
function ErrorView({
  error,
  colors,
  onRetry,
  onReset,
  canRetry,
}: {
  error: string;
  colors: any;
  onRetry: () => void;
  onReset: () => void;
  canRetry: boolean;
}) {
  return (
    <View style={[styles.errorContainer, { backgroundColor: colors.surface }]}>
      <AlertCircle size={24} color={colors.error} />
      <Text style={[styles.errorText, { color: colors.error }]}>
        {error}
      </Text>
      <View style={styles.errorActions}>
        {canRetry && (
          <TouchableOpacity
            style={[styles.errorButton, { backgroundColor: colors.warning }]}
            onPress={onRetry}
          >
            <Text style={[styles.errorButtonText, { color: 'white' }]}>
              Retry
            </Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[styles.errorButton, { backgroundColor: colors.primary }]}
          onPress={onReset}
        >
          <Text style={[styles.errorButtonText, { color: 'white' }]}>
            Try Again
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// Edit Data Modal Component
function EditDataModal({
  data,
  colors,
  t,
  onSave,
  onClose,
}: {
  data: ExtractedData;
  colors: any;
  t: (key: string) => string;
  onSave: (data: ExtractedData) => void;
  onClose: () => void;
}) {
  const [amount, setAmount] = useState(data.amount.toString());
  const [description, setDescription] = useState(data.description);

  const handleSave = () => {
    const editedData: ExtractedData = {
      ...data,
      amount: parseFloat(amount) || 0,
      description: description.trim() || data.description,
    };
    onSave(editedData);
  };

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet">
      <View style={[styles.editModalContainer, { backgroundColor: colors.background }]}>
        <View style={styles.editModalHeader}>
          <TouchableOpacity onPress={onClose}>
            <Text style={[styles.editModalCancel, { color: colors.textSecondary }]}>
              Cancel
            </Text>
          </TouchableOpacity>
          <Text style={[styles.editModalTitle, { color: colors.text }]}>
            Edit Scan Results
          </Text>
          <TouchableOpacity onPress={handleSave}>
            <Text style={[styles.editModalSave, { color: colors.primary }]}>
              Save
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.editModalContent}>
          <View style={styles.editFormGroup}>
            <Text style={[styles.editFormLabel, { color: colors.text }]}>
              Amount
            </Text>
            <TextInput
              style={[styles.editFormInput, { backgroundColor: colors.surface, color: colors.text }]}
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
              placeholder="0.00"
              placeholderTextColor={colors.textSecondary}
            />
          </View>

          <View style={styles.editFormGroup}>
            <Text style={[styles.editFormLabel, { color: colors.text }]}>
              Description
            </Text>
            <TextInput
              style={[styles.editFormInput, { backgroundColor: colors.surface, color: colors.text }]}
              value={description}
              onChangeText={setDescription}
              placeholder="Enter description"
              placeholderTextColor={colors.textSecondary}
              multiline
            />
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    paddingTop: 60,
  },
  closeButton: {
    padding: 8,
  },
  title: {
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
  },
  cameraContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  camera: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  overlay: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
  },
  scanFrame: {
    width: '80%',
    height: '60%',
    borderWidth: 3,
    borderRadius: 12,
    borderStyle: 'dashed',
    marginTop: 50,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 40,
  },
  controlButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  processingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    margin: 16,
    borderRadius: 16,
    padding: 20,
  },
  capturedImage: {
    width: 200,
    height: 150,
    borderRadius: 12,
    marginBottom: 20,
  },
  processingText: {
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
    marginTop: 16,
  },
  resultContainer: {
    flex: 1,
    padding: 16,
  },
  resultImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    marginBottom: 16,
  },
  resultCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  resultTitle: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
  },
  confidenceContainer: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
  },
  confidenceText: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
  },
  resultItem: {
    marginBottom: 16,
  },
  resultLabel: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    marginBottom: 4,
  },
  resultValue: {
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
  },
  itemsContainer: {
    marginTop: 16,
  },
  itemsTitle: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 12,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  itemName: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    flex: 1,
  },
  itemPrice: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 6,
  },
  editButton: {
    borderWidth: 1,
  },
  retryButton: {
    borderWidth: 1,
  },
  saveButton: {
    // backgroundColor set dynamically
  },
  actionButtonText: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  errorContainer: {
    position: 'absolute',
    bottom: 100,
    left: 16,
    right: 16,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  errorText: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    textAlign: 'center',
    marginVertical: 8,
  },
  errorActions: {
    flexDirection: 'row',
    gap: 12,
  },
  errorButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  errorButtonText: {
    fontSize: 12,
    fontFamily: 'Inter-SemiBold',
  },
  webFallbackContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  webFallbackContent: {
    alignItems: 'center',
    padding: 32,
    borderRadius: 16,
    width: '100%',
    maxWidth: 400,
  },
  webFallbackTitle: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  webFallbackDescription: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  uploadButtonText: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  permissionText: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
    marginBottom: 24,
  },
  permissionButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  permissionButtonText: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  editModalContainer: {
    flex: 1,
  },
  editModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  editModalTitle: {
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
  },
  editModalCancel: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
  },
  editModalSave: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  editModalContent: {
    flex: 1,
    padding: 16,
  },
  editFormGroup: {
    marginBottom: 24,
  },
  editFormLabel: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 8,
  },
  editFormInput: {
    padding: 16,
    borderRadius: 12,
    fontSize: 16,
    fontFamily: 'Inter-Regular',
  },
});