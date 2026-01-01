import { IconSymbol } from '@/components/ui/icon-symbol';
import { useAuth } from '@/context/AuthContext';
import api from '@/services/api';
import { ApiResponse, PaginatedData, Product } from '@/services/types';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';

export default function ProductsScreen() {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isMoreLoading, setIsMoreLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [search, setSearch] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isInitialMount, setIsInitialMount] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [unitPrice, setUnitPrice] = useState('');
  const [bulkPrice, setBulkPrice] = useState('');
  const [bulkThreshold, setBulkThreshold] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete Confirmation State
  const [isDeleteModalVisible, setIsDeleteModalVisible] = useState(false);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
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

  const handleRefresh = () => {
    fetchProducts(1, false);
  };

  const handleLoadMore = () => {
    if (!isMoreLoading && page < lastPage) {
      fetchProducts(page + 1, true);
    }
  };

  const handleOpenModal = (product: Product | null = null) => {
    if (product) {
      setEditingProduct(product);
      setName(product.name);
      setUnitPrice(product.unit_price);
      setBulkPrice(product.bulk_price);
      setBulkThreshold(product.bulk_threshold.toString());
    } else {
      setEditingProduct(null);
      setName('');
      setUnitPrice('');
      setBulkPrice('');
      setBulkThreshold('');
    }
    setModalVisible(true);
  };

  const handleSubmit = async () => {
    if (!name || !unitPrice || !bulkPrice || !bulkThreshold) {
      showAlert({ title: 'Error', message: 'Please fill all fields', type: 'error' });
      return;
    }

    setIsSubmitting(true);
    try {
      const productData = {
        name,
        unit_price: unitPrice,
        bulk_price: bulkPrice,
        bulk_threshold: parseInt(bulkThreshold),
      };

      if (editingProduct) {
        await api.put(`/products/${editingProduct.id}`, productData);
        showAlert({ title: 'Success', message: 'Product updated successfully', type: 'success' });
      } else {
        await api.post('/products', productData);
        showAlert({ title: 'Success', message: 'Product added successfully', type: 'success' });
      }

      setModalVisible(false);
      fetchProducts();
    } catch (error) {
      showAlert({ title: 'Error', message: 'Failed to save product', type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = (product: Product) => {
    setProductToDelete(product);
    setIsDeleteModalVisible(true);
  };

  const confirmDelete = async () => {
    if (!productToDelete) return;
    
    setIsSubmitting(true);
    try {
      await api.delete(`/products/${productToDelete.id}`);
      showAlert({ title: 'Success', message: 'Product deleted', type: 'success' });
      setIsDeleteModalVisible(false);
      setProductToDelete(null);
      fetchProducts();
    } catch (error) {
      showAlert({ title: 'Error', message: 'Failed to delete product', type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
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
          data={products}
          keyExtractor={(item, index) => `${item.id}-${index}`}
          renderItem={({ item }) => (
            <View style={styles.productCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.productName}>{item?.name}</Text>
                <Text style={styles.productDetails}>Unit: ₹{item?.unit_price} | Bulk: ₹{item?.bulk_price} (min {item?.bulk_threshold})</Text>
              </View>
              <View style={styles.actionButtons}>
                <TouchableOpacity 
                  style={[styles.actionButton, styles.editButton]} 
                  onPress={() => handleOpenModal(item)}
                >
                  <IconSymbol name="pencil" size={18} color="#007bff" />
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.actionButton, styles.deleteButton]} 
                  onPress={() => handleDelete(item)}
                >
                  <IconSymbol name="trash" size={18} color="#dc3545" />
                </TouchableOpacity>
              </View>
            </View>
          )}
          contentContainerStyle={styles.listContent}
          onRefresh={handleRefresh}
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

      <TouchableOpacity 
        style={styles.fab} 
        onPress={() => handleOpenModal()}
      >
        <IconSymbol name="plus" size={30} color="#fff" />
      </TouchableOpacity>

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {editingProduct ? 'Edit Product' : 'Add New Product'}
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Product Name"
              placeholderTextColor="#999"
              value={name}
              onChangeText={setName}
            />
            <TextInput
              style={styles.input}
              placeholder="Unit Price"
              placeholderTextColor="#999"
              value={unitPrice}
              onChangeText={setUnitPrice}
              keyboardType="numeric"
            />
            <TextInput
              style={styles.input}
              placeholder="Bulk Price"
              placeholderTextColor="#999"
              value={bulkPrice}
              onChangeText={setBulkPrice}
              keyboardType="numeric"
            />
            <TextInput
              style={styles.input}
              placeholder="Bulk Threshold"
              placeholderTextColor="#999"
              value={bulkThreshold}
              onChangeText={setBulkThreshold}
              keyboardType="numeric"
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.modalButton, styles.cancelButton]} 
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalButton, styles.saveButton]} 
                onPress={handleSubmit}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.saveButtonText}>Save</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={isDeleteModalVisible}
        onRequestClose={() => setIsDeleteModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Confirm Delete</Text>
            <Text style={styles.deleteConfirmText}>
              Are you sure you want to delete <Text style={{fontWeight: '700'}}>{productToDelete?.name}</Text>?
            </Text>
            
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.modalButton, styles.cancelButton]} 
                onPress={() => setIsDeleteModalVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalButton, styles.deleteConfirmButton]} 
                onPress={confirmDelete}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.saveButtonText}>Delete</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    paddingBottom: 80,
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
  productDetails: {
    fontSize: 14,
    color: '#6c757d',
    marginTop: 4,
  },
  actionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  actionButton: {
    padding: 10,
    marginLeft: 8,
    borderRadius: 8,
    backgroundColor: '#f0f4f8',
    minWidth: 40,
    minHeight: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  editButton: {
    backgroundColor: '#e7f1ff',
  },
  deleteButton: {
    backgroundColor: '#fff5f5',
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 20,
    color: '#1a1a1a',
  },
  input: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#dee2e6',
    borderRadius: 10,
    padding: 14,
    fontSize: 16,
    marginBottom: 16,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 10,
  },
  modalButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    marginLeft: 12,
  },
  cancelButton: {
    backgroundColor: '#f8f9fa',
  },
  cancelButtonText: {
    color: '#6c757d',
    fontWeight: '600',
  },
  saveButton: {
    backgroundColor: '#007bff',
  },
  deleteConfirmButton: {
    backgroundColor: '#dc3545',
  },
  saveButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  deleteConfirmText: {
    fontSize: 16,
    color: '#495057',
    marginBottom: 24,
    lineHeight: 22,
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
});
