import 'react-native-svg';
import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PieChart, BarChart } from 'react-native-chart-kit';
import { Svg } from 'react-native-svg';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useExpenses, ExpenseCategory, ExpenseLabel } from '@/contexts/ExpenseContext';
import { TrendingUp, TrendingDown, DollarSign, Target } from 'lucide-react-native';

const screenWidth = Dimensions.get('window').width;

export default function AnalyticsScreen() {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const { expenses, getTotalByCategory, getTotalByLabel, getMonthlyTotal } = useExpenses();

  const categories: ExpenseCategory[] = [
    'food', 'grocery', 'entertainment', 'subscriptions', 'transportation', 'other'
  ];

  const labels: ExpenseLabel[] = ['must-have', 'nice-to-have', 'unnecessary'];

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  // Category spending data
  const categoryData = categories.map((category, index) => ({
    name: t(`category.${category}`),
    population: getTotalByCategory(category),
    color: [colors.chart1, colors.chart2, colors.chart3, colors.chart4, colors.primary, colors.warning][index % 6],
    legendFontColor: colors.text,
    legendFontSize: 12,
  })).filter(item => item.population > 0);

  // Label spending data
  const labelData = labels.map((label, index) => ({
    name: t(`label.${label}`),
    population: getTotalByLabel(label),
    color: [colors.success, colors.warning, colors.error][index],
    legendFontColor: colors.text,
    legendFontSize: 12,
  })).filter(item => item.population > 0);

  // Monthly trend data (mock data)
  const monthlyData = {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
    datasets: [
      {
        data: [1200, 1400, 1100, 1600, 1300, getMonthlyTotal()],
        color: (opacity = 1) => colors.primary + Math.floor(opacity * 255).toString(16).padStart(2, '0'),
        strokeWidth: 3,
      },
    ],
  };

  const chartConfig = {
    backgroundGradientFrom: colors.surface,
    backgroundGradientTo: colors.surface,
    color: (opacity = 1) => colors.primary + Math.floor(opacity * 255).toString(16).padStart(2, '0'),
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView>
        <View style={styles.container}>
          <Text style={[styles.title, { color: colors.text }]}>{t('analytics.title')}</Text>

          <View style={styles.chartContainer}>
            <Text style={[styles.chartTitle, { color: colors.text }]}>{t('analytics.categorySpending')}</Text>
            <PieChart
              data={categoryData}
              width={screenWidth}
              height={220}
              chartConfig={chartConfig}
              accessor="population"
              backgroundColor="transparent"
              paddingLeft="15"
              absolute
            />
          </View>

          <View style={styles.chartContainer}>
            <Text style={[styles.chartTitle, { color: colors.text }]}>{t('analytics.labelSpending')}</Text>
            <PieChart
              data={labelData}
              width={screenWidth}
              height={220}
              chartConfig={chartConfig}
              accessor="population"
              backgroundColor="transparent"
              paddingLeft="15"
              absolute
            />
          </View>

          <View style={styles.chartContainer}>
            <Text style={[styles.chartTitle, { color: colors.text }]}>{t('analytics.monthlyTrends')}</Text>
            <BarChart
              data={monthlyData}
              width={screenWidth}
              height={220}
              chartConfig={chartConfig}
              verticalLabelRotation={0}
              fromZero
              yAxisLabel=""
              yAxisSuffix=""
            />
          </View>

          <View style={styles.summaryContainer}>
            <Text style={[styles.summaryTitle, { color: colors.text }]}>{t('analytics.summary')}</Text>
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryLabel, { color: colors.text }]}>{t('analytics.totalIncome')}</Text>
              <Text style={[styles.summaryValue, { color: colors.success }]}>{formatAmount(5000)}</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryLabel, { color: colors.text }]}>{t('analytics.totalExpenses')}</Text>
              <Text style={[styles.summaryValue, { color: colors.error }]}>{formatAmount(3000)}</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryLabel, { color: colors.text }]}>{t('analytics.netSavings')}</Text>
              <Text style={[styles.summaryValue, { color: colors.primary }]}>{formatAmount(2000)}</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  chartContainer: {
    marginBottom: 32,
    borderRadius: 8,
    overflow: 'hidden',
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  summaryContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderRadius: 8,
    padding: 16,
    elevation: 2,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  summaryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 16,
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: '500',
  },
});