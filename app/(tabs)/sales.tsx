import { IconSymbol } from '@/components/ui/icon-symbol';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import api from '@/services/api';
import { ApiResponse, PaginatedData, Product } from '@/services/types';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

export default function SalesScreen() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isMoreLoading, setIsMoreLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [search, setSearch] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isInitialMount, setIsInitialMount] = useState(true);
  const { addToCart, cartItems, updateQuantity, setItemQuantity, totalAmount, totalItemsCount } = useCart();
  const { showAlert } = useAuth();

  useFocusEffect(
    useCallback(() => {
      fetchProducts(1, false);
    }, [])
  );

  useEffect(() => {
    if (isInitialMount) {
      setIsInitialMount(false);
      return;
    }

    const timer = setTimeout(() => {
      fetchProducts(1, false);
    }, 500);

    return () => clearTimeout(timer);
  }, [search]);

  const fetchProducts = async (pageNumber: number = 1, shouldAppend: boolean = false) => {
    if (pageNumber > 1) setIsMoreLoading(true);
    else setIsLoading(true);

    try {
      const response = await api.get<ApiResponse<PaginatedData<Product>>>(`/products?page=${pageNumber}&search=${search}`);
      if (response.data.error) {
        showAlert({ title: 'Error', message: response.data.message, type: 'error' });
        return;
      }

      const { data, current_page, last_page } = response.data.data;

      if (shouldAppend) {
        setProducts(prev => [...prev, ...data]);
      } else {
        setProducts(data);
      }

      setPage(current_page);
      setLastPage(last_page);
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to fetch products';
      showAlert({ title: 'Error', message: message, type: 'error' });
    } finally {
      setIsLoading(false);
      setIsMoreLoading(false);
    }
  };

  const handleLoadMore = () => {
    if (!isMoreLoading && page < lastPage) {
      fetchProducts(page + 1, true);
    }
  };

  const renderProductItem = ({ item }: { item: Product }) => {
    const cartItem = cartItems.find(c => c.id === item.id);
    const quantity = cartItem ? cartItem.quantity : 0;

    const handleQuantityChange = (text: string) => {
      const newQty = parseInt(text) || 0;
      setItemQuantity(item, newQty);
    };

    return (
      <View style={styles.productCard}>
        <View style={{ flex: 1 }}>
          <Text style={styles.productName}>{item?.name}</Text>
          <Text style={styles.productPrice}>₹{item?.unit_price} <Text style={styles.bulkInfo}>(Bulk: ₹{item?.bulk_price} if ≥{item?.bulk_threshold})</Text></Text>
        </View>

        <View style={styles.quantityContainer}>
          <TouchableOpacity
            style={styles.qtyButton}
            onPress={() => setItemQuantity(item, quantity + 1)}
          >
            <IconSymbol name="plus" size={20} color="#fff" />
          </TouchableOpacity>

          <TextInput
            style={styles.qtyInput}
            value={quantity.toString()}
            onChangeText={handleQuantityChange}
            keyboardType="numeric"
            maxLength={3}
          />

          <TouchableOpacity
            style={[styles.qtyButton, styles.minusButton]}
            onPress={() => setItemQuantity(item, quantity - 1)}
          >
            <IconSymbol name="minus" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <View style={[
          styles.searchInputWrapper,
          isSearchFocused && styles.searchInputWrapperFocused
        ]}>
          <IconSymbol name="magnifyingglass" size={20} color={isSearchFocused ? '#007bff' : '#6c757d'} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search products..."
            placeholderTextColor="#999"
            value={search}
            onChangeText={setSearch}
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setIsSearchFocused(false)}
            underlineColorAndroid="transparent"
            returnKeyType="search"
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => { setSearch(''); fetchProducts(1, false); }}>
              <IconSymbol name="minus.circle" size={20} color="#6c757d" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {isLoading && page === 1 ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#007bff" />
        </View>
      ) : (
        <FlatList
          style={{ flex: 1 }}
          data={products}
          keyExtractor={(item, index) => `${item.id}-${index}`}
          renderItem={renderProductItem}
          contentContainerStyle={styles.listContent}
          onRefresh={() => fetchProducts(1, false)}
          refreshing={isLoading && page === 1}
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
      )}

      {/* Footer "Order Now" Button */}
      {totalItemsCount > 0 && (
        <View style={styles.footer}>
          <View>
            <Text style={styles.footerText}>Total Items: {totalItemsCount}</Text>
            <Text style={styles.footerTotal}>₹{totalAmount.toFixed(2)}</Text>
          </View>
          <TouchableOpacity
            style={styles.footerButton}
            onPress={() => router.push('/cart' as any)}
          >
            <Text style={styles.footerButtonText}>Order Now</Text>
            <IconSymbol name="chevron.right" size={20} color="#fff" />
          </TouchableOpacity>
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
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#ffc107', // Contrasting color for quick order
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    zIndex: 100,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: 16,
  },
  productCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  productName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  productPrice: {
    fontSize: 16,
    color: '#007bff',
    fontWeight: '500',
    marginTop: 4,
  },
  addButton: {
    backgroundColor: '#007bff',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  addButtonText: {
    color: '#fff',
    fontWeight: '600',
    marginLeft: 8,
  },
  quantityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#007bff',
  },
  qtyButton: {
    padding: 8,
    backgroundColor: '#007bff',
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 6,
  },
  minusButton: {
    backgroundColor: '#dc3545',
  },
  qtyInput: {
    width: 40,
    height: 36,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
    marginHorizontal: 0,
    padding: 0,
  },
  cartContainer: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  cartTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 16,
  },
  cartItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f3f5',
  },
  cartItemName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  cartItemPrice: {
    fontSize: 14,
    color: '#6c757d',
    marginTop: 2,
  },
  bulkBadge: {
    color: '#28a745',
    fontWeight: '600',
    fontSize: 12,
  },
  bulkInfo: {
    fontSize: 12,
    color: '#6c757d',
    fontWeight: 'normal',
  },
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 20,
    padding: 4,
  },
  quantityText: {
    fontSize: 16,
    fontWeight: '700',
    marginHorizontal: 12,
    minWidth: 24,
    textAlign: 'center',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#dee2e6',
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: '700',
  },
  totalValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#28a745',
  },
  submitButton: {
    backgroundColor: '#28a745',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 20,
  },
  searchContainer: {
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f3f5',
  },
  searchInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    paddingHorizontal: 12,
    borderWidth: 0,
  },
  searchInputWrapperFocused: {
    borderWidth: 1,
    borderColor: '#007bff',
    backgroundColor: '#fff',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: 44,
    fontSize: 16,
    color: '#1a1a1a',
    ...Platform.select({
      web: {
        outlineStyle: 'none',
      }
    })
  } as any,
  submitButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  footer: {
    backgroundColor: '#fff',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#e9ecef',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 10,
  },
  footerText: {
    color: '#6c757d',
    fontSize: 14,
    fontWeight: '600',
  },
  footerTotal: {
    color: '#28a745',
    fontSize: 24,
    fontWeight: '700',
  },
  footerButton: {
    backgroundColor: '#28a745',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  footerButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    marginRight: 8,
  },
});
