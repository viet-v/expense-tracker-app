import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useExpenses, Expense, ExpenseCategory, ExpenseLabel } from '@/contexts/ExpenseContext';
import { Filter, Plus, Edit, Trash2 } from 'lucide-react-native';

export default function ExpensesScreen() {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const { expenses, addExpense, updateExpense, deleteExpense } = useExpenses();
  
  const [filterCategory, setFilterCategory] = useState<ExpenseCategory | 'all'>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [formData, setFormData] = useState({
    amount: '',
    description: '',
    category: 'other' as ExpenseCategory,
    label: 'nice-to-have' as ExpenseLabel,
  });

  const categories: ExpenseCategory[] = [
    'food', 'grocery', 'entertainment', 'subscriptions', 'gas', 
    'electricity', 'water', 'gifts', 'transportation', 'healthcare', 
    'shopping', 'education', 'other'
  ];

  const labels: ExpenseLabel[] = ['must-have', 'nice-to-have', 'unnecessary'];

  const filteredExpenses = filterCategory === 'all' 
    ? expenses 
    : expenses.filter(expense => expense.category === filterCategory);

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getCategoryIcon = (category: ExpenseCategory) => {
    // In a real app, you'd use different icons for each category
    return '🏷️';
  };

  const getLabelColor = (label: ExpenseLabel) => {
    switch (label) {
      case 'must-have':
        return colors.success;
      case 'nice-to-have':
        return colors.warning;
      case 'unnecessary':
        return colors.error;
      default:
        return colors.textSecondary;
    }
  };

  const handleAddExpense = () => {
    if (!formData.amount || !formData.description) return;
    
    addExpense({
      amount: parseFloat(formData.amount),
      description: formData.description,
      category: formData.category,
      label: formData.label,
      date: new Date().toISOString(),
    });
    
    resetForm();
    setShowAddModal(false);
  };

  const handleEditExpense = () => {
    if (!editingExpense || !formData.amount || !formData.description) return;
    
    updateExpense(editingExpense.id, {
      amount: parseFloat(formData.amount),
      description: formData.description,
      category: formData.category,
      label: formData.label,
    });
    
    resetForm();
    setEditingExpense(null);
  };

  const resetForm = () => {
    setFormData({
      amount: '',
      description: '',
      category: 'other',
      label: 'nice-to-have',
    });
  };

  const openEditModal = (expense: Expense) => {
    setFormData({
      amount: expense.amount.toString(),
      description: expense.description,
      category: expense.category,
      label: expense.label,
    });
    setEditingExpense(expense);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>
          {t('expenses.title')}
        </Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={[styles.headerButton, { backgroundColor: colors.surface }]}
            onPress={() => {/* Filter modal */}}
          >
            <Filter size={20} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.headerButton, { backgroundColor: colors.primary }]}
            onPress={() => setShowAddModal(true)}
          >
            <Plus size={20} color="white" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Category Filter */}
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={styles.categoryFilter}
        contentContainerStyle={styles.categoryFilterContent}
      >
        <TouchableOpacity
          style={[
            styles.categoryChip,
            { backgroundColor: filterCategory === 'all' ? colors.primary : colors.surface }
          ]}
          onPress={() => setFilterCategory('all')}
        >
          <Text style={[
            styles.categoryChipText,
            { color: filterCategory === 'all' ? 'white' : colors.text }
          ]}>
            {t('expenses.all')}
          </Text>
        </TouchableOpacity>
        {categories.map(category => (
          <TouchableOpacity
            key={category}
            style={[
              styles.categoryChip,
              { backgroundColor: filterCategory === category ? colors.primary : colors.surface }
            ]}
            onPress={() => setFilterCategory(category)}
          >
            <Text style={[
              styles.categoryChipText,
              { color: filterCategory === category ? 'white' : colors.text }
            ]}>
              {t(`category.${category}`)}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Expenses List */}
      <ScrollView style={styles.expensesList} showsVerticalScrollIndicator={false}>
        {filteredExpenses.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {t('expenses.noExpenses')}
            </Text>
          </View>
        ) : (
          filteredExpenses.map(expense => (
            <View key={expense.id} style={[styles.expenseCard, { backgroundColor: colors.surface }]}>
              <View style={styles.expenseHeader}>
                <View style={styles.expenseInfo}>
                  <Text style={[styles.expenseDescription, { color: colors.text }]}>
                    {expense.description}
                  </Text>
                  <Text style={[styles.expenseCategory, { color: colors.textSecondary }]}>
                    {getCategoryIcon(expense.category)} {t(`category.${expense.category}`)}
                  </Text>
                </View>
                <View style={styles.expenseActions}>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => openEditModal(expense)}
                  >
                    <Edit size={16} color={colors.textSecondary} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => deleteExpense(expense.id)}
                  >
                    <Trash2 size={16} color={colors.error} />
                  </TouchableOpacity>
                </View>
              </View>
              
              <View style={styles.expenseDetails}>
                <Text style={[styles.expenseAmount, { color: colors.text }]}>
                  {formatAmount(expense.amount)}
                </Text>
                <View style={styles.expenseMetadata}>
                  <View style={[styles.labelChip, { backgroundColor: getLabelColor(expense.label) }]}>
                    <Text style={[styles.labelChipText, { color: 'white' }]}>
                      {t(`label.${expense.label}`)}
                    </Text>
                  </View>
                  <Text style={[styles.expenseDate, { color: colors.textSecondary }]}>
                    {formatDate(expense.date)}
                  </Text>
                </View>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* Add/Edit Modal */}
      <Modal
        visible={showAddModal || !!editingExpense}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={[styles.modalContainer, { backgroundColor: colors.background }]}>
          <View style={styles.modalHeader}>
            <TouchableOpacity
              onPress={() => {
                setShowAddModal(false);
                setEditingExpense(null);
                resetForm();
              }}
            >
              <Text style={[styles.modalCancel, { color: colors.textSecondary }]}>
                {t('common.cancel')}
              </Text>
            </TouchableOpacity>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {editingExpense ? t('common.edit') : t('home.addExpense')}
            </Text>
            <TouchableOpacity
              onPress={editingExpense ? handleEditExpense : handleAddExpense}
            >
              <Text style={[styles.modalSave, { color: colors.primary }]}>
                {t('common.save')}
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <View style={styles.formGroup}>
              <Text style={[styles.formLabel, { color: colors.text }]}>
                {t('common.amount')}
              </Text>
              <TextInput
                style={[styles.formInput, { backgroundColor: colors.surface, color: colors.text }]}
                value={formData.amount}
                onChangeText={(text) => setFormData(prev => ({ ...prev, amount: text }))}
                placeholder="0.00"
                keyboardType="numeric"
                placeholderTextColor={colors.textSecondary}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.formLabel, { color: colors.text }]}>
                {t('common.description')}
              </Text>
              <TextInput
                style={[styles.formInput, { backgroundColor: colors.surface, color: colors.text }]}
                value={formData.description}
                onChangeText={(text) => setFormData(prev => ({ ...prev, description: text }))}
                placeholder="Enter description"
                placeholderTextColor={colors.textSecondary}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.formLabel, { color: colors.text }]}>
                {t('common.category')}
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.optionList}>
                  {categories.map(category => (
                    <TouchableOpacity
                      key={category}
                      style={[
                        styles.optionChip,
                        { 
                          backgroundColor: formData.category === category ? colors.primary : colors.surface,
                          borderColor: colors.border,
                        }
                      ]}
                      onPress={() => setFormData(prev => ({ ...prev, category }))}
                    >
                      <Text style={[
                        styles.optionChipText,
                        { color: formData.category === category ? 'white' : colors.text }
                      ]}>
                        {t(`category.${category}`)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.formLabel, { color: colors.text }]}>
                {t('common.priority')}
              </Text>
              <View style={styles.optionList}>
                {labels.map(label => (
                  <TouchableOpacity
                    key={label}
                    style={[
                      styles.optionChip,
                      { 
                        backgroundColor: formData.label === label ? getLabelColor(label) : colors.surface,
                        borderColor: colors.border,
                      }
                    ]}
                    onPress={() => setFormData(prev => ({ ...prev, label }))}
                  >
                    <Text style={[
                      styles.optionChipText,
                      { color: formData.label === label ? 'white' : colors.text }
                    ]}>
                      {t(`label.${label}`)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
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
  },
  title: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryFilter: {
    maxHeight: 50,
  },
  categoryFilterContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  categoryChipText: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
  },
  expensesList: {
    flex: 1,
    padding: 16,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  emptyText: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
  },
  expenseCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  expenseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  expenseInfo: {
    flex: 1,
  },
  expenseDescription: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 4,
  },
  expenseCategory: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  expenseActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    padding: 4,
  },
  expenseDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  expenseAmount: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
  },
  expenseMetadata: {
    alignItems: 'flex-end',
    gap: 4,
  },
  labelChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  labelChipText: {
    fontSize: 12,
    fontFamily: 'Inter-Medium',
  },
  expenseDate: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: 'Inter-SemiBold',
  },
  modalCancel: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
  },
  modalSave: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  modalContent: {
    flex: 1,
    padding: 16,
  },
  formGroup: {
    marginBottom: 24,
  },
  formLabel: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 8,
  },
  formInput: {
    padding: 16,
    borderRadius: 12,
    fontSize: 16,
    fontFamily: 'Inter-Regular',
  },
  optionList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  optionChipText: {
    fontSize: 14,
    fontFamily: 'Inter-Medium',
  },
});