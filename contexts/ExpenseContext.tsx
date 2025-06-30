import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Expense {
  id: string;
  amount: number;
  description: string;
  category: ExpenseCategory;
  label: ExpenseLabel;
  date: string;
  imageUri?: string;
  notes?: string;
}

export type ExpenseCategory = 
  | 'food' 
  | 'grocery' 
  | 'entertainment' 
  | 'subscriptions' 
  | 'gas' 
  | 'electricity' 
  | 'water' 
  | 'gifts' 
  | 'transportation' 
  | 'healthcare' 
  | 'shopping' 
  | 'education' 
  | 'other';

export type ExpenseLabel = 'must-have' | 'nice-to-have' | 'unnecessary';

interface ExpenseContextType {
  expenses: Expense[];
  addExpense: (expense: Omit<Expense, 'id'>) => void;
  updateExpense: (id: string, expense: Partial<Expense>) => void;
  deleteExpense: (id: string) => void;
  getExpensesByCategory: (category: ExpenseCategory) => Expense[];
  getExpensesByLabel: (label: ExpenseLabel) => Expense[];
  getTotalByCategory: (category: ExpenseCategory) => number;
  getTotalByLabel: (label: ExpenseLabel) => number;
  getMonthlyTotal: () => number;
}

const ExpenseContext = createContext<ExpenseContextType | undefined>(undefined);

export function ExpenseProvider({ children }: { children: React.ReactNode }) {
  const [expenses, setExpenses] = useState<Expense[]>([]);

  useEffect(() => {
    loadExpenses();
  }, []);

  const loadExpenses = async () => {
    try {
      const savedExpenses = await AsyncStorage.getItem('expenses');
      if (savedExpenses) {
        setExpenses(JSON.parse(savedExpenses));
      } else {
        // Add some sample data
        const sampleExpenses: Expense[] = [
          {
            id: '1',
            amount: 45.50,
            description: 'Grocery shopping',
            category: 'grocery',
            label: 'must-have',
            date: new Date().toISOString(),
          },
          {
            id: '2',
            amount: 15.99,
            description: 'Netflix subscription',
            category: 'subscriptions',
            label: 'nice-to-have',
            date: new Date(Date.now() - 86400000).toISOString(),
          },
          {
            id: '3',
            amount: 120.00,
            description: 'Dinner at restaurant',
            category: 'food',
            label: 'unnecessary',
            date: new Date(Date.now() - 172800000).toISOString(),
          },
        ];
        setExpenses(sampleExpenses);
        await AsyncStorage.setItem('expenses', JSON.stringify(sampleExpenses));
      }
    } catch (error) {
      console.error('Error loading expenses:', error);
    }
  };

  const saveExpenses = async (newExpenses: Expense[]) => {
    try {
      await AsyncStorage.setItem('expenses', JSON.stringify(newExpenses));
    } catch (error) {
      console.error('Error saving expenses:', error);
    }
  };

  const addExpense = (expense: Omit<Expense, 'id'>) => {
    const newExpense: Expense = {
      ...expense,
      id: Date.now().toString(),
    };
    const updatedExpenses = [newExpense, ...expenses];
    setExpenses(updatedExpenses);
    saveExpenses(updatedExpenses);
  };

  const updateExpense = (id: string, updatedExpense: Partial<Expense>) => {
    const updatedExpenses = expenses.map(expense =>
      expense.id === id ? { ...expense, ...updatedExpense } : expense
    );
    setExpenses(updatedExpenses);
    saveExpenses(updatedExpenses);
  };

  const deleteExpense = (id: string) => {
    const updatedExpenses = expenses.filter(expense => expense.id !== id);
    setExpenses(updatedExpenses);
    saveExpenses(updatedExpenses);
  };

  const getExpensesByCategory = (category: ExpenseCategory) => {
    return expenses.filter(expense => expense.category === category);
  };

  const getExpensesByLabel = (label: ExpenseLabel) => {
    return expenses.filter(expense => expense.label === label);
  };

  const getTotalByCategory = (category: ExpenseCategory) => {
    return expenses
      .filter(expense => expense.category === category)
      .reduce((total, expense) => total + expense.amount, 0);
  };

  const getTotalByLabel = (label: ExpenseLabel) => {
    return expenses
      .filter(expense => expense.label === label)
      .reduce((total, expense) => total + expense.amount, 0);
  };

  const getMonthlyTotal = () => {
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    return expenses
      .filter(expense => {
        const expenseDate = new Date(expense.date);
        return expenseDate.getMonth() === currentMonth && expenseDate.getFullYear() === currentYear;
      })
      .reduce((total, expense) => total + expense.amount, 0);
  };

  return (
    <ExpenseContext.Provider value={{
      expenses,
      addExpense,
      updateExpense,
      deleteExpense,
      getExpensesByCategory,
      getExpensesByLabel,
      getTotalByCategory,
      getTotalByLabel,
      getMonthlyTotal,
    }}>
      {children}
    </ExpenseContext.Provider>
  );
}

export function useExpenses() {
  const context = useContext(ExpenseContext);
  if (context === undefined) {
    throw new Error('useExpenses must be used within an ExpenseProvider');
  }
  return context;
}