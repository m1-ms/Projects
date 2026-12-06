
import {
  ChangeDetectorRef,
  Component,
  OnInit,
  inject,
} from '@angular/core';

import { DatePipe, DecimalPipe } from '@angular/common';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';

import {
  finalize,
  forkJoin,
  map,
  of,
  switchMap,
} from 'rxjs';

import { AuthService } from '../../../../core/services/auth.service';
import { UserResponse } from '../../../../core/models/auth.model';

import {
  OrderService,
  Order as ApiOrder,
} from '../../../../core/services/order.service';

interface ProfileOrder {
  id: number;
  code: string;
  date: string;
  items: {
    id: number;
    name: string;
    quantity: number;
    price: number;
    image: string;
  }[];
  total: number;
  status: string;
  paymentMethod: string;
}

@Component({
  selector: 'app-profile',
  imports: [
    RouterLink,
    DatePipe,
    DecimalPipe,
    ReactiveFormsModule,
  ],
  templateUrl: './profile.html',
  styleUrl: './profile.scss',
})
export class Profile implements OnInit {

  private readonly authService = inject(AuthService);
  private readonly orderService = inject(OrderService);
  private readonly cdr = inject(ChangeDetectorRef);

  profile: UserResponse | null = null;

  isLoading = true;
  isSaving = false;
  isEditing = false;

  errorMessage = '';
  successMessage = '';

  orders: ProfileOrder[] = [];

  readonly profileForm = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.email,
        Validators.maxLength(150),
      ],
    }),

    age: new FormControl(18, {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.min(16),
        Validators.max(80),
        Validators.pattern(/^\d+$/),
      ],
    }),

    phoneNumber: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.pattern(/^\+?[0-9]{7,15}$/),
      ],
    }),

    address: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.maxLength(255),
      ],
    }),
  });

  ngOnInit(): void {
    this.loadProfile();
    this.loadOrders();
  }

  get totalOrders(): number {
    return this.orders.length;
  }

  get pendingOrders(): number {
    return this.orders.filter(
      order => order.status.toLowerCase() === 'pending',
    ).length;
  }

  get totalSpent(): number {
    return this.orders.reduce(
      (total, order) => total + order.total,
      0,
    );
  }

  get recentOrders(): ProfileOrder[] {
    return [...this.orders]
      .sort(
        (a, b) =>
          new Date(b.date).getTime() - new Date(a.date).getTime(),
      )
      .slice(0, 3);
  }

  getStatusClass(status: string): string {
    const normalizedStatus = status.toLowerCase();

    if (normalizedStatus === 'pending') return 'pending';

    if (
      normalizedStatus === 'completed' ||
      normalizedStatus === 'delivered'
    ) {
      return 'completed';
    }

    if (normalizedStatus === 'cancelled') return 'cancelled';
    if (normalizedStatus === 'processing') return 'processing';

    return 'pending';
  }

  getItemsCount(order: ProfileOrder): number {
    return order.items.reduce(
      (total, item) => total + item.quantity,
      0,
    );
  }

  startEditing(): void {
    if (!this.profile) return;

    this.errorMessage = '';
    this.successMessage = '';

    this.profileForm.reset({
      email: this.profile.email,
      age: this.profile.age,
      phoneNumber: this.profile.phoneNumber ?? '',
      address: this.profile.address ?? '',
    });

    this.isEditing = true;
  }

  cancelEditing(): void {
    if (this.profile) {
      this.profileForm.reset({
        email: this.profile.email,
        age: this.profile.age,
        phoneNumber: this.profile.phoneNumber ?? '',
        address: this.profile.address ?? '',
      });
    }

    this.isEditing = false;
    this.isSaving = false;
    this.errorMessage = '';
    this.successMessage = '';

    this.cdr.detectChanges();
  }

  saveProfile(): void {
    if (!this.profile || this.isSaving) return;

    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    const formValue = this.profileForm.getRawValue();

    this.isSaving = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.authService.updateCurrentUser({
      email: formValue.email.trim(),
      age: formValue.age,
      phoneNumber: formValue.phoneNumber.trim(),
      address: formValue.address.trim(),
    })
      .pipe(
        finalize(() => {
          this.isSaving = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: response => {
          if (!response.success || !response.data) {
            this.errorMessage =
              response.message || 'Unable to update your profile.';
            return;
          }

          this.profile = response.data;

          this.profileForm.reset({
            email: response.data.email,
            age: response.data.age,
            phoneNumber: response.data.phoneNumber ?? '',
            address: response.data.address ?? '',
          });

          this.isEditing = false;

          this.successMessage =
            response.message || 'Profile updated successfully.';

          this.cdr.detectChanges();
        },

        error: error => {
          this.errorMessage =
            error?.error?.message ||
            'Unable to save your changes. Please try again.';

          this.cdr.detectChanges();
        },
      });
  }

  private loadProfile(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.authService.getCurrentUser()
      .pipe(
        finalize(() => {
          this.isLoading = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: response => {
          if (!response.success || !response.data) {
            this.errorMessage =
              response.message || 'Unable to load your profile.';
            return;
          }

          this.profile = response.data;

          this.profileForm.reset({
            email: response.data.email,
            age: response.data.age,
            phoneNumber: response.data.phoneNumber ?? '',
            address: response.data.address ?? '',
          });
        },

        error: error => {
          this.errorMessage =
            error?.error?.message ||
            'Unable to load your profile. Please try again.';
        },
      });
  }

  private loadOrders(): void {
    const pageSize = 50;

    this.orderService.getMyOrders(1, pageSize)
      .pipe(
        switchMap(firstResponse => {
          if (!firstResponse.success || !firstResponse.data) {
            return of([] as ApiOrder[]);
          }

          const totalPages = firstResponse.data.totalPages;
          const allOrders = firstResponse.data.content;

          if (totalPages <= 1) {
            return of(allOrders);
          }

          const remainingRequests = Array.from(
            { length: totalPages - 1 },
            (_, index) =>
              this.orderService.getMyOrders(index + 2, pageSize),
          );

          return forkJoin(remainingRequests).pipe(
            map(responses => {
              const allResponses = [
                firstResponse,
                ...responses,
              ];

              if (
                allResponses.some(
                  response => !response.success || !response.data,
                )
              ) {
                throw new Error('Unable to load all order pages.');
              }

              return allResponses.flatMap(
                response => response.data.content,
              );
            }),
          );
        }),

        finalize(() => {
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: allOrders => {
          this.orders = allOrders.map(order =>
            this.mapOrder(order),
          );

          this.cdr.detectChanges();
        },

        error: () => {
          this.orders = [];
          this.cdr.detectChanges();
        },
      });
  }

  private mapOrder(order: ApiOrder): ProfileOrder {
    return {
      id: order.id,
      code: order.code,
      date: order.createdDate,

      items: (order.items ?? []).map(item => ({
        id: item.id,
        name: item.name,
        quantity: item.quantity,
        price: item.unitPrice,
        image: item.imagePath ||
          'https://images.unsplash.com/photo-1546549032-9571cd6b27df?w=700&auto=format&fit=crop&q=85',
      })),

      total: order.totalPrice,
      status: order.status,
      paymentMethod: order.paymentMethod,
    };
  }
}
