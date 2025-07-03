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
  FlatList,
} from 'react-native';
import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useExpenses, ExpenseCategory, ExpenseLabel } from '@/contexts/ExpenseContext';
import { Camera as CameraIcon, Image as ImageIcon, RotateCcw, X, Check, CircleAlert as AlertCircle, RefreshCw, CreditCard as Edit3, Plus, Minus, DollarSign, Settings, Scan, Upload } from 'lucide-react-native';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface ReceiptItem {
  id: string;
  name: string;
  price: number;
  quantity?: number;
}

interface ExtractedData {
  amount: number;
  description: string;
  items: ReceiptItem[];
  confidence: number;
  currency: 'USD' | 'VND';
  merchantName?: string;
  date?: string;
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
  const [currency, setCurrency] = useState<'USD' | 'VND'>('USD');
  
  const cameraRef = useRef<CameraView>(null);

  // Scanner viewport dimensions
  const scannerWidth = screenWidth * 0.9;
  const scannerHeight = screenHeight * 0.8;

  const toggleCameraFacing = useCallback(() => {
    setFacing(current => (current === 'back' ? 'front' : 'back'));
  }, []);

  // Convert image to base64
  const convertImageToBase64 = async (imageUri: string): Promise<string> => {
    try {
      if (Platform.OS === 'web') {
        // For web, we can use fetch to get the blob and convert to base64
        const response = await fetch(imageUri);
        const blob = await response.blob();
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const base64 = (reader.result as string).split(',')[1];
            resolve(base64);
          };
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      } else {
        // For native platforms, use expo-file-system
        const { FileSystem } = await import('expo-file-system');
        const base64 = await FileSystem.readAsStringAsync(imageUri, {
          encoding: FileSystem.EncodingType.Base64,
        });
        return base64;
      }
    } catch (error) {
      console.error('Error converting image to base64:', error);
      throw new Error('Failed to process image');
    }
  };

  // Process image with Supabase Edge Function
  const processImageWithOCR = useCallback(async (imageUri: string): Promise<ExtractedData> => {
    try {
      // Convert image to base64
      const base64Image = await convertImageToBase64(imageUri);
      
      // Get Supabase URL from environment
      const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
      const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
      
      if (!supabaseUrl || !supabaseAnonKey) {
        throw new Error('Supabase configuration not found. Please set up your environment variables.');
      }

      // Call Supabase Edge Function
      const response = await fetch(`${supabaseUrl}/functions/v1/ocr-receipt`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${supabaseAnonKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          imageData: base64Image,
          currency: currency,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `OCR processing failed (${response.status})`);
      }

      const result = await response.json();
      
      if (!result.amount || result.amount <= 0) {
        throw new Error('Could not detect a valid total amount. Please ensure the receipt shows a clear total.');
      }

      return result;
    } catch (error) {
      console.error('OCR Error:', error);
      throw error;
    }
  }, [currency]);

  const processImage = useCallback(async (imageUri: string) => {
    setIsProcessing(true);
    setError(null);
    
    try {
      const data = await processImageWithOCR(imageUri);
      setExtractedData(data);
    } catch (error) {
      console.error('Processing error:', error);
      setError(error instanceof Error ? error.message : 'Failed to process receipt');
      
      // Create fallback data for manual entry
      const fallbackData: ExtractedData = {
        amount: 0,
        description: 'Manual entry required',
        items: [],
        confidence: 0,
        currency: currency,
      };
      setExtractedData(fallbackData);
      setTimeout(() => {
        setShowEditModal(true);
      }, 100);
    } finally {
      setIsProcessing(false);
    }
  }, [processImageWithOCR, currency]);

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
      // Convert VND to USD for storage consistency (mock conversion rate)
      const amountInUSD = data.currency === 'VND' ? data.amount / 24000 : data.amount;
      
      addExpense({
        amount: amountInUSD,
        description: data.description,
        category: 'other' as ExpenseCategory,
        label: 'nice-to-have' as ExpenseLabel,
        date: new Date().toISOString(),
        imageUri: capturedImage || undefined,
        notes: `OCR Scan - Confidence: ${Math.round(data.confidence * 100)}%${data.merchantName ? ` - ${data.merchantName}` : ''}`,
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
    setIsProcessing(false);
  }, []);

  // Permission handling
  if (!permission) {
    return <View />;
  }

  if (!permission.granted) {
    return (
      <Modal visible animationType="slide" presentationStyle="fullScreen">
        <View style={[styles.container, { backgroundColor: colors.background }]}>
          <View style={styles.permissionContainer}>
            <CameraIcon size={64} color={colors.textSecondary} />
            <Text style={[styles.permissionText, { color: colors.text }]}>
              Camera access is required to scan receipts
            </Text>
            <TouchableOpacity
              style={[styles.permissionButton, { backgroundColor: colors.primary }]}
              onPress={requestPermission}
            >
              <Text style={[styles.permissionButtonText, { color: 'white' }]}>
                Grant Camera Permission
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
          <View style={styles.headerSpacer} />
        </View>

        {/* Currency Settings */}
        <CurrencySelector
          currency={currency}
          setCurrency={setCurrency}
          colors={colors}
          t={t}
        />

        {/* OCR Status Banner */}
        <View style={[styles.ocrBanner, { backgroundColor: colors.surface }]}>
          <Scan size={20} color={colors.primary} />
          <Text style={[styles.ocrBannerText, { color: colors.text }]}>
            Powered by Google Cloud Vision AI for accurate text recognition
          </Text>
        </View>

        {isProcessing ? (
          <ProcessingView
            capturedImage={capturedImage}
            colors={colors}
            t={t}
          />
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
            {Platform.OS === 'web' ? (
              <WebUploadView
                colors={colors}
                onPickImage={pickImage}
              />
            ) : (
              <CameraView 
                ref={cameraRef}
                style={[styles.camera, { width: scannerWidth, height: scannerHeight }]} 
                facing={facing}
                autofocus="on"
              >
                <View style={styles.overlay}>
                  <View style={[styles.scanFrame, { borderColor: colors.primary }]}>
                    <Text style={[styles.scanInstructions, { color: colors.primary }]}>
                      Position receipt within frame
                    </Text>
                  </View>
                  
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
            )}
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

// Web Upload View Component
function WebUploadView({
  colors,
  onPickImage,
}: {
  colors: any;
  onPickImage: () => void;
}) {
  return (
    <View style={[styles.webUploadContainer, { backgroundColor: colors.surface }]}>
      <Upload size={64} color={colors.primary} />
      <Text style={[styles.webUploadTitle, { color: colors.text }]}>
        Upload Receipt Image
      </Text>
      <Text style={[styles.webUploadDescription, { color: colors.textSecondary }]}>
        Select a clear image of your receipt for automatic text recognition
      </Text>
      
      <TouchableOpacity
        style={[styles.uploadButton, { backgroundColor: colors.primary }]}
        onPress={onPickImage}
      >
        <ImageIcon size={20} color="white" />
        <Text style={[styles.uploadButtonText, { color: 'white' }]}>
          Select Receipt Image
        </Text>
      </TouchableOpacity>
    </View>
  );
}

// Currency Selector Component
function CurrencySelector({
  currency,
  setCurrency,
  colors,
  t,
}: {
  currency: 'USD' | 'VND';
  setCurrency: (currency: 'USD' | 'VND') => void;
  colors: any;
  t: (key: string) => string;
}) {
  return (
    <View style={[styles.currencySelector, { backgroundColor: colors.surface }]}>
      <Text style={[styles.currencySelectorLabel, { color: colors.text }]}>
        Currency:
      </Text>
      <View style={styles.currencyButtons}>
        <TouchableOpacity
          style={[
            styles.currencyButton,
            { 
              backgroundColor: currency === 'USD' ? colors.primary : 'transparent',
              borderColor: colors.primary,
            }
          ]}
          onPress={() => setCurrency('USD')}
        >
          <DollarSign size={16} color={currency === 'USD' ? 'white' : colors.primary} />
          <Text style={[
            styles.currencyButtonText,
            { color: currency === 'USD' ? 'white' : colors.primary }
          ]}>
            USD
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.currencyButton,
            { 
              backgroundColor: currency === 'VND' ? colors.primary : 'transparent',
              borderColor: colors.primary,
            }
          ]}
          onPress={() => setCurrency('VND')}
        >
          <Text style={[
            styles.currencyButtonText,
            { color: currency === 'VND' ? 'white' : colors.primary }
          ]}>
            VND
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// Processing View Component
function ProcessingView({
  capturedImage,
  colors,
  t,
}: {
  capturedImage: string | null;
  colors: any;
  t: (key: string) => string;
}) {
  return (
    <View style={[styles.processingContainer, { backgroundColor: colors.surface }]}>
      {capturedImage && (
        <Image source={{ uri: capturedImage }} style={styles.capturedImage} />
      )}
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={[styles.processingText, { color: colors.text }]}>
        Processing receipt with AI...
      </Text>
      <Text style={[styles.processingSubtext, { color: colors.textSecondary }]}>
        Extracting text and analyzing items
      </Text>
    </View>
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

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return colors.success;
    if (confidence >= 0.6) return colors.warning;
    return colors.error;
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
          <View style={[styles.confidenceContainer, { backgroundColor: `${getConfidenceColor(data.confidence)}20` }]}>
            <Text style={[styles.confidenceText, { color: getConfidenceColor(data.confidence) }]}>
              {Math.round(data.confidence * 100)}% confidence
            </Text>
          </View>
        </View>

        {data.merchantName && (
          <View style={styles.resultItem}>
            <Text style={[styles.resultLabel, { color: colors.textSecondary }]}>
              Merchant
            </Text>
            <Text style={[styles.resultValue, { color: colors.text }]}>
              {data.merchantName}
            </Text>
          </View>
        )}

        <View style={styles.resultItem}>
          <Text style={[styles.resultLabel, { color: colors.textSecondary }]}>
            Total Amount
          </Text>
          <Text style={[styles.resultValue, { color: colors.text }]}>
            {data.amount > 0 ? formatAmount(data.amount, data.currency) : 'Not detected'}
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

        {data.date && (
          <View style={styles.resultItem}>
            <Text style={[styles.resultLabel, { color: colors.textSecondary }]}>
              Date
            </Text>
            <Text style={[styles.resultValue, { color: colors.text }]}>
              {data.date}
            </Text>
          </View>
        )}

        {data.items && data.items.length > 0 && (
          <View style={styles.itemsContainer}>
            <Text style={[styles.itemsTitle, { color: colors.text }]}>
              Items ({data.items.length})
            </Text>
            {data.items.map((item, index) => (
              <View key={item.id} style={[styles.itemRow, { borderBottomColor: colors.border }]}>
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
              Rescan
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
  const [items, setItems] = useState<ReceiptItem[]>(data.items);

  const handleSave = () => {
    const editedData: ExtractedData = {
      ...data,
      amount: parseFloat(amount) || 0,
      description: description.trim() || data.description,
      items: items,
    };
    onSave(editedData);
  };

  const updateItem = (id: string, field: keyof ReceiptItem, value: string | number) => {
    setItems(prev => prev.map(item => 
      item.id === id ? { ...item, [field]: value } : item
    ));
  };

  const addItem = () => {
    const newItem: ReceiptItem = {
      id: Date.now().toString(),
      name: '',
      price: 0,
      quantity: 1,
    };
    setItems(prev => [...prev, newItem]);
  };

  const removeItem = (id: string) => {
    setItems(prev => prev.filter(item => item.id !== id));
  };

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet">
      <View style={[styles.editModalContainer, { backgroundColor: colors.background }]}>
        <View style={[styles.editModalHeader, { borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={onClose}>
            <Text style={[styles.editModalCancel, { color: colors.textSecondary }]}>
              Cancel
            </Text>
          </TouchableOpacity>
          <Text style={[styles.editModalTitle, { color: colors.text }]}>
            Edit Receipt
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
              Total Amount
            </Text>
            <TextInput
              style={[styles.editFormInput, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border }]}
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
              style={[styles.editFormInput, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border }]}
              value={description}
              onChangeText={setDescription}
              placeholder="Enter description"
              placeholderTextColor={colors.textSecondary}
              multiline
            />
          </View>

          <View style={styles.editFormGroup}>
            <View style={styles.itemsHeader}>
              <Text style={[styles.editFormLabel, { color: colors.text }]}>
                Items
              </Text>
              <TouchableOpacity
                style={[styles.addItemButton, { backgroundColor: colors.primary }]}
                onPress={addItem}
              >
                <Plus size={16} color="white" />
                <Text style={[styles.addItemButtonText, { color: 'white' }]}>
                  Add Item
                </Text>
              </TouchableOpacity>
            </View>

            <FlatList
              data={items}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <View style={[styles.editItemRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={styles.editItemInputs}>
                    <TextInput
                      style={[styles.editItemInput, { color: colors.text, borderColor: colors.border }]}
                      value={item.name}
                      onChangeText={(text) => updateItem(item.id, 'name', text)}
                      placeholder="Item name"
                      placeholderTextColor={colors.textSecondary}
                    />
                    <TextInput
                      style={[styles.editItemInput, styles.editItemPriceInput, { color: colors.text, borderColor: colors.border }]}
                      value={item.price.toString()}
                      onChangeText={(text) => updateItem(item.id, 'price', parseFloat(text) || 0)}
                      keyboardType="numeric"
                      placeholder="0.00"
                      placeholderTextColor={colors.textSecondary}
                    />
                  </View>
                  <TouchableOpacity
                    style={styles.removeItemButton}
                    onPress={() => removeItem(item.id)}
                  >
                    <Minus size={16} color={colors.error} />
                  </TouchableOpacity>
                </View>
              )}
              scrollEnabled={false}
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
  headerSpacer: {
    width: 40,
  },
  currencySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 12,
  },
  currencySelectorLabel: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  currencyButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  currencyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    gap: 4,
  },
  currencyButtonText: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
  },
  ocrBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 12,
    gap: 8,
  },
  ocrBannerText: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    flex: 1,
    lineHeight: 20,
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
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanInstructions: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    textAlign: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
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
  webUploadContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    margin: 16,
    borderRadius: 16,
    padding: 32,
  },
  webUploadTitle: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  webUploadDescription: {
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
    textAlign: 'center',
  },
  processingSubtext: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    marginTop: 8,
    textAlign: 'center',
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
    marginVertical: 24,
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
    borderWidth: 1,
  },
  itemsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  addItemButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    gap: 4,
  },
  addItemButtonText: {
    fontSize: 12,
    fontFamily: 'Inter-SemiBold',
  },
  editItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
  },
  editItemInputs: {
    flex: 1,
    gap: 8,
  },
  editItemInput: {
    padding: 8,
    borderRadius: 6,
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    borderWidth: 1,
  },
  editItemPriceInput: {
    // Additional styles for price input if needed
  },
  removeItemButton: {
    padding: 8,
    marginLeft: 8,
  },
});