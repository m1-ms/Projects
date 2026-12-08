import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';

import {
  AdminUser,
  AdminUserFilters,
  AdminUserService,
} from '../../../../core/services/admin-user.service';

@Component({
  selector: 'app-users',
  imports: [FormsModule],
  templateUrl: './users.html',
  styleUrl: './users.scss',
})
export class Users implements OnInit {
  private readonly userService = inject(AdminUserService);

  readonly pageSize = 10;

  users: AdminUser[] = [];

  currentPage = 1;
  totalPages = 0;
  totalUsers = 0;

  searchTerm = '';
  selectedRole: 'All' | 'ADMIN' | 'USER' = 'All';
  createdFrom = '';
  createdTo = '';

  loading = false;
  errorMessage = '';
  successMessage = '';

  // User details modal.
  showDetailsModal = false;
  detailsLoading = false;
  detailsError = '';
  selectedUser: AdminUser | null = null;

  ngOnInit(): void {
    this.loadUsers();
  }

  // Statistics for the currently loaded page.
  get adminUsers(): number {
    return this.users.filter((user) => user.roles.includes('ADMIN')).length;
  }

  get customerUsers(): number {
    return this.users.filter((user) => user.roles.includes('USER')).length;
  }

  // Build backend filters.
  private getFilters(): AdminUserFilters {
    return {
      key: this.searchTerm.trim() || undefined,
      role: this.selectedRole === 'All' ? undefined : this.selectedRole,
      createdFrom: this.createdFrom || undefined,
      createdTo: this.createdTo || undefined,
    };
  }

  // Load users from the backend.
  loadUsers(page = this.currentPage): void {
    if (this.loading || page < 1) {
      return;
    }

    if (
      this.createdFrom &&
      this.createdTo &&
      this.createdFrom > this.createdTo
    ) {
      this.errorMessage = 'The start date cannot be after the end date.';
      return;
    }

    this.loading = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.userService
      .getUsers(this.getFilters(), page, this.pageSize)
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        next: (response) => {
          this.users = response.data.content ?? [];
          this.currentPage = response.data.page;
          this.totalPages = response.data.totalPages;
          this.totalUsers = response.data.totalElements;
        },
        error: (error: HttpErrorResponse) => {
          this.users = [];
          this.totalPages = 0;
          this.totalUsers = 0;
          this.currentPage = 1;

          // The backend returns 404 when no matching users exist.
          if (error.status === 404) {
            return;
          }

          this.errorMessage =
            error.error?.message || 'Unable to load users. Please try again.';
        },
      });
  }

  // Search and filtering.
  searchUsers(): void {
    this.currentPage = 1;
    this.loadUsers(1);
  }

  applyFilters(): void {
    this.searchUsers();
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.selectedRole = 'All';
    this.createdFrom = '';
    this.createdTo = '';
    this.currentPage = 1;

    this.loadUsers(1);
  }

  // Pagination.
  goToPreviousPage(): void {
    if (!this.loading && this.currentPage > 1) {
      this.loadUsers(this.currentPage - 1);
    }
  }

  goToNextPage(): void {
    if (!this.loading && this.currentPage < this.totalPages) {
      this.loadUsers(this.currentPage + 1);
    }
  }

  // Fetch complete user details.
  openUserDetails(user: AdminUser): void {
    this.showDetailsModal = true;
    this.detailsLoading = true;
    this.detailsError = '';
    this.selectedUser = null;

    this.userService
      .getUserById(user.id)
      .pipe(finalize(() => (this.detailsLoading = false)))
      .subscribe({
        next: (response) => {
          this.selectedUser = response.data;
        },
        error: (error: HttpErrorResponse) => {
          this.detailsError =
            error.error?.message ||
            'Unable to retrieve user details. Please try again.';
        },
      });
  }

  closeDetailsModal(): void {
    this.showDetailsModal = false;
    this.selectedUser = null;
    this.detailsError = '';
  }

  getRoleLabel(roles: string[]): string {
    if (roles.includes('ADMIN')) {
      return 'Admin';
    }

    if (roles.includes('USER')) {
      return 'Customer';
    }

    return 'No Role';
  }

  getRoleClass(roles: string[]): string {
    if (roles.includes('ADMIN')) {
      return 'admin';
    }

    if (roles.includes('USER')) {
      return 'customer';
    }

    return 'unknown';
  }
}
