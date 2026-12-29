
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../api.config';

export interface AdminProductDetails {
  id: number;
  productId: number;
  productName: string;
  ingredients: string;
  calories: number | null;
  preparationTimeMinutes: number | null;
  servingSize: string | null;
  createdDate?: string;
  updatedDate?: string | null;
  createdBy?: string | null;
  updatedBy?: string | null;
}

export interface AdminProductDetailsPage {
  content: AdminProductDetails[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first?: boolean;
  last?: boolean;
}

export interface AdminProductDetailsApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface AdminProductDetailsRequest {
  ingredients: string;
  calories: number | null;
  preparationTimeMinutes: number | null;
  servingSize: string | null;
}

export interface AdminProductDetailsCreateRequest
  extends AdminProductDetailsRequest {
  productId: number;
}

export interface AdminProductDetailsUpdateRequest
  extends AdminProductDetailsRequest {
  id: number;
}

@Injectable({
  providedIn: 'root',
})
export class AdminProductDetailsService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl =
    `${API_CONFIG.baseUrl}/product-details`;

  getProductDetails(
    page = 1,
    size = 10,
    key = '',
  ): Observable<AdminProductDetailsApiResponse<AdminProductDetailsPage>> {
    let params = new HttpParams()
      .set('page', page)
      .set('size', size);

    if (key) {
      params = params.set('key', key);
    }

    return this.http.get<
      AdminProductDetailsApiResponse<AdminProductDetailsPage>
    >(this.apiUrl, { params });
  }

  getProductDetailsById(
    id: number,
  ): Observable<AdminProductDetailsApiResponse<AdminProductDetails>> {
    return this.http.get<
      AdminProductDetailsApiResponse<AdminProductDetails>
    >(`${this.apiUrl}/${id}`);
  }

  createProductDetails(
    request: AdminProductDetailsCreateRequest,
  ): Observable<AdminProductDetailsApiResponse<AdminProductDetails>> {
    return this.http.post<
      AdminProductDetailsApiResponse<AdminProductDetails>
    >(this.apiUrl, request);
  }

  updateProductDetails(
    request: AdminProductDetailsUpdateRequest,
  ): Observable<AdminProductDetailsApiResponse<AdminProductDetails>> {
    return this.http.put<
      AdminProductDetailsApiResponse<AdminProductDetails>
    >(this.apiUrl, request);
  }

  deleteProductDetails(
    id: number,
  ): Observable<AdminProductDetailsApiResponse<void>> {
    const params = new HttpParams().set('id', id);

    return this.http.delete<
      AdminProductDetailsApiResponse<void>
    >(this.apiUrl, { params });
  }
}
