import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import {
  CartService,
  CartItem,
} from '../../../../core/services/cart.service';

@Component({
  selector: 'app-cart',
  imports: [RouterLink, TranslatePipe],
  templateUrl: './cart.html',
  styleUrl: './cart.scss',
})
export class Cart {
  private readonly cartService = inject(CartService);

  deliveryFee = 3.99;

  promoInput = '';
  appliedPromo = '';
  discountPercentage = 0;

  promoMessage = '';
  promoMessageParams: Record<string, string | number> = {};

  promoMessageType: 'success' | 'error' = 'success';

  get cartItems(): CartItem[] {
    return this.cartService.items();
  }

  get unavailableItems(): CartItem[] {
    return this.cartService.unavailableItems();
  }

  get hasUnavailableItems(): boolean {
    return this.cartService.hasUnavailableItems();
  }

  get subtotal(): number {
    return this.cartService.subtotal();
  }

  get discountAmount(): number {
    return this.subtotal * (this.discountPercentage / 100);
  }

  get total(): number {
    if (this.totalItems === 0 || this.hasUnavailableItems) {
      return 0;
    }

    return this.subtotal - this.discountAmount + this.deliveryFee;
  }

  get totalItems(): number {
    return this.cartService.totalItems();
  }

  increaseQuantity(item: CartItem): void {
    if (!item.active) {
      return;
    }

    this.cartService.increaseQuantity(
      item.id,
      item.selectedSize
    );
  }

  decreaseQuantity(item: CartItem): void {
    if (!item.active) {
      return;
    }

    this.cartService.decreaseQuantity(
      item.id,
      item.selectedSize
    );
  }

  removeItem(itemId: number, selectedSize?: string): void {
    this.cartService.removeItem(itemId, selectedSize);

    if (this.totalItems === 0) {
      this.clearPromo();
    }
  }

  clearCart(): void {
    this.cartService.clearCart();
    this.clearPromo();
  }

  applyPromo(): void {
    const code = this.promoInput.trim().toUpperCase();

    if (this.hasUnavailableItems) {
      this.showPromoMessage(
        'cart.removeUnavailableBeforePromo',
        'error'
      );
      return;
    }

    if (!code) {
      this.showPromoMessage(
        'cart.enterPromoCodeError',
        'error'
      );
      return;
    }

    if (this.appliedPromo === code) {
      this.showPromoMessage(
        'cart.promoAlreadyApplied',
        'error'
      );
      return;
    }

    const promoCodes: Record<string, number> = {
      STORM10: 10,
      WELCOME15: 15,
    };

    const discount = promoCodes[code];

    if (!discount) {
      this.showPromoMessage(
        'cart.invalidPromo',
        'error'
      );
      return;
    }

    this.appliedPromo = code;
    this.discountPercentage = discount;

    this.showPromoMessage(
      'cart.promoSuccess',
      'success',
      { percentage: discount }
    );
  }

  removePromo(): void {
    this.clearPromo();

    this.showPromoMessage(
      'cart.promoRemoved',
      'success'
    );
  }

  onPromoInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.promoInput = target.value;
  }

  private clearPromo(): void {
    this.appliedPromo = '';
    this.discountPercentage = 0;
    this.promoInput = '';
    this.promoMessage = '';
    this.promoMessageParams = {};
  }

  private showPromoMessage(
    message: string,
    type: 'success' | 'error',
    params: Record<string, string | number> = {}
  ): void {
    this.promoMessage = message;
    this.promoMessageType = type;
    this.promoMessageParams = params;
  }
}
