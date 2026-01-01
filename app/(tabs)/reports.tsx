import { IconSymbol } from '@/components/ui/icon-symbol';
import { useAuth } from '@/context/AuthContext';
import api from '@/services/api';
import { ApiResponse, ReportData } from '@/services/types';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function ReportsScreen() {
  const [view, setView] = useState<'daily' | 'monthly'>('daily');
  const [date, setDate] = useState(new Date());
  const [showPicker, setShowPicker] = useState(false);
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { showAlert } = useAuth();

  useFocusEffect(
    useCallback(() => {
      fetchReport();
    }, [view, date])
  );

  const fetchReport = async () => {
    setIsLoading(true);
    try {
      const endpoint = view === 'daily' ? '/reports/daily' : '/reports/monthly';
      
      let params = {};
      if (view === 'daily') {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        params = { date: `${year}-${month}-${day}` };
      } else {
        params = { 
          month: date.getMonth() + 1,
          year: date.getFullYear()
        };
      }
      
      const response = await api.get<ApiResponse<any>>(endpoint, { params });
      
      if (response.data.error) {
        showAlert({ title: 'Error', message: response.data.message, type: 'error' });
        return;
      }
      
      // Handle array vs object response structures
      const data = Array.isArray(response.data.data) 
        ? response.data.data[0] 
        : response.data.data;
        
      setReportData(data || null);
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to fetch report data';
      showAlert({ title: 'Error', message: message, type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  const onDateChange = (event: any, selectedDate?: Date) => {
    setShowPicker(false);
    if (selectedDate) setDate(selectedDate);
  };

  const getDisplayText = () => {
    if (view === 'daily') return date.toLocaleDateString();
    return date.toLocaleString('default', { month: 'long', year: 'numeric' });
  };

  const formatAmount = (amount: any) => {
    if (amount === undefined || amount === null) return '0.00';
    try {
      return parseFloat(amount.toString()).toFixed(2);
    } catch {
      return '0.00';
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.tabBar}>
        <TouchableOpacity 
          style={[styles.tab, view === 'daily' && styles.activeTab]} 
          onPress={() => setView('daily')}
        >
          <Text style={[styles.tabText, view === 'daily' && styles.activeTabText]}>Daily</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tab, view === 'monthly' && styles.activeTab]} 
          onPress={() => setView('monthly')}
        >
          <Text style={[styles.tabText, view === 'monthly' && styles.activeTabText]}>Monthly</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.dateSelector} onPress={() => setShowPicker(true)}>
        <IconSymbol name="calendar" size={20} color="#007bff" />
        <Text style={styles.dateText}>{getDisplayText()}</Text>
      </TouchableOpacity>

      {showPicker && (
        <DateTimePicker
          value={date}
          mode="date"
          display="default"
          onChange={onDateChange}
        />
      )}

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#007bff" />
        </View>
      ) : reportData ? (
        <FlatList
          data={reportData.products}
          keyExtractor={(item, index) => `${item.name}-${index}`}
          ListHeaderComponent={() => (
            <View style={styles.headerSection}>
              <View style={styles.statsRow}>
                <View style={[styles.statCard, { flex: 1, marginRight: 8 }]}>
                  <Text style={styles.statLabel}>Orders</Text>
                  <Text style={styles.statValue}>{reportData.total_orders}</Text>
                </View>
                <View style={[styles.statCard, { flex: 1.5, marginLeft: 8 }]}>
                  <Text style={styles.statLabel}>Total Sales</Text>
                  <Text style={[styles.statValue, { color: '#28a745' }]}>
                    ₹{formatAmount(reportData.total_amount)}
                  </Text>
                </View>
              </View>
              <Text style={styles.breakdownTitle}>Product Breakdown</Text>
            </View>
          )}
          renderItem={({ item }) => (
            <View style={styles.productRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.productName}>{item.name}</Text>
                <Text style={styles.productQty}>{item.quantity} units sold</Text>
              </View>
              <Text style={styles.productAmount}>₹{formatAmount(item.amount)}</Text>
            </View>
          )}
          contentContainerStyle={styles.listContent}
          onRefresh={fetchReport}
          refreshing={isLoading}
          ListEmptyComponent={() => (
            <View style={styles.centered}>
              <Text style={styles.emptyText}>No product sales for this period</Text>
            </View>
          )}
        />
      ) : (
        <View style={styles.centered}>
          <Text>No data available</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  centered: {
    padding: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    padding: 4,
    margin: 16,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 8,
  },
  activeTab: {
    backgroundColor: '#007bff',
  },
  tabText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6c757d',
  },
  activeTabText: {
    color: '#fff',
  },
  dateSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#dee2e6',
  },
  dateText: {
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 12,
    color: '#1a1a1a',
  },
  headerSection: {
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: 24,
  },
  statCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#6c757d',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1a1a1a',
  },
  breakdownTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#495057',
    marginBottom: 12,
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
  },
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  productName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  productQty: {
    fontSize: 13,
    color: '#6c757d',
    marginTop: 2,
  },
  productAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  emptyText: {
    color: '#6c757d',
    fontSize: 14,
  },
});
