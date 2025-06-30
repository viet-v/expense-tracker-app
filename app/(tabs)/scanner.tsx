import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Image, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Camera as CameraIcon, Image as ImageIcon, RotateCcw, Upload } from 'lucide-react-native';
import { router } from 'expo-router';

export default function ScannerScreen() {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const [facing, setFacing] = useState<CameraType>('back');
  const [permission, requestPermission] = useCameraPermissions();
  const [isProcessing, setIsProcessing] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);

  const toggleCameraFacing = () => {
    setFacing(current => (current === 'back' ? 'front' : 'back'));
  };

  const takePicture = async () => {
    // Mock capture - in a real app, you'd capture from the camera
    setIsProcessing(true);
    
    // Simulate processing time
    setTimeout(() => {
      setIsProcessing(false);
      setCapturedImage('https://images.pexels.com/photos/5650026/pexels-photo-5650026.jpeg?auto=compress&cs=tinysrgb&w=300&h=400&dpr=2');
      
      // Mock extracted data - in a real app, you'd use OCR
      const mockExpenseData = {
        amount: 45.50,
        description: 'Grocery Store Receipt',
        category: 'grocery' as const,
        label: 'must-have' as const,
      };
      
      Alert.alert(
        'Receipt Scanned!',
        `Detected: $${mockExpenseData.amount} for ${mockExpenseData.description}`,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Add Expense',
            onPress: () => {
              // In a real app, you'd add the expense here
              router.push('/(tabs)/expenses');
            }
          }
        ]
      );
    }, 2000);
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 1,
    });

    if (!result.canceled) {
      setIsProcessing(true);
      setCapturedImage(result.assets[0].uri);
      
      // Simulate processing
      setTimeout(() => {
        setIsProcessing(false);
        
        const mockExpenseData = {
          amount: 23.75,
          description: 'Restaurant Bill',
          category: 'food' as const,
          label: 'nice-to-have' as const,
        };
        
        Alert.alert(
          'Receipt Scanned!',
          `Detected: $${mockExpenseData.amount} for ${mockExpenseData.description}`,
          [
            { text: 'Cancel', style: 'cancel' },
            { 
              text: 'Add Expense',
              onPress: () => {
                router.push('/(tabs)/expenses');
              }
            }
          ]
        );
      }, 2000);
    }
  };

  // Web fallback - camera not supported
  if (Platform.OS === 'web') {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>
            {t('scanner.title')}
          </Text>
        </View>

        {isProcessing ? (
          <View style={[styles.processingContainer, { backgroundColor: colors.surface }]}>
            {capturedImage && (
              <Image source={{ uri: capturedImage }} style={styles.capturedImage} />
            )}
            <Text style={[styles.processingText, { color: colors.text }]}>
              {t('scanner.processing')}
            </Text>
          </View>
        ) : (
          <View style={styles.webFallbackContainer}>
            <View style={[styles.webFallbackContent, { backgroundColor: colors.surface }]}>
              <Upload size={64} color={colors.textSecondary} />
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

        <View style={styles.instructions}>
          <Text style={[styles.instructionText, { color: colors.textSecondary }]}>
            {Platform.OS === 'web' 
              ? t('scanner.webInstructions')
              : 'Position the receipt within the frame and tap the camera button'
            }
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // Native camera functionality
  if (!permission) {
    return <View />;
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.permissionContainer}>
          <Text style={[styles.permissionText, { color: colors.text }]}>
            We need your permission to show the camera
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
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>
          {t('scanner.title')}
        </Text>
      </View>

      {isProcessing ? (
        <View style={[styles.processingContainer, { backgroundColor: colors.surface }]}>
          {capturedImage && (
            <Image source={{ uri: capturedImage }} style={styles.capturedImage} />
          )}
          <Text style={[styles.processingText, { color: colors.text }]}>
            {t('scanner.processing')}
          </Text>
        </View>
      ) : (
        <View style={styles.cameraContainer}>
          <CameraView style={styles.camera} facing={facing}>
            <View style={styles.overlay}>
              {/* Scanning frame */}
              <View style={[styles.scanFrame, { borderColor: colors.primary }]} />
              
              {/* Controls */}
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

      <View style={styles.instructions}>
        <Text style={[styles.instructionText, { color: colors.textSecondary }]}>
          Position the receipt within the frame and tap the camera button
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 16,
    paddingBottom: 8,
  },
  title: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
  },
  cameraContainer: {
    flex: 1,
    margin: 16,
    borderRadius: 16,
    overflow: 'hidden',
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
  },
  scanFrame: {
    width: 250,
    height: 150,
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
  instructions: {
    padding: 16,
    paddingTop: 8,
  },
  instructionText: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
    lineHeight: 20,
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
});