import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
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
  imports: [FormsModule, RouterLink],
  templateUrl: './checkout.html',
  styleUrl: './checkout.scss',
})
export class Checkout {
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
      this.errorMessage = 'Please login before placing an order.';
      return;
    }

    if (this.cartItems.length === 0) {
      this.errorMessage = 'Your cart is empty.';
      return;
    }

    if (this.cartItems.some(item => item.active === false)) {
      this.errorMessage =
        'Your cart contains unavailable products. Please remove them first.';
      return;
    }

    if (
      !this.customer.fullName.trim() ||
      !this.customer.email.trim() ||
      !this.customer.phone.trim() ||
      !this.customer.city.trim() ||
      !this.customer.address.trim()
    ) {
      this.errorMessage = 'Please complete all required fields.';
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.customer.email.trim())) {
      this.errorMessage = 'Please enter a valid email address.';
      return;
    }

    if (!/^\+?[0-9\s-]{10,15}$/.test(this.customer.phone.trim())) {
      this.errorMessage = 'Please enter a valid phone number.';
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
        }),
      )
      .subscribe({
        next: response => {
          if (!response.success || !response.data) {
            this.errorMessage =
              response.message || 'Unable to place your order.';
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
      'Unable to place your order. Please try again.'
    );
  }
}
