import {
  ChangeDetectorRef,
  Component,
  OnInit,
  inject,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe, DecimalPipe } from '@angular/common';
import { finalize } from 'rxjs';

import {
  OrderService,
  Order as ApiOrder,
} from '../../../../core/services/order.service';

interface OrderHistoryItem {
  id: number;
  name: string;
  image: string;
  quantity: number;
  selectedSize: string | null;
  price: number;
}

interface OrderHistory {
  id: number;
  code: string;
  date: string;
  customer: {
    city: string;
  };
  items: OrderHistoryItem[];
  total: number;
  paymentMethod: string;
  status: string;
}

@Component({
  selector: 'app-orders',
  imports: [RouterLink, DatePipe, DecimalPipe],
  templateUrl: './orders.html',
  styleUrl: './orders.scss',
})
export class Orders implements OnInit {
  private readonly orderService = inject(OrderService);
  private readonly cdr = inject(ChangeDetectorRef);

  orders: OrderHistory[] = [];
  loading = true;
  errorMessage = '';

  ngOnInit(): void {
    this.loadOrders();
  }

  loadOrders(): void {
    this.loading = true;
    this.errorMessage = '';

    this.orderService.getMyOrders()
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: response => {
          if (!response.success || !response.data) {
            this.orders = [];
            this.errorMessage =
              response.message || 'Unable to load your orders.';
            return;
          }

          this.orders = response.data.content.map(order =>
            this.mapOrder(order),
          );
        },
        error: error => {
          this.orders = [];
          this.errorMessage =
            error?.error?.message ||
            'Something went wrong while loading your orders.';
        },
      });
  }

  private mapOrder(order: ApiOrder): OrderHistory {
    return {
      id: order.id,
      code: order.code,
      date: order.createdDate,
      customer: {
        city: order.deliveryCity,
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
      total: order.totalPrice,
      paymentMethod: order.paymentMethod,
      status: order.status,
    };
  }

  getItemsCount(order: OrderHistory): number {
    return order.items.reduce(
      (total, item) => total + item.quantity,
      0,
    );
  }

  getStatusClass(status: string): string {
    return status.toLowerCase().replace(/\s+/g, '-');
  }
}
