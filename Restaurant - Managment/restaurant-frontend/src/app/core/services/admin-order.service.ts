import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../api.config';

import {
  Order,
  OrderPage,
  OrderApiResponse,
  OrderStatus,
} from './order.service';

export interface AdminOrderSearchCriteria {
  createdFrom?: string;
  createdTo?: string;
  updatedFrom?: string;
  updatedTo?: string;
  createdBy?: string;
  updatedBy?: string;
  key?: string;
  status?: string;
}

export interface OrderStats {
  total: number;
  pending: number;
  processing: number;
  completed: number;
  revenue: number;
}

@Injectable({
  providedIn: 'root',
})
export class AdminOrderService {

  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${API_CONFIG.baseUrl}/admin/orders`;

  getNote(id: number): Observable<OrderApiResponse<string | null>> {
    return this.http.get<OrderApiResponse<string | null>>(`${this.apiUrl}/${id}/note`);
  }

  saveNote(id: number, note: string): Observable<OrderApiResponse<string | null>> {
    return this.http.put<OrderApiResponse<string | null>>(`${this.apiUrl}/${id}/note`, { note });
  }

  deleteOrder(id: number): Observable<OrderApiResponse<null>> {
    return this.http.delete<OrderApiResponse<null>>(`${this.apiUrl}/${id}`);
  }

  getStats(): Observable<OrderApiResponse<OrderStats>> {
    return this.http.get<OrderApiResponse<OrderStats>>(`${this.apiUrl}/stats`);
  }

  getAllOrders(
    page = 1,
    size = 10,
  ): Observable<OrderApiResponse<OrderPage>> {
    const params = new HttpParams()
      .set('page', page)
      .set('size', size);

    return this.http.get<OrderApiResponse<OrderPage>>(
      this.apiUrl,
      { params },
    );
  }

  searchOrders(
    criteria: AdminOrderSearchCriteria,
    page = 1,
    size = 10,
  ): Observable<OrderApiResponse<OrderPage>> {
    let params = new HttpParams()
      .set('page', page)
      .set('size', size);

    for (const [key, value] of Object.entries(criteria)) {
      if (value?.trim()) {
        params = params.set(key, value.trim());
      }
    }

    return this.http.get<OrderApiResponse<OrderPage>>(
      `${this.apiUrl}/search`,
      { params },
    );
  }

  getOrderById(
    id: number,
  ): Observable<OrderApiResponse<Order>> {
    return this.http.get<OrderApiResponse<Order>>(
      `${this.apiUrl}/${id}`,
    );
  }

  updateOrderStatus(
    id: number,
    status: OrderStatus,
  ): Observable<OrderApiResponse<Order>> {
    return this.http.patch<OrderApiResponse<Order>>(
      `${this.apiUrl}/${id}/status`,
      { status },
    );
  }
}
