import { Component, inject, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { finalize } from 'rxjs';

import {
  CartService,
  CartItem,
} from '../../../../core/services/cart.service';

import { AuthService } from '../../../../core/services/auth.service';

import {
  CreateOrderRequest,
  OrderService,
} from '../../../../core/services/order.service';

interface CustomerDetails {
  fullName: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  notes: string;
}

@Component({
  selector: 'app-checkout',
  imports: [FormsModule, RouterLink, TranslatePipe],
  templateUrl: './checkout.html',
  styleUrl: './checkout.scss',
})
export class Checkout {
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly cartService = inject(CartService);
  private readonly authService = inject(AuthService);
  private readonly orderService = inject(OrderService);
  private readonly router = inject(Router);

  deliveryFee = 3.99;

  paymentMethod: 'Cash on Delivery' | 'Card on Delivery' =
    'Cash on Delivery';

  customer: CustomerDetails = {
    fullName: '',
    email: '',
    phone: '',
    city: '',
    address: '',
    notes: '',
  };

  errorMessage = '';
  orderPlaced = false;
  orderNumber = '';
  isSubmitting = false;

  get cartItems(): CartItem[] {
    return this.cartService.items();
  }

  get subtotal(): number {
    return this.cartService.subtotal();
  }

  get totalItems(): number {
    return this.cartService.totalItems();
  }

  get total(): number {
    return this.subtotal + this.deliveryFee;
  }

  placeOrder(): void {
    this.errorMessage = '';

    if (this.isSubmitting) {
      return;
    }

    if (!this.authService.isLoggedIn()) {
      this.errorMessage = 'checkout.loginRequired';
      return;
    }

    if (this.cartItems.length === 0) {
      this.errorMessage = 'checkout.cartEmptyError';
      return;
    }

    if (this.cartItems.some(item => item.active === false)) {
      this.errorMessage = 'checkout.unavailableItemsError';
      return;
    }

    if (
      !this.customer.fullName.trim() ||
      !this.customer.email.trim() ||
      !this.customer.phone.trim() ||
      !this.customer.city.trim() ||
      !this.customer.address.trim()
    ) {
      this.errorMessage = 'checkout.requiredFieldsError';
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.customer.email.trim())) {
      this.errorMessage = 'checkout.invalidEmailError';
      return;
    }

    if (!/^\+?[0-9\s-]{10,15}$/.test(this.customer.phone.trim())) {
      this.errorMessage = 'checkout.invalidPhoneError';
      return;
    }

    const request: CreateOrderRequest = {
      items: this.cartItems.map(item => ({
        productId: item.id,
        quantity: item.quantity,
        selectedSize: item.selectedSize ?? null,
      })),
      customerFullName: this.customer.fullName.trim(),
      customerEmail: this.customer.email.trim(),
      customerPhone: this.customer.phone.trim(),
      deliveryCity: this.customer.city.trim(),
      deliveryAddress: this.customer.address.trim(),
      deliveryNotes: this.customer.notes.trim() || undefined,
      paymentMethod: this.paymentMethod,
    };

    this.isSubmitting = true;

    this.orderService.createOrder(request)
      .pipe(
        finalize(() => {
          this.isSubmitting = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: response => {
          if (!response.success || !response.data) {
            this.errorMessage =
              response.message || 'checkout.orderSubmitError';

            return;
          }

          this.orderNumber = response.data.code;
          this.orderPlaced = true;

          this.cartService.clearCart();

          void this.router.navigate([
            '/order-confirmation',
            response.data.id,
          ]);
        },

        error: error => {
          this.errorMessage = this.getErrorMessage(error);
        },
      });
  }

  private getErrorMessage(error: unknown): string {
    const response = error as {
      error?: {
        message?: string;
      };
    };

    return (
      response?.error?.message ||
      'checkout.orderSubmitTryAgain'
    );
  }
}
