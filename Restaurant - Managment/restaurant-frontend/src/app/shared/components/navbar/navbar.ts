import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification';
import { CartService } from '../../../core/services/cart.service';
import { FavoritesService } from '../../../core/services/favorites.service';
import { LanguageService } from '../../../core/i18n/language.service';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive, TranslatePipe],
  templateUrl: './navbar.html',
  styleUrl: './navbar.scss',
})
export class Navbar {
  private readonly authService = inject(AuthService);
  private readonly notificationService = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly translate = inject(TranslateService);

  readonly languageService = inject(LanguageService);

  cartItemsCount = inject(CartService).totalItems;
  favoritesCount = inject(FavoritesService).totalFavorites;

  isAuthenticated(): boolean {
    return this.authService.isAuthenticated();
  }

  logout(): void {
    this.authService.logout().subscribe({
      next: (response) => {
        this.notificationService.success(
          response.message || this.translate.instant('customer.logoutSuccess')
        );

        void this.router.navigate(['/']);
      },

      error: (error) => {
        this.notificationService.error(
          error.error?.message || this.translate.instant('customer.logoutError')
        );
      },
    });
  }
}
