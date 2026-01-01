import { IconSymbol } from '@/components/ui/icon-symbol';
import { useAuth } from '@/context/AuthContext';
import { usePrinter } from '@/context/PrinterContext';
import { usePrintersDiscovery } from '@/utils/printer-wrapper';
import React, { useEffect } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Platform,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';

export default function PrinterSettingsScreen() {
  const { savedDevice, saveDevice, removeDevice } = usePrinter();
  const { showAlert } = useAuth();
  const { start, stop, isDiscovering, printers } = usePrintersDiscovery();

  useEffect(() => {
    if (Platform.OS !== 'web') {
      start();
    }
    return () => {
      if (Platform.OS !== 'web') {
        stop();
      }
    };
  }, []);

  const handleSelect = async (device: any) => {
    try {
      await saveDevice({
        address: device.target,
        name: device.deviceName
      });
      showAlert({
        title: 'Success',
        message: `Printer ${device.deviceName} selected`,
        type: 'success'
      });
    } catch (error) {
      showAlert({
        title: 'Selection Failed',
        message: 'Could not save the printer',
        type: 'error'
      });
    }
  };

  if (Platform.OS === 'web') {
    return (
      <View style={styles.container}>
        <View style={styles.emptyContainer}>
          <IconSymbol name="printer.fill" size={64} color="#dee2e6" />
          <Text style={styles.emptyText}>Printer settings are not supported in the web browser.</Text>
          <Text style={[styles.emptyText, { fontSize: 14, marginTop: 8 }]}>Please use the mobile app for thermal printing.</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Printer Settings</Text>
        <TouchableOpacity
          style={styles.scanButton}
          onPress={() => start()}
          disabled={isDiscovering}
        >
          {isDiscovering ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.scanButtonText}>Scan for Printers</Text>
          )}
        </TouchableOpacity>
      </View>

      {savedDevice && (
        <View style={styles.connectedCard}>
          <View style={styles.cardInfo}>
            <IconSymbol name="printer.fill" size={24} color="#28a745" />
            <View style={{ marginLeft: 12 }}>
              <Text style={styles.connectedName}>{savedDevice.name || 'Selected Printer'}</Text>
              <Text style={styles.connectedStatus}>Address: {savedDevice.address}</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.disconnectButton} onPress={removeDevice}>
            <Text style={styles.disconnectText}>Remove</Text>
          </TouchableOpacity>
        </View>
      )}

      <FlatList
        data={printers}
        keyExtractor={(item) => item.target}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.deviceItem}
            onPress={() => handleSelect(item)}
            disabled={isDiscovering}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.deviceName}>{item.deviceName || 'Unknown Device'}</Text>
              <Text style={styles.deviceAddress}>{item.target}</Text>
            </View>
            {savedDevice?.address === item.target ? (
              <IconSymbol name="checkmark.circle.fill" size={20} color="#28a745" />
            ) : (
              <IconSymbol name="chevron.right" size={20} color="#adb5bd" />
            )}
          </TouchableOpacity>
        )}
        ListHeaderComponent={() => printers.length > 0 ? <Text style={styles.listLabel}>Discovered Devices</Text> : null}
        ListEmptyComponent={() => (
          !isDiscovering && !savedDevice && (
            <View style={styles.emptyContainer}>
              <IconSymbol name="printer.fill" size={48} color="#dee2e6" />
              <Text style={styles.emptyText}>No printers found. Tap Scan to start.</Text>
            </View>
          )
        )}
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f3f5',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  scanButton: {
    backgroundColor: '#007bff',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  scanButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  connectedCard: {
    margin: 16,
    padding: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  cardInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  connectedName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  connectedStatus: {
    fontSize: 14,
    color: '#28a745',
    fontWeight: '600',
  },
  disconnectButton: {
    padding: 8,
  },
  disconnectText: {
    color: '#dc3545',
    fontWeight: '600',
  },
  listContent: {
    padding: 16,
  },
  listLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6c757d',
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  deviceItem: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 1,
  },
  deviceName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  deviceAddress: {
    fontSize: 12,
    color: '#6c757d',
    marginTop: 2,
  },
  emptyContainer: {
    alignItems: 'center',
    marginTop: 60,
  },
  emptyText: {
    marginTop: 12,
    color: '#adb5bd',
    textAlign: 'center',
  },
});
