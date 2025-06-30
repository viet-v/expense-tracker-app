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
    labelColor: (opacity = 1) => colors.text + Math.floor(opacity * 255).toString(16).padStart(2, '0'),
    strokeWidth: 2,
    barPercentage: 0.5,
    useShadowColorFromDataset: false,
    decimalPlaces: 0,
    propsForDots: {
      r: '6',
      strokeWidth: '2',
      stroke: colors.primary,
    },
  };

  const monthlyTotal = getMonthlyTotal();
  const mustHaveTotal = getTotalByLabel('must-have');
  const unnecessaryTotal = getTotalByLabel('unnecessary');
  const savingsOpportunity = unnecessaryTotal;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Hidden SVG component to ensure react-native-svg is properly initialized */}
      <Svg height="0" width="0" />
      
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>
            {t('analytics.title')}
          </Text>
        </View>

        {/* Overview Cards */}
        <View style={styles.overviewContainer}>
          <View style={[styles.overviewCard, { backgroundColor: colors.surface }]}>
            <View style={styles.cardHeader}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                Monthly Total
              </Text>
              <DollarSign size={20} color={colors.primary} />
            </View>
            <Text style={[styles.cardAmount, { color: colors.primary }]}>
              {formatAmount(monthlyTotal)}
            </Text>
            <View style={styles.trendContainer}>
              <TrendingUp size={14} color={colors.success} />
              <Text style={[styles.trendText, { color: colors.success }]}>
                +5.2% vs last month
              </Text>
            </View>
          </View>

          <View style={[styles.overviewCard, { backgroundColor: colors.surface }]}>
            <View style={styles.cardHeader}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                Savings Opportunity
              </Text>
              <Target size={20} color={colors.warning} />
            </View>
            <Text style={[styles.cardAmount, { color: colors.warning }]}>
              {formatAmount(savingsOpportunity)}
            </Text>
            <Text style={[styles.cardSubtext, { color: colors.textSecondary }]}>
              From unnecessary expenses
            </Text>
          </View>
        </View>

        {/* Spending by Category */}
        {categoryData.length > 0 && (
          <View style={[styles.chartContainer, { backgroundColor: colors.surface }]}>
            <Text style={[styles.chartTitle, { color: colors.text }]}>
              {t('analytics.byCategory')}
            </Text>
            <PieChart
              data={categoryData}
              width={screenWidth - 64}
              height={220}
              chartConfig={chartConfig}
              accessor="population"
              backgroundColor="transparent"
              paddingLeft="15"
              absolute
            />
          </View>
        )}

        {/* Spending by Priority */}
        {labelData.length > 0 && (
          <View style={[styles.chartContainer, { backgroundColor: colors.surface }]}>
            <Text style={[styles.chartTitle, { color: colors.text }]}>
              {t('analytics.byLabel')}
            </Text>
            <PieChart
              data={labelData}
              width={screenWidth - 64}
              height={220}
              chartConfig={chartConfig}
              accessor="population"
              backgroundColor="transparent"
              paddingLeft="15"
              absolute
            />
          </View>
        )}

        {/* Monthly Trend */}
        <View style={[styles.chartContainer, { backgroundColor: colors.surface }]}>
          <Text style={[styles.chartTitle, { color: colors.text }]}>
            Monthly Trend
          </Text>
          <BarChart
            data={monthlyData}
            width={screenWidth - 64}
            height={220}
            chartConfig={chartConfig}
            verticalLabelRotation={0}
            showValuesOnTopOfBars
            fromZero
          />
        </View>

        {/* Insights */}
        <View style={[styles.insightsContainer, { backgroundColor: colors.surface }]}>
          <Text style={[styles.chartTitle, { color: colors.text }]}>
            {t('analytics.insights')}
          </Text>
          
          <View style={styles.insightsList}>
            <View style={styles.insightItem}>
              <View style={[styles.insightIcon, { backgroundColor: colors.success }]}>
                <TrendingUp size={16} color="white" />
              </View>
              <View style={styles.insightContent}>
                <Text style={[styles.insightTitle, { color: colors.text }]}>
                  Good Spending Control
                </Text>
                <Text style={[styles.insightDescription, { color: colors.textSecondary }]}>
                  {((mustHaveTotal / monthlyTotal) * 100).toFixed(0)}% of your spending is on essentials
                </Text>
              </View>
            </View>

            {savingsOpportunity > 0 && (
              <View style={styles.insightItem}>
                <View style={[styles.insightIcon, { backgroundColor: colors.warning }]}>
                  <Target size={16} color="white" />
                </View>
                <View style={styles.insightContent}>
                  <Text style={[styles.insightTitle, { color: colors.text }]}>
                    Savings Opportunity
                  </Text>
                  <Text style={[styles.insightDescription, { color: colors.textSecondary }]}>
                    You could save {formatAmount(savingsOpportunity)} by reducing unnecessary expenses
                  </Text>
                </View>
              </View>
            )}

            <View style={styles.insightItem}>
              <View style={[styles.insightIcon, { backgroundColor: colors.primary }]}>
                <DollarSign size={16} color="white" />
              </View>
              <View style={styles.insightContent}>
                <Text style={[styles.insightTitle, { color: colors.text }]}>
                  Top Category
                </Text>
                <Text style={[styles.insightDescription, { color: colors.textSecondary }]}>
                  Most spending in {categoryData.length > 0 ? categoryData[0].name : 'N/A'}
                </Text>
              </View>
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
  },
  scrollView: {
    flex: 1,
    padding: 16,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
  },
  overviewContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  overviewCard: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
  },
  cardAmount: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    marginBottom: 4,
  },
  cardSubtext: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
  },
  trendContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  trendText: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
    marginLeft: 4,
  },
  chartContainer: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
    alignItems: 'center',
  },
  chartTitle: {
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 16,
    alignSelf: 'flex-start',
  },
  insightsContainer: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
  },
  insightsList: {
    gap: 16,
  },
  insightItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  insightIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  insightContent: {
    flex: 1,
  },
  insightTitle: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 2,
  },
  insightDescription: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    lineHeight: 20,
  },
});