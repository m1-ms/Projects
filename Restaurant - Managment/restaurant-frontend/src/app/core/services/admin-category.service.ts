import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../api.config';

export interface AdminCategory {
  id: number;
  name: string;
  logo: string;
  flag: string;
  imagePath: string | null;
  popular: boolean;
  createdDate?: string;
  updatedDate?: string | null;
}

export interface AdminCategoryPage {
  content: AdminCategory[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface AdminCategoryApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface CategoryRequest {
  name: string;
  logo: string;
  flag: string;
  imagePath?: string | null;
  popular: boolean;
}

export interface CategoryUpdateRequest extends CategoryRequest {
  id: number;
}

@Injectable({
  providedIn: 'root',
})
export class AdminCategoryService {

  private readonly http = inject(HttpClient);

  private readonly apiUrl =
    `${API_CONFIG.baseUrl}/categories`;

  getCategories(
    page = 1,
    size = 10,
  ): Observable<AdminCategoryApiResponse<AdminCategoryPage>> {

    const params = new HttpParams()
      .set('page', page)
      .set('size', size);

    return this.http.get<
      AdminCategoryApiResponse<AdminCategoryPage>
    >(this.apiUrl, { params });
  }

  searchCategories(
    key: string,
    page = 1,
    size = 10,
  ): Observable<AdminCategoryApiResponse<AdminCategoryPage>> {

    let params = new HttpParams()
      .set('page', page)
      .set('size', size);

    const normalizedKey = key.trim();

    if (normalizedKey) {
      params = params.set('key', normalizedKey);
    }

    return this.http.get<
      AdminCategoryApiResponse<AdminCategoryPage>
    >(`${this.apiUrl}/search`, { params });
  }

  getCategoryById(
    id: number,
  ): Observable<AdminCategoryApiResponse<AdminCategory>> {

    return this.http.get<
      AdminCategoryApiResponse<AdminCategory>
    >(`${this.apiUrl}/${id}`);
  }

  createCategory(
    request: CategoryRequest,
  ): Observable<AdminCategoryApiResponse<AdminCategory>> {

    return this.http.post<
      AdminCategoryApiResponse<AdminCategory>
    >(this.apiUrl, request);
  }

  updateCategory(
    request: CategoryUpdateRequest,
  ): Observable<AdminCategoryApiResponse<AdminCategory>> {

    return this.http.put<
      AdminCategoryApiResponse<AdminCategory>
    >(this.apiUrl, request);
  }

  deleteCategory(
    id: number,
  ): Observable<AdminCategoryApiResponse<void>> {

    const params = new HttpParams().set('id', id);

    return this.http.delete<
      AdminCategoryApiResponse<void>
    >(this.apiUrl, { params });
  }
}
