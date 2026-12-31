import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../api.config';

export interface AdminUser {
  id: number;
  username: string;
  email: string;
  age: number | null;
  phoneNumber: string | null;
  address: string | null;
  roles: string[];
  createdDate: string;
}

export interface AdminUserPage {
  content: AdminUser[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first?: boolean;
  last?: boolean;
}

export interface AdminUserApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface AdminUserFilters {
  key?: string;
  role?: 'ADMIN' | 'USER';
  createdFrom?: string;
  createdTo?: string;
}

@Injectable({
  providedIn: 'root',
})
export class AdminUserService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${API_CONFIG.baseUrl}/admin/users`;

  getUsers(
    filters: AdminUserFilters = {},
    page = 1,
    size = 10,
  ): Observable<AdminUserApiResponse<AdminUserPage>> {
    let params = new HttpParams()
      .set('page', page)
      .set('size', size);

    if (filters.key?.trim()) {
      params = params.set('key', filters.key.trim());
    }

    if (filters.role) {
      params = params.set('role', filters.role);
    }

    if (filters.createdFrom) {
      params = params.set('createdFrom', filters.createdFrom);
    }

    if (filters.createdTo) {
      params = params.set('createdTo', filters.createdTo);
    }

    return this.http.get<AdminUserApiResponse<AdminUserPage>>(
      this.apiUrl,
      { params },
    );
  }

  createUser(user: object): Observable<AdminUserApiResponse<AdminUser>> {
    return this.http.post<AdminUserApiResponse<AdminUser>>(this.apiUrl, user);
  }

  updateUser(id: number, user: object): Observable<AdminUserApiResponse<AdminUser>> {
    return this.http.put<AdminUserApiResponse<AdminUser>>(`${this.apiUrl}/${id}`, user);
  }

  deleteUser(id: number): Observable<AdminUserApiResponse<null>> {
    return this.http.delete<AdminUserApiResponse<null>>(`${this.apiUrl}/${id}`);
  }

  getUserById(
    id: number,
  ): Observable<AdminUserApiResponse<AdminUser>> {
    return this.http.get<AdminUserApiResponse<AdminUser>>(
      `${this.apiUrl}/${id}`,
    );
  }
}
