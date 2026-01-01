export interface Product {
  id: number;
  store_id: number;
  name: string;
  unit_price: string;
  bulk_price: string;
  bulk_threshold: number;
  created_at: string;
  updated_at: string;
}

export interface ApiResponse<T> {
  error: boolean;
  data: T;
  message: string;
}

export interface PaginatedData<T> {
  data: T[];
  current_page: number;
  last_page: number;
  next_page_url: string | null;
  prev_page_url: string | null;
  total: number;
}

export interface ReportProduct {
  name: string;
  quantity: string | number;
  amount: string | number;
}

export interface ReportData {
  period: string;
  total_orders: number;
  total_amount: string | number;
  products: ReportProduct[];
}
