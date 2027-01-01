import {
  ChangeDetectorRef,
  Component,
  OnInit,
  inject,
} from '@angular/core';

import { DatePipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { finalize, Subscription } from 'rxjs';

import { AdminOrderService, OrderStats } from '../../../../core/services/admin-order.service';
import { NotificationService } from '../../../../core/services/notification';

import {
  Order as ApiOrder,
  OrderStatus,
} from '../../../../core/services/order.service';

interface OrderItem {
  id: number;
  name: string;
  price: number;
  quantity: number;
  image: string;
  selectedSize: string | null;
}

interface CustomerDetails {
  fullName: string;
  email: string;
  phone: string;
  city: string;
  address: string;
  notes: string | null;
}

interface AdminOrder {
  id: number;
  code: string;
  date: string;
  customer: CustomerDetails;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentMethod: string;
  status: OrderStatus;
}

@Component({
  selector: 'app-orders',
  imports: [FormsModule, DatePipe, DecimalPipe],
  templateUrl: './orders.html',
  styleUrl: './orders.scss',
})
export class Orders implements OnInit {

  private readonly adminOrderService = inject(AdminOrderService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly notificationService = inject(NotificationService);

  adminNote = '';

  private loadNote(id: number): void {
    this.adminNote = '';
    this.adminOrderService.getNote(id).subscribe({
      next: response => {
        this.adminNote = response.data ?? '';
        this.cdr.markForCheck();
      },
      error: error => this.notificationService.error(error?.error?.message || 'Unable to load the note.'),
    });
  }

  saveNote(id: number): void {
    this.adminOrderService.saveNote(id, this.adminNote).subscribe({
      next: response => this.notificationService.success(response.message),
      error: error => {
        const fields = error?.error?.errors;
        this.notificationService.error(
          fields ? Object.values(fields).join(' ') : error?.error?.message || 'Unable to save the note.');
      },
    });
  }

  removeOrder(id: number, code: string): void {
    if (!confirm(`Delete order ${code}?`)) {
      return;
    }

    this.adminOrderService.deleteOrder(id).subscribe({
      next: response => {
        this.notificationService.success(response.message);
        this.loadOrders(this.orders.length === 1 && this.currentPage > 1 ? this.currentPage - 1 : this.currentPage);
        this.loadStats();
      },
      error: error => this.notificationService.error(error?.error?.message || 'Unable to delete the order.'),
    });
  }

  readonly pageSize = 10;

  orders: AdminOrder[] = [];

  currentPage = 1;
  totalPages = 0;
  totalOrders = 0;

  loading = false;
  errorMessage = '';
  successMessage = '';

  searchTerm = '';
  selectedStatus = 'All';

  updatingOrderId: number | null = null;

  showDetailsModal = false;
  selectedOrder: AdminOrder | null = null;

  detailsLoading = false;
  detailsErrorMessage = '';

  private ordersRequest?: Subscription;
  private searchTimer?: ReturnType<typeof setTimeout>;

  onFiltersChange(): void {
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.loadOrders(1), 350);
  }

  stats: OrderStats = { total: 0, pending: 0, processing: 0, completed: 0, revenue: 0 };

  ngOnInit(): void {
    this.loadOrders();
    this.loadStats();
  }

  private loadStats(): void {
    this.adminOrderService.getStats().subscribe({
      next: response => {
        this.stats = response.data;
        this.cdr.markForCheck();
      },
      error: error => {
        this.errorMessage = error?.error?.message || 'Unable to load order statistics.';
        this.cdr.markForCheck();
      },
    });
  }

  get pendingOrders(): number {
    return this.stats.pending;
  }

  get processingOrders(): number {
    return this.stats.processing;
  }

  get completedOrders(): number {
    return this.stats.completed;
  }

  get totalRevenue(): number {
    return this.stats.revenue;
  }

  // Search and status filtering are done by the backend.
  get filteredOrders(): AdminOrder[] {
    return this.orders;
  }

  get firstItemIndex(): number {
    return this.totalOrders === 0
      ? 0
      : (this.currentPage - 1) * this.pageSize + 1;
  }

  get lastItemIndex(): number {
    return Math.min(
      this.currentPage * this.pageSize,
      this.totalOrders,
    );
  }

  loadOrders(page: number = this.currentPage): void {
    if (
      !Number.isInteger(page) ||
      page < 1 ||
      (this.totalPages > 0 && page > this.totalPages)
    ) {
      return;
    }

    this.ordersRequest?.unsubscribe();
    this.loading = true;
    this.errorMessage = '';
    this.successMessage = '';
    this.cdr.markForCheck();

    const key = this.searchTerm.trim();
    const status = this.selectedStatus === 'All' ? '' : this.selectedStatus;

    const request = key || status
      ? this.adminOrderService.searchOrders({ key, status }, page, this.pageSize)
      : this.adminOrderService.getAllOrders(page, this.pageSize);

    this.ordersRequest = request
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: response => {
          if (!response.success || !response.data) {
            this.orders = [];
            this.totalOrders = 0;
            this.totalPages = 0;

            this.errorMessage =
              response.message || 'Unable to load orders.';

            return;
          }

          this.orders = response.data.content.map(order =>
            this.mapOrder(order),
          );

          this.currentPage = response.data.page;
          this.totalPages = response.data.totalPages;
          this.totalOrders = response.data.totalElements;
        },

        error: error => {
          this.orders = [];
          this.totalOrders = 0;
          this.totalPages = 0;
          this.currentPage = 1;

          this.errorMessage =
            error?.error?.message ||
            'Something went wrong while loading orders.';
        },
      });
  }

  goToPreviousPage(): void {
    if (this.currentPage > 1 && !this.loading) {
      this.loadOrders(this.currentPage - 1);
    }
  }

  goToNextPage(): void {
    if (
      this.currentPage < this.totalPages &&
      !this.loading
    ) {
      this.loadOrders(this.currentPage + 1);
    }
  }

  getStatusClass(status: OrderStatus): string {
    return status.toLowerCase();
  }

  getStatusLabel(status: OrderStatus): string {
    return status.charAt(0) + status.slice(1).toLowerCase();
  }

  getAvailableStatuses(status: OrderStatus): OrderStatus[] {
    switch (status) {
      case 'PENDING':
        return ['PENDING', 'PROCESSING', 'CANCELLED'];

      case 'PROCESSING':
        return ['PROCESSING', 'COMPLETED', 'CANCELLED'];

      case 'COMPLETED':
        return ['COMPLETED'];

      case 'CANCELLED':
        return ['CANCELLED'];
    }
  }

  getItemsCount(order: AdminOrder): number {
    return order.items.reduce(
      (total, item) => total + item.quantity,
      0,
    );
  }

  openDetails(order: AdminOrder): void {
    this.selectedOrder = order;
    this.showDetailsModal = true;
    this.loadNote(order.id);
    this.detailsLoading = true;
    this.detailsErrorMessage = '';

    this.adminOrderService.getOrderById(order.id)
      .pipe(
        finalize(() => {
          this.detailsLoading = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: response => {
          if (!response.success || !response.data) {
            this.detailsErrorMessage =
              response.message || 'Unable to load order details.';

            return;
          }

          this.selectedOrder = this.mapOrder(response.data);
        },

        error: error => {
          this.detailsErrorMessage =
            error?.error?.message ||
            'Unable to load order details.';
        },
      });
  }

  closeDetails(): void {
    this.showDetailsModal = false;
    this.selectedOrder = null;
    this.detailsLoading = false;
    this.detailsErrorMessage = '';
  }

  updateStatus(
    order: AdminOrder,
    status: OrderStatus,
  ): void {
    if (
      status === order.status ||
      this.updatingOrderId !== null ||
      !this.getAvailableStatuses(order.status).includes(status)
    ) {
      return;
    }

    this.updatingOrderId = order.id;
    this.errorMessage = '';
    this.successMessage = '';

    this.adminOrderService.updateOrderStatus(order.id, status)
      .pipe(
        finalize(() => {
          this.updatingOrderId = null;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: response => {
          if (!response.success || !response.data) {
            this.errorMessage =
              response.message || 'Unable to update order status.';

            return;
          }

          const updatedOrder = this.mapOrder(response.data);

          this.orders = this.orders.map(item =>
            item.id === updatedOrder.id ? updatedOrder : item,
          );

          if (this.selectedOrder?.id === updatedOrder.id) {
            this.selectedOrder = updatedOrder;
          }

          this.successMessage =
            response.message || 'Order status updated successfully.';

          this.loadStats();
        },

        error: error => {
          this.errorMessage =
            error?.error?.message ||
            'Unable to update order status.';
        },
      });
  }

  private mapOrder(order: ApiOrder): AdminOrder {
    return {
      id: order.id,
      code: order.code,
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
        price: item.unitPrice,
        quantity: item.quantity,
        image: item.imagePath ||
          'https://images.unsplash.com/photo-1546549032-9571cd6b27df?w=700&auto=format&fit=crop&q=85',
        selectedSize: item.selectedSize,
      })),

      subtotal: order.subtotal,
      deliveryFee: order.deliveryFee,
      total: order.totalPrice,
      paymentMethod: order.paymentMethod,
      status: order.status,
    };
  }
}
