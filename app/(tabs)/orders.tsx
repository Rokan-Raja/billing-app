import { IconSymbol } from '@/components/ui/icon-symbol';
import { useAuth } from '@/context/AuthContext';
import api from '@/services/api';
import { ApiResponse, PaginatedData } from '@/services/types';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface Order {
  id: number;
  total_amount: string;
  created_at: string;
  items_count: number;
}

export default function OrdersScreen() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isMoreLoading, setIsMoreLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const router = useRouter();
  const { showAlert } = useAuth();

  useFocusEffect(
    useCallback(() => {
      fetchOrders(1, false);
    }, [])
  );

  const fetchOrders = async (pageNumber: number = 1, shouldAppend: boolean = false) => {
    if (pageNumber > 1) setIsMoreLoading(true);
    else setIsLoading(true);

    try {
      const response = await api.get<ApiResponse<PaginatedData<Order>>>(`/orders?page=${pageNumber}`);
      
      if (response.data.error) {
        showAlert({ title: 'Error', message: response.data.message, type: 'error' });
        return;
      }

      const { data, current_page, last_page } = response.data.data;
      
      if (shouldAppend) {
        setOrders(prev => [...prev, ...data]);
      } else {
        setOrders(data);
      }
      
      setPage(current_page);
      setLastPage(last_page);
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to fetch orders';
      showAlert({ title: 'Error', message: message, type: 'error' });
    } finally {
      setIsLoading(false);
      setIsMoreLoading(false);
    }
  };

  const handleRefresh = () => {
    fetchOrders(1, false);
  };

  const handleLoadMore = () => {
    if (!isMoreLoading && page < lastPage) {
      fetchOrders(page + 1, true);
    }
  };

  const renderOrderItem = ({ item }: { item: Order }) => (
    <TouchableOpacity 
      style={styles.orderCard} 
      onPress={() => router.push(`/orders/${item?.id}` as any)}
    >
      <View style={styles.orderHeader}>
        <Text style={styles.orderId}>Order #{item?.id}</Text>
        <Text style={styles.orderDate}>{item?.created_at ? new Date(item.created_at).toLocaleDateString() : 'N/A'}</Text>
      </View>
      <View style={styles.orderFooter}>
        <Text style={styles.itemCount}>{item?.items_count} items</Text>
        <Text style={styles.orderTotal}>{item?.total_amount ? `₹${parseFloat(item.total_amount).toFixed(2)}` : '₹0.00'}</Text>
      </View>
    </TouchableOpacity>
  );

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#007bff" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={orders}
        keyExtractor={(item, index) => `${item.id}-${index}`}
        renderItem={renderOrderItem}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No orders found</Text>
            </View>
          ) : null
        }
        onRefresh={handleRefresh}
        refreshing={isLoading}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        ListFooterComponent={() => (
          isMoreLoading ? (
            <View style={{ padding: 20 }}>
              <ActivityIndicator color="#007bff" />
            </View>
          ) : null
        )}
      />
      <TouchableOpacity 
        style={styles.fab} 
        onPress={() => router.push('/(tabs)/sales' as any)}
      >
        <IconSymbol name="plus" size={30} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: 16,
  },
  orderCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  orderId: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  orderDate: {
    fontSize: 14,
    color: '#6c757d',
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#f1f3f5',
    paddingTop: 12,
  },
  itemCount: {
    fontSize: 16,
    color: '#495057',
  },
  orderTotal: {
    fontSize: 20,
    fontWeight: '700',
    color: '#28a745',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 100,
  },
  emptyText: {
    fontSize: 16,
    color: '#6c757d',
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#007bff',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
});
