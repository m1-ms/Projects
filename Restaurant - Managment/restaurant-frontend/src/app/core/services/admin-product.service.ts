import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../api.config';

import {
  Product,
  ProductPage,
  ApiResponse,
} from './product.service';

export interface AdminProductRequest {
  name: string;
  description: string;
  price: number;
  categoryId: number;
  imagePath: string | null;
  featured: boolean;
  active: boolean;
}

export interface AdminProductUpdateRequest extends AdminProductRequest {
  id: number;
}

@Injectable({
  providedIn: 'root',
})
export class AdminProductService {

  private readonly http = inject(HttpClient);

  private readonly apiUrl =
    `${API_CONFIG.baseUrl}${API_CONFIG.endpoints.products}`;

  getProducts(
    page = 1,
    size = 10,
  ): Observable<ApiResponse<ProductPage>> {

    const params = new HttpParams()
      .set('page', page)
      .set('size', size);

    return this.http.get<ApiResponse<ProductPage>>(
      this.apiUrl,
      { params },
    );
  }

  searchProducts(
    key: string,
    categoryId: number | null,
    page = 1,
    size = 10,
    active: boolean | null = null,
  ): Observable<ApiResponse<ProductPage>> {

    let params = new HttpParams()
      .set('page', page)
      .set('size', size);

    if (active !== null) {
      params = params.set('active', active);
    }

    const normalizedKey = key.trim();

    if (normalizedKey) {
      params = params.set('key', normalizedKey);
    }

    if (categoryId !== null) {
      params = params.set('categoryId', categoryId);
    }

    return this.http.get<ApiResponse<ProductPage>>(
      `${this.apiUrl}/search`,
      { params },
    );
  }

  getProductById(
    id: number,
  ): Observable<ApiResponse<Product>> {

    return this.http.get<ApiResponse<Product>>(
      `${this.apiUrl}/${id}`,
    );
  }

  createProduct(
    request: AdminProductRequest,
  ): Observable<ApiResponse<Product>> {

    return this.http.post<ApiResponse<Product>>(
      this.apiUrl,
      request,
    );
  }

  updateProduct(
    request: AdminProductUpdateRequest,
  ): Observable<ApiResponse<Product>> {

    return this.http.put<ApiResponse<Product>>(
      this.apiUrl,
      request,
    );
  }

  deleteProduct(
    id: number,
  ): Observable<ApiResponse<void>> {

    const params = new HttpParams().set('id', id);

    return this.http.delete<ApiResponse<void>>(
      this.apiUrl,
      { params },
    );
  }
}
