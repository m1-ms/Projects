import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';

import { CartService, CartItem } from '../../../../core/services/cart.service';

@Component({
  selector: 'app-cart',
  imports: [RouterLink, TranslatePipe],
  templateUrl: './cart.html',
  styleUrl: './cart.scss',
})
export class Cart {
  private readonly cartService = inject(CartService);

  deliveryFee = 3.99;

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

  get total(): number {
    if (this.totalItems === 0 || this.hasUnavailableItems) {
      return 0;
    }

    return this.subtotal + this.deliveryFee;
  }

  get totalItems(): number {
    return this.cartService.totalItems();
  }

  increaseQuantity(item: CartItem): void {
    if (!item.active) {
      return;
    }

    this.cartService.increaseQuantity(item.id, item.selectedSize);
  }

  decreaseQuantity(item: CartItem): void {
    if (!item.active) {
      return;
    }

    this.cartService.decreaseQuantity(item.id, item.selectedSize);
  }

  removeItem(itemId: number, selectedSize?: string): void {
    this.cartService.removeItem(itemId, selectedSize);
  }

  clearCart(): void {
    this.cartService.clearCart();
  }
}
