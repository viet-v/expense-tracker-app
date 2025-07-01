import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Localization from 'expo-localization';

type Language = 'en' | 'vi';

interface Translations {
  [key: string]: string;
}

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const translations: Record<Language, Translations> = {
  en: {
    // Navigation
    'tab.home': 'Home',
    'tab.scanner': 'Scanner',
    'tab.expenses': 'Expenses',
    'tab.analytics': 'Analytics',
    'tab.profile': 'Profile',
    
    // Home
    'home.title': 'Expense Tracker',
    'home.monthlySpending': 'Monthly Spending',
    'home.quickAdd': 'Quick Add',
    'home.recentExpenses': 'Recent Expenses',
    'home.addExpense': 'Add Expense',
    
    // Scanner
    'scanner.title': 'Scan Receipt',
    'scanner.takePhoto': 'Take Photo',
    'scanner.selectPhoto': 'Select from Gallery',
    'scanner.processing': 'Processing receipt...',
    'scanner.webNotSupported': 'Camera Not Available',
    'scanner.webFallbackDescription': 'Camera scanning is not available on web. You can upload an image of your receipt instead.',
    'scanner.webInstructions': 'Click the button above to select a receipt image from your device',
    'scanner.manualEntryDescription': 'Please enter receipt details manually',
    'scanner.nativeNotice': 'On mobile, capture your receipt image and manually enter the details for accurate tracking.',
    
    // Expenses
    'expenses.title': 'Expenses',
    'expenses.all': 'All',
    'expenses.filter': 'Filter',
    'expenses.noExpenses': 'No expenses found',
    
    // Analytics
    'analytics.title': 'Analytics',
    'analytics.overview': 'Overview',
    'analytics.byCategory': 'By Category',
    'analytics.byLabel': 'By Priority',
    'analytics.insights': 'Insights',
    'analytics.categorySpending': 'Spending by Category',
    'analytics.labelSpending': 'Spending by Priority',
    'analytics.monthlyTrends': 'Monthly Trends',
    'analytics.summary': 'Summary',
    'analytics.totalIncome': 'Total Income',
    'analytics.totalExpenses': 'Total Expenses',
    'analytics.netSavings': 'Net Savings',
    
    // Categories
    'category.food': 'Food',
    'category.grocery': 'Grocery',
    'category.entertainment': 'Entertainment',
    'category.subscriptions': 'Subscriptions',
    'category.gas': 'Gas',
    'category.electricity': 'Electricity',
    'category.water': 'Water',
    'category.gifts': 'Gifts',
    'category.transportation': 'Transportation',
    'category.healthcare': 'Healthcare',
    'category.shopping': 'Shopping',
    'category.education': 'Education',
    'category.other': 'Other',
    
    // Labels
    'label.must-have': 'Must Have',
    'label.nice-to-have': 'Nice to Have',
    'label.unnecessary': 'Unnecessary',
    
    // Profile
    'profile.title': 'Profile',
    'profile.settings': 'Settings',
    'profile.language': 'Language',
    'profile.theme': 'Theme',
    'profile.signOut': 'Sign Out',
    
    // Authentication
    'auth.signIn': 'Sign In',
    'auth.signUp': 'Sign Up',
    'auth.email': 'Email',
    'auth.password': 'Password',
    'auth.name': 'Name',
    'auth.signInWithGoogle': 'Sign in with Google',
    
    // Common
    'common.save': 'Save',
    'common.cancel': 'Cancel',
    'common.delete': 'Delete',
    'common.edit': 'Edit',
    'common.amount': 'Amount',
    'common.description': 'Description',
    'common.category': 'Category',
    'common.priority': 'Priority',
    'common.date': 'Date',
  },
  vi: {
    // Navigation
    'tab.home': 'Trang chủ',
    'tab.scanner': 'Quét hóa đơn',
    'tab.expenses': 'Chi tiêu',
    'tab.analytics': 'Phân tích',
    'tab.profile': 'Hồ sơ',
    
    // Home
    'home.title': 'Theo dõi chi tiêu',
    'home.monthlySpending': 'Chi tiêu tháng này',
    'home.quickAdd': 'Thêm nhanh',
    'home.recentExpenses': 'Chi tiêu gần đây',
    'home.addExpense': 'Thêm chi tiêu',
    
    // Scanner
    'scanner.title': 'Quét hóa đơn',
    'scanner.takePhoto': 'Chụp ảnh',
    'scanner.selectPhoto': 'Chọn từ thư viện',
    'scanner.processing': 'Đang xử lý hóa đơn...',
    'scanner.webNotSupported': 'Camera Không Khả Dụng',
    'scanner.webFallbackDescription': 'Quét camera không khả dụng trên web. Bạn có thể tải lên hình ảnh hóa đơn thay thế.',
    'scanner.webInstructions': 'Nhấp vào nút trên để chọn hình ảnh hóa đơn từ thiết bị của bạn',
    'scanner.manualEntryDescription': 'Vui lòng nhập thông tin hóa đơn thủ công',
    'scanner.nativeNotice': 'Trên di động, chụp ảnh hóa đơn và nhập thông tin thủ công để theo dõi chính xác.',
    
    // Expenses
    'expenses.title': 'Chi tiêu',
    'expenses.all': 'Tất cả',
    'expenses.filter': 'Lọc',
    'expenses.noExpenses': 'Không có chi tiêu nào',
    
    // Analytics
    'analytics.title': 'Phân tích',
    'analytics.overview': 'Tổng quan',
    'analytics.byCategory': 'Theo danh mục',
    'analytics.byLabel': 'Theo độ ưu tiên',
    'analytics.insights': 'Thông tin chi tiết',
    'analytics.categorySpending': 'Chi tiêu theo danh mục',
    'analytics.labelSpending': 'Chi tiêu theo độ ưu tiên',
    'analytics.monthlyTrends': 'Xu hướng hàng tháng',
    'analytics.summary': 'Tóm tắt',
    'analytics.totalIncome': 'Tổng thu nhập',
    'analytics.totalExpenses': 'Tổng chi tiêu',
    'analytics.netSavings': 'Tiết kiệm ròng',
    
    // Categories
    'category.food': 'Ăn uống',
    'category.grocery': 'Tạp hóa',
    'category.entertainment': 'Giải trí',
    'category.subscriptions': 'Đăng ký',
    'category.gas': 'Xăng dầu',
    'category.electricity': 'Điện',
    'category.water': 'Nước',
    'category.gifts': 'Quà tặng',
    'category.transportation': 'Di chuyển',
    'category.healthcare': 'Y tế',
    'category.shopping': 'Mua sắm',
    'category.education': 'Giáo dục',
    'category.other': 'Khác',
    
    // Labels
    'label.must-have': 'Cần thiết',
    'label.nice-to-have': 'Nên có',
    'label.unnecessary': 'Không cần thiết',
    
    // Profile
    'profile.title': 'Hồ sơ',
    'profile.settings': 'Cài đặt',
    'profile.language': 'Ngôn ngữ',
    'profile.theme': 'Giao diện',
    'profile.signOut': 'Đăng xuất',
    
    // Authentication
    'auth.signIn': 'Đăng nhập',
    'auth.signUp': 'Đăng ký',
    'auth.email': 'Email',
    'auth.password': 'Mật khẩu',
    'auth.name': 'Tên',
    'auth.signInWithGoogle': 'Đăng nhập với Google',
    
    // Common
    'common.save': 'Lưu',
    'common.cancel': 'Hủy',
    'common.delete': 'Xóa',
    'common.edit': 'Sửa',
    'common.amount': 'Số tiền',
    'common.description': 'Mô tả',
    'common.category': 'Danh mục',
    'common.priority': 'Độ ưu tiên',
    'common.date': 'Ngày',
  },
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>('en');

  useEffect(() => {
    loadLanguage();
  }, []);

  const loadLanguage = async () => {
    try {
      const savedLanguage = await AsyncStorage.getItem('language');
      if (savedLanguage) {
        setLanguageState(savedLanguage as Language);
      } else {
        // Detect system language
        const systemLanguage = Localization.locale.startsWith('vi') ? 'vi' : 'en';
        setLanguageState(systemLanguage);
      }
    } catch (error) {
      console.error('Error loading language:', error);
    }
  };

  const setLanguage = async (newLanguage: Language) => {
    try {
      setLanguageState(newLanguage);
      await AsyncStorage.setItem('language', newLanguage);
    } catch (error) {
      console.error('Error saving language:', error);
    }
  };

  const t = (key: string): string => {
    return translations[language][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}