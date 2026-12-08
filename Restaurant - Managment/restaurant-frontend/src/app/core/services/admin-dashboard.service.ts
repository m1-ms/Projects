import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../api.config';

export interface DashboardTotals {
  categories: number;
  products: number;
  chefs: number;
  users: number;
  orders: number;
}

export interface DashboardRecentOrder {
  id: number;
  code: string;
  totalPrice: number;
  totalNumber: number;
  username: string;
  createdDate: string;
}

export interface DashboardRecentProduct {
  id: number;
  name: string;
  price: number;
  categoryName: string;
  createdDate: string;
}

export interface DashboardRecentCategory {
  id: number;
  name: string;
  flag: string;
  createdDate: string;
}

export interface AdminDashboardData {
  totals: DashboardTotals;
  recentOrders: DashboardRecentOrder[];
  recentProducts: DashboardRecentProduct[];
  recentCategories: DashboardRecentCategory[];
}

export interface AdminDashboardApiResponse {
  success: boolean;
  message: string;
  data: AdminDashboardData;
}

@Injectable({
  providedIn: 'root',
})
export class AdminDashboardService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${API_CONFIG.baseUrl}/admin/dashboard`;

  getDashboard(): Observable<AdminDashboardApiResponse> {
    return this.http.get<AdminDashboardApiResponse>(this.apiUrl);
  }
}
