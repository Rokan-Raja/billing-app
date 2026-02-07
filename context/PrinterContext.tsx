import React, { createContext, useContext, useEffect, useState } from 'react';
import { storage } from '../utils/storage';

interface PrinterDevice {
  inner_mac_address: string;
  device_name: string;
}

interface PrinterContextType {
  savedDevice: PrinterDevice | null;
  saveDevice: (device: PrinterDevice) => Promise<void>;
  removeDevice: () => Promise<void>;
}

const PrinterContext = createContext<PrinterContextType | undefined>(undefined);

export const PrinterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [savedDevice, setSavedDevice] = useState<PrinterDevice | null>(null);

  useEffect(() => {
    loadSavedDevice();
  }, []);

  const loadSavedDevice = async () => {
    try {
      const savedStr = await storage.getItem('savedPrinter');
      if (savedStr) {
        setSavedDevice(JSON.parse(savedStr));
      }
    } catch (error) {
      console.error('Failed to load saved printer:', error);
    }
  };

  const saveDevice = async (device: PrinterDevice) => {
    try {
      setSavedDevice(device);
      await storage.setItem('savedPrinter', JSON.stringify(device));
    } catch (error) {
      console.error('Failed to save printer:', error);
    }
  };

  const removeDevice = async () => {
    try {
      setSavedDevice(null);
      await storage.removeItem('savedPrinter');
    } catch (error) {
      console.error('Failed to remove printer:', error);
    }
  };

  return (
    <PrinterContext.Provider value={{ savedDevice, saveDevice, removeDevice }}>
      {children}
    </PrinterContext.Provider>
  );
};

export const usePrinter = () => {
  const context = useContext(PrinterContext);
  if (!context) {
    throw new Error('usePrinter must be used within a PrinterProvider');
  }
  return context;
};
