// Web stub for react-native-esc-pos-printer to avoid crashes on web platform
export class Printer {
  constructor(_params?: any) {}
  init = async () => {};
  addText = async (_text: string) => {};
  addFeedLine = async (_lines?: number) => {};
  addCut = async (_type?: string) => {};
  sendData = async () => {};
  disconnect = async () => {};
  addQueueTask = async (task: () => Promise<any>) => {
    return await task();
  };
  static tryToConnectUntil = async (_printer: any, _condition: (status: any) => boolean) => {};
}

export const PrinterConstants: any = {
  TRUE: 1,
  FALSE: 0,
};

export const usePrintersDiscovery: any = () => ({
  start: () => {},
  stop: () => {},
  isDiscovering: false,
  printers: []
});

export const PrintersDiscovery: any = {
  start: async () => {},
  stop: async () => {},
  onDiscovery: () => () => {},
  onStatusChange: () => () => {},
};
