import { IconSymbol } from '@/components/ui/icon-symbol';
import { useAuth } from '@/context/AuthContext';
import { usePrinter } from '@/context/PrinterContext';
import api from '@/services/api';
import { ApiResponse } from '@/services/types';
import { Printer, PrinterConstants } from '@/utils/printer-wrapper';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface OrderItem {
  id: number;
  product_id: number;
  quantity: number;
  applied_price: string;
  line_total: string;
  product?: {
    name: string;
  };
}

interface OrderDetail {
  id: number;
  total_amount: string;
  created_at: string;
  items: OrderItem[];
  store_name?: string;
}

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const { savedDevice } = usePrinter();
  const { showAlert } = useAuth();

  useEffect(() => {
    fetchOrderDetails();
  }, [id]);

  const fetchOrderDetails = async () => {
    try {
      const response = await api.get<ApiResponse<OrderDetail>>(`/orders/${id}`);
      
        if (response.data.error) {
        showAlert({ title: 'Error', message: response.data.message, type: 'error' });
        router.back();
        return;
      }
      
      setOrder(response.data.data);
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to fetch order details';
      showAlert({ title: 'Error', message: message, type: 'error' });
      router.back();
    } finally {
      setIsLoading(false);
    }
  };

  const handlePrint = async () => {
    if (!savedDevice) {
      showAlert({
        title: 'Printer Not Selected',
        message: 'Please select a printer in settings first.',
        type: 'info',
        confirmText: 'Go to Settings',
        cancelText: 'Cancel',
        onConfirm: () => router.push('/settings/printer' as any)
      });
      return;
    }

    try {
      const printer = new Printer({
        target: savedDevice.address,
        deviceName: savedDevice.name || 'Printer',
      });

      await printer.addQueueTask(async () => {
        // Wait for connection
        await Printer.tryToConnectUntil(
          printer,
          (status) => status.online.statusCode === PrinterConstants.TRUE
        );

        await printer.init();
        
        // Print Header
        await printer.addText('கிராமத்து இட்லி கடை');
        await printer.addFeedLine(1);
        await printer.addText('TAX INVOICE');
        await printer.addFeedLine(1);
        await printer.addText(`Order ID: #${order!.id}`);
        await printer.addText(`Date: ${new Date(order!.created_at).toLocaleString()}`);
        await printer.addFeedLine(1);
        await printer.addText('--------------------------------');
        
        // Print Items
        for (const item of order!.items) {
          const name = item.product?.name || 'Item';
          await printer.addText(name);
          const qtyPrice = `${item.quantity} x ₹${parseFloat(item.applied_price).toFixed(2)}`;
          const total = `₹${parseFloat(item.line_total).toFixed(2)}`;
          await printer.addText(`${qtyPrice.padEnd(20)}${total.padStart(12)}`);
        }

        await printer.addText('--------------------------------');
        await printer.addFeedLine(1);
        await printer.addText(`TOTAL: ₹${parseFloat(order!.total_amount).toFixed(2)}`);
        await printer.addFeedLine(3);
        await printer.addCut();
        
        await printer.sendData();
        await printer.disconnect();
      });

      showAlert({ title: 'Success', message: 'Receipt sent to printer', type: 'success' });
    } catch (error) {
      console.error('Print Error:', error);
      showAlert({ title: 'Print Error', message: 'Failed to print receipt. Please check connection.', type: 'error' });
    }
  };

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#007bff" />
      </View>
    );
  }

  if (!order) return null;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.receipt}>
          <Text style={styles.tamilTitle}>கிராமத்து இட்லி கடை</Text>
          <Text style={styles.receiptTitle}>TAX INVOICE</Text>
          
          <View style={styles.divider} />
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Order ID:</Text>
            <Text style={styles.infoValue}>#{order?.id}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Date:</Text>
            <Text style={styles.infoValue}>{order?.created_at ? new Date(order.created_at).toLocaleString() : 'N/A'}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.tableHeader}>
            <Text style={[styles.col, styles.colItem]}>Item</Text>
            <Text style={[styles.col, styles.colQty]}>Qty</Text>
            <Text style={[styles.col, styles.colPrice]}>Price</Text>
            <Text style={[styles.col, styles.colTotal]}>Total</Text>
          </View>

          {order?.items?.map((item) => (
            <View key={item?.id} style={styles.tableRow}>
              <Text style={[styles.col, styles.colItem]}>{item?.product?.name}</Text>
              <Text style={[styles.col, styles.colQty]}>{item?.quantity}</Text>
              <Text style={[styles.col, styles.colPrice]}>₹{item?.applied_price ? parseFloat(item.applied_price).toFixed(2) : '0.00'}</Text>
              <Text style={[styles.col, styles.colTotal]}>₹{item?.line_total ? parseFloat(item.line_total).toFixed(2) : '0.00'}</Text>
            </View>
          ))}

          <View style={styles.divider} />

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>GRAND TOTAL</Text>
            <Text style={styles.totalValue}>₹{order?.total_amount ? parseFloat(order.total_amount).toFixed(2) : '0.00'}</Text>
          </View>

          <View style={[styles.divider, { marginTop: 40 }]} />
          <Text style={styles.footerText}>Thank you for your business!</Text>
        </View>

        {Platform.OS !== 'web' && (
          <TouchableOpacity style={styles.printButton} onPress={handlePrint}>
            <IconSymbol name="printer.fill" size={24} color="#fff" />
            <Text style={styles.printButtonText}>Print Receipt</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f1f3f5',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    padding: 16,
  },
  receipt: {
    backgroundColor: '#fff',
    padding: 24,
    borderRadius: 2,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    minHeight: 500,
  },
  tamilTitle: {
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 4,
    color: '#000',
  },
  receiptTitle: {
    fontSize: 14,
    textAlign: 'center',
    color: '#6c757d',
    marginTop: 4,
    letterSpacing: 2,
  },
  divider: {
    height: 1,
    backgroundColor: '#dee2e6',
    marginVertical: 16,
    borderStyle: 'dashed',
    borderRadius: 1,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  infoLabel: {
    color: '#6c757d',
  },
  infoValue: {
    fontWeight: '600',
  },
  tableHeader: {
    flexDirection: 'row',
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f3f5',
    paddingBottom: 8,
  },
  tableRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  col: {
    fontSize: 14,
  },
  colItem: { flex: 3 },
  colQty: { flex: 1, textAlign: 'center' },
  colPrice: { flex: 2, textAlign: 'right' },
  colTotal: { flex: 2, textAlign: 'right', fontWeight: '600' },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: '800',
  },
  totalValue: {
    fontSize: 22,
    fontWeight: '800',
  },
  footerText: {
    textAlign: 'center',
    fontSize: 12,
    color: '#adb5bd',
  },
  printButton: {
    backgroundColor: '#000',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
    borderRadius: 12,
    marginTop: 24,
  },
  printButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    marginLeft: 12,
  },
});
