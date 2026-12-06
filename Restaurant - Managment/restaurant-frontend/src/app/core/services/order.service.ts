import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../api.config';

export type OrderStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'CANCELLED';

export interface OrderItemRequest {
  productId: number;
  quantity: number;
  selectedSize?: string | null;
}

export interface CreateOrderRequest {
  items: OrderItemRequest[];
  customerFullName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryCity: string;
  deliveryAddress: string;
  deliveryNotes?: string;
  paymentMethod: 'Cash on Delivery' | 'Card on Delivery';
}

export interface OrderItem {
  id: number;
  productId: number;
  name: string;
  description: string | null;
  imagePath: string | null;
  unitPrice: number;
  quantity: number;
  selectedSize: string | null;
  lineTotal: number;
}

export interface Order {
  id: number;
  code: string;
  status: OrderStatus;
  customerFullName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryCity: string;
  deliveryAddress: string;
  deliveryNotes: string | null;
  paymentMethod: string;
  subtotal: number;
  deliveryFee: number;
  discountAmount: number;
  totalPrice: number;
  totalNumber: number;
  userId: number;
  username: string;
  items: OrderItem[];
  createdDate: string;
  updatedDate: string | null;
}

export interface OrderPage {
  content: Order[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface OrderApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

@Injectable({
  providedIn: 'root',
})
export class OrderService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${API_CONFIG.baseUrl}/orders`;

  createOrder(
    request: CreateOrderRequest,
  ): Observable<OrderApiResponse<Order>> {
    return this.http.post<OrderApiResponse<Order>>(
      this.apiUrl,
      request,
    );
  }

  getMyOrders(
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

  getMyOrder(
    id: number,
  ): Observable<OrderApiResponse<Order>> {
    return this.http.get<OrderApiResponse<Order>>(
      `${this.apiUrl}/${id}`,
    );
  }
}
