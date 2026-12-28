import {
  Injectable,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';

import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { EMPTY, Observable, Subscription, catchError, expand, finalize, of, reduce, switchMap } from 'rxjs';

import { AuthService } from './auth.service';
import { API_CONFIG } from '../api.config';
import { NotificationService } from './notification';

export interface FavoriteProduct {
  id: number;
  name: string;
  description: string;
  price: number;
  category: string;
  image: string;
  rating: number;
  badge?: string;
}

interface ProductResponse {
  id: number;
  name: string;
  description: string | null;
  price: number;
  categoryName: string | null;
  imagePath: string | null;
}

interface PageData<T> {
  content: T[];
  page: number;
  totalPages: number;
}

interface ApiResponse<T> {
  data: T;
  message: string;
  success: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class FavoritesService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notificationService = inject(NotificationService);
  private readonly pendingKey = 'rovika_pending_favorite';

  private readonly apiUrl = `${API_CONFIG.baseUrl}/favorites`;

  private readonly favoritesSignal = signal<FavoriteProduct[]>([]);

  readonly favorites = this.favoritesSignal.asReadonly();

  readonly totalFavorites = computed(
    () => this.favoritesSignal().length
  );

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  private readonly fallbackImage =
    'https://images.unsplash.com/photo-1546549032-9571cd6b27df?w=900&auto=format&fit=crop&q=85';

  constructor() {
    effect((onCleanup) => {
      const username =
        this.authService.currentUser()?.username ?? null;

      if (!username) {
        this.favoritesSignal.set([]);
        this.loading.set(false);
        this.error.set(null);
        return;
      }

      const subscription = this.loadFavorites(true, this.takePendingFavorite());

      onCleanup(() => subscription.unsubscribe());
    });
  }

  isFavorite(productId: number): boolean {
    return this.favoritesSignal().some(
      product => product.id === productId
    );
  }

  toggleFavorite(product: FavoriteProduct): void {
    if (!this.authService.getUser()) {
      sessionStorage.setItem(this.pendingKey, String(product.id));

      void this.router.navigate(['/login'], {
        queryParams: { returnUrl: this.router.url },
      });
      return;
    }

    if (this.isFavorite(product.id)) {
      this.removeFavorite(product.id);
      return;
    }

    this.sendMutation(
      this.http.post<ApiResponse<null>>(
        `${this.apiUrl}/${product.id}`,
        {}
      )
    );
  }

  removeFavorite(productId: number): void {
    if (!this.authService.getUser()) {
      return;
    }

    this.sendMutation(
      this.http.delete<ApiResponse<null>>(
        `${this.apiUrl}/${productId}`
      )
    );
  }

  clearFavorites(): void {
    if (!this.authService.getUser()) {
      return;
    }

    this.sendMutation(
      this.http.delete<ApiResponse<null>>(
        this.apiUrl
      )
    );
  }

  syncFavoritesWithBackend(): void {
    if (!this.authService.getUser()) {
      return;
    }

    this.loadFavorites();
  }

  private takePendingFavorite(): number | null {
    const id = Number(sessionStorage.getItem(this.pendingKey));
    sessionStorage.removeItem(this.pendingKey);
    return id > 0 ? id : null;
  }

  private loadFavorites(showLoading = true, pendingId: number | null = null): Subscription {
    this.loading.set(showLoading);
    this.error.set(null);

    const addPending = pendingId
      ? this.http.post(`${this.apiUrl}/${pendingId}`, {}).pipe(catchError(() => of(null)))
      : of(null);

    return addPending
      .pipe(
        switchMap(() => this.fetchPage(1)),
        expand(response =>
          response.data.page < response.data.totalPages
            ? this.fetchPage(response.data.page + 1)
            : EMPTY
        ),
        reduce(
          (all, response) => all.concat(response.data.content),
          [] as ProductResponse[]
        ),
        finalize(() => this.loading.set(false))
      )
      .subscribe({
        next: products => this.setFavorites(products),
        error: error => this.handleError(error),
      });
  }

  private fetchPage(
    page: number
  ): Observable<ApiResponse<PageData<ProductResponse>>> {
    return this.http.get<ApiResponse<PageData<ProductResponse>>>(
      this.apiUrl,
      { params: { page, size: 50 } }
    );
  }

  private sendMutation(
    request: Observable<ApiResponse<null>>
  ): void {
    this.error.set(null);

    request.subscribe({
      next: () => this.loadFavorites(false),
      error: error => this.handleError(error),
    });
  }

  private setFavorites(items: ProductResponse[]): void {
    const products: FavoriteProduct[] = items.map(product => ({
      id: product.id,
      name: product.name,
      description: product.description ?? '',
      price: Number(product.price),
      category: product.categoryName ?? '',
      image: product.imagePath || this.fallbackImage,
      rating: 0,
    }));

    this.favoritesSignal.set(products);
    this.error.set(null);
  }

  private handleError(error: unknown): void {
    console.error('Favorites API Error:', error);

    const message =
      (error as { error?: { message?: string } })?.error?.message ||
      'Something went wrong while updating favorites.';

    this.error.set(message);
    this.notificationService.error(message);
  }
}
