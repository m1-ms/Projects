import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import {
  AdminDashboardData,
  AdminDashboardService,
} from '../../../../core/services/admin-dashboard.service';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard implements OnInit {
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly dashboardService = inject(AdminDashboardService);

  dashboard: AdminDashboardData | null = null;

  loading = false;
  errorMessage = '';

  ngOnInit(): void {
    this.loadDashboard();
  }

  get stats() {
    const totals = this.dashboard?.totals;

    return [
      {
        title: 'Total Categories',
        value: totals?.categories ?? 0,
        icon: '▤',
        description: 'Restaurant categories',
      },
      {
        title: 'Total Products',
        value: totals?.products ?? 0,
        icon: '♧',
        description: 'Menu products',
      },
      {
        title: 'Total Chefs',
        value: totals?.chefs ?? 0,
        icon: '♟',
        description: 'Restaurant team',
      },
      {
        title: 'Total Users',
        value: totals?.users ?? 0,
        icon: '♙',
        description: 'Registered accounts',
      },
    ];
  }

  loadDashboard(): void {
    if (this.loading) {
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    this.dashboardService
      .getDashboard()
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (response) => {
          this.dashboard = response.data;
        },
        error: (error: HttpErrorResponse) => {
          this.dashboard = null;
          this.errorMessage =
            error.error?.message || 'Unable to load dashboard data. Please try again.';
        },
      });
  }

  get recentOrders() {
    return this.dashboard?.recentOrders ?? [];
  }

  get recentProducts() {
    return this.dashboard?.recentProducts ?? [];
  }

  get recentCategories() {
    return this.dashboard?.recentCategories ?? [];
  }

  formatDate(value: string): string {
    if (!value) {
      return '—';
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return '—';
    }

    return new Intl.DateTimeFormat('en', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date);
  }

  formatAmount(value: number): string {
    return new Intl.NumberFormat('en', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value ?? 0);
  }

  get todayLabel(): string {
    return new Intl.DateTimeFormat('en', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date());
  }
}
