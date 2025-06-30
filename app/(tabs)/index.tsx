import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useExpenses } from '@/contexts/ExpenseContext';
import { useAuth } from '@/contexts/AuthContext';
import { Plus, DollarSign, TrendingUp, TrendingDown } from 'lucide-react-native';
import { router } from 'expo-router';

export default function HomeScreen() {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const { expenses, getMonthlyTotal } = useExpenses();
  const { user } = useAuth();

  const monthlyTotal = getMonthlyTotal();
  const recentExpenses = expenses.slice(0, 5);

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  if (!user) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.authPrompt}>
          <Text style={[styles.authTitle, { color: colors.text }]}>
            Welcome to Expense Tracker
          </Text>
          <TouchableOpacity
            style={[styles.authButton, { backgroundColor: colors.primary }]}
            onPress={() => router.push('/auth')}
          >
            <Text style={[styles.authButtonText, { color: 'white' }]}>
              Get Started
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>
            {t('home.title')}
          </Text>
          <Text style={[styles.greeting, { color: colors.textSecondary }]}>
            Hello, {user.name}!
          </Text>
        </View>

        {/* Monthly Spending Card */}
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <View style={styles.cardHeader}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>
              {t('home.monthlySpending')}
            </Text>
            <DollarSign size={24} color={colors.primary} />
          </View>
          <Text style={[styles.amount, { color: colors.primary }]}>
            {formatAmount(monthlyTotal)}
          </Text>
          <View style={styles.trendContainer}>
            <TrendingUp size={16} color={colors.success} />
            <Text style={[styles.trendText, { color: colors.success }]}>
              +5.2% from last month
            </Text>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <TouchableOpacity
            style={[styles.quickActionButton, { backgroundColor: colors.primary }]}
            onPress={() => router.push('/scanner')}
          >
            <Plus size={24} color="white" />
            <Text style={[styles.quickActionText, { color: 'white' }]}>
              {t('home.addExpense')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Recent Expenses */}
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            {t('home.recentExpenses')}
          </Text>
          {recentExpenses.length === 0 ? (
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              No expenses yet. Start by adding your first expense!
            </Text>
          ) : (
            recentExpenses.map((expense) => (
              <View key={expense.id} style={[styles.expenseItem, { borderBottomColor: colors.border }]}>
                <View style={styles.expenseInfo}>
                  <Text style={[styles.expenseDescription, { color: colors.text }]}>
                    {expense.description}
                  </Text>
                  <Text style={[styles.expenseDate, { color: colors.textSecondary }]}>
                    {formatDate(expense.date)}
                  </Text>
                </View>
                <Text style={[styles.expenseAmount, { color: colors.text }]}>
                  {formatAmount(expense.amount)}
                </Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
    padding: 16,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontFamily: 'Inter-Bold',
    marginBottom: 4,
  },
  greeting: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
  },
  card: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
  },
  amount: {
    fontSize: 32,
    fontFamily: 'Inter-Bold',
    marginBottom: 8,
  },
  trendContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  trendText: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
    marginLeft: 4,
  },
  quickActions: {
    marginBottom: 16,
  },
  quickActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
  },
  quickActionText: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    marginLeft: 8,
  },
  expenseItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  expenseInfo: {
    flex: 1,
  },
  expenseDescription: {
    fontSize: 16,
    fontFamily: 'Inter-Medium',
    marginBottom: 2,
  },
  expenseDate: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  expenseAmount: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  emptyText: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
    marginTop: 20,
  },
  authPrompt: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  authTitle: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    textAlign: 'center',
    marginBottom: 32,
  },
  authButton: {
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
  },
  authButtonText: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
});