import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../api.config';

export interface AdminChef {
  id: number;
  name: string;
  specialization: string;
  logoPath: string | null;
  facebookLink: string | null;
  twitterLink: string | null;
  instagramLink: string | null;
  createdDate?: string;
  updatedDate?: string | null;
  createdBy?: string | null;
  updatedBy?: string | null;
}

export interface AdminChefPage {
  content: AdminChef[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first?: boolean;
  last?: boolean;
}

export interface AdminChefApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface AdminChefRequest {
  name: string;
  specialization: string;
  logoPath: string | null;
  facebookLink: string | null;
  twitterLink: string | null;
  instagramLink: string | null;
}

export interface AdminChefUpdateRequest extends AdminChefRequest {
  id: number;
}

@Injectable({
  providedIn: 'root',
})
export class AdminChefService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${API_CONFIG.baseUrl}/chefs`;

  getChefs(
    page = 1,
    size = 10,
    key = '',
  ): Observable<AdminChefApiResponse<AdminChefPage>> {
    let params = new HttpParams()
      .set('page', page)
      .set('size', size);

    if (key) {
      params = params.set('key', key);
    }

    return this.http.get<AdminChefApiResponse<AdminChefPage>>(
      this.apiUrl,
      { params },
    );
  }

  getChefById(
    id: number,
  ): Observable<AdminChefApiResponse<AdminChef>> {
    return this.http.get<AdminChefApiResponse<AdminChef>>(
      `${this.apiUrl}/${id}`,
    );
  }

  createChef(
    request: AdminChefRequest,
  ): Observable<AdminChefApiResponse<AdminChef>> {
    return this.http.post<AdminChefApiResponse<AdminChef>>(
      this.apiUrl,
      request,
    );
  }

  updateChef(
    request: AdminChefUpdateRequest,
  ): Observable<AdminChefApiResponse<AdminChef>> {
    return this.http.put<AdminChefApiResponse<AdminChef>>(
      this.apiUrl,
      request,
    );
  }

  deleteChef(
    id: number,
  ): Observable<AdminChefApiResponse<void>> {
    const params = new HttpParams().set('id', id);

    return this.http.delete<AdminChefApiResponse<void>>(
      this.apiUrl,
      { params },
    );
  }
}
