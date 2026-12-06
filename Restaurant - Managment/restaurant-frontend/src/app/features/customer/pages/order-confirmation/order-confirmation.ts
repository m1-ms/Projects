import {
  ChangeDetectorRef,
  Component,
  inject,
} from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { finalize } from 'rxjs';

import {
  OrderService,
  Order as ApiOrder,
} from '../../../../core/services/order.service';

interface ConfirmationItem {
  id: number;
  name: string;
  image: string;
  quantity: number;
  selectedSize: string | null;
  price: number;
}

interface ConfirmationOrder {
  id: string;
  date: string;
  customer: {
    fullName: string;
    email: string;
    phone: string;
    city: string;
    address: string;
    notes: string | null;
  };
  items: ConfirmationItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentMethod: string;
  status: string;
}

@Component({
  selector: 'app-order-confirmation',
  imports: [RouterLink, DatePipe],
  templateUrl: './order-confirmation.html',
  styleUrl: './order-confirmation.scss',
})
export class OrderConfirmation {
  private readonly route = inject(ActivatedRoute);
  private readonly orderService = inject(OrderService);
  private readonly cdr = inject(ChangeDetectorRef);

  order: ConfirmationOrder | null = null;
  loading = true;
  errorMessage = '';

  constructor() {
    this.loadOrder();
  }

  private loadOrder(): void {
    const orderId = Number(this.route.snapshot.paramMap.get('id'));

    if (!Number.isInteger(orderId) || orderId <= 0) {
      this.loading = false;
      this.errorMessage = 'Invalid order ID.';
      return;
    }

    this.orderService.getMyOrder(orderId)
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: response => {
          if (!response.success || !response.data) {
            this.errorMessage =
              response.message || 'Order not found.';
            return;
          }

          this.order = this.mapOrder(response.data);
        },
        error: error => {
          this.errorMessage =
            error?.error?.message ||
            'Unable to load this order.';
        },
      });
  }

  private mapOrder(order: ApiOrder): ConfirmationOrder {
    return {
      id: order.code,
      date: order.createdDate,
      customer: {
        fullName: order.customerFullName,
        email: order.customerEmail,
        phone: order.customerPhone,
        city: order.deliveryCity,
        address: order.deliveryAddress,
        notes: order.deliveryNotes,
      },
      items: (order.items ?? []).map(item => ({
        id: item.id,
        name: item.name,
        image: item.imagePath ||
          'https://images.unsplash.com/photo-1546549032-9571cd6b27df?w=700&auto=format&fit=crop&q=85',
        quantity: item.quantity,
        selectedSize: item.selectedSize,
        price: item.unitPrice,
      })),
      subtotal: order.subtotal,
      deliveryFee: order.deliveryFee,
      total: order.totalPrice,
      paymentMethod: order.paymentMethod,
      status: order.status,
    };
  }

  get totalItems(): number {
    return this.order?.items.reduce(
      (total, item) => total + item.quantity,
      0,
    ) ?? 0;
  }
}
