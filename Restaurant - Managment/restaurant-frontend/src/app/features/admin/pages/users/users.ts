import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';

import {
  AdminUser,
  AdminUserFilters,
  AdminUserService,
} from '../../../../core/services/admin-user.service';
import { NotificationService } from '../../../../core/services/notification';
import { AuthService } from '../../../../core/services/auth.service';

@Component({
  selector: 'app-users',
  imports: [FormsModule],
  templateUrl: './users.html',
  styleUrl: './users.scss',
})
export class Users implements OnInit {
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly userService = inject(AdminUserService);
  private readonly notificationService = inject(NotificationService);

  // Add and edit form.
  showForm = false;
  saving = false;
  formError = '';
  form = this.emptyForm();

  private readonly authService = inject(AuthService);

  editingMe = false;

  isMe(user: AdminUser): boolean {
    return user.username === this.authService.getUser()?.username;
  }

  openEditMe(user: AdminUser): void {
    this.editingMe = true;
    this.form = {
      ...this.emptyForm(),
      email: user.email ?? '',
      age: user.age ?? 18,
      phoneNumber: user.phoneNumber ?? '',
      address: user.address ?? '',
    };
    this.formError = '';
    this.showForm = true;
  }

  changeRole(user: AdminUser): void {
    const role = user.roles.includes('ADMIN') ? 'USER' : 'ADMIN';
    const label = role === 'ADMIN' ? 'Admin' : 'Customer';

    if (!confirm(`Make ${user.username} ${label}?`)) {
      return;
    }

    this.userService.setRole(user.id, role).subscribe({
      next: (response) => {
        this.notificationService.success(response.message);
        this.loadUsers();
        this.cdr.markForCheck();
      },
      error: (error: HttpErrorResponse) => {
        this.notificationService.error(error.error?.message || 'Unable to change the role.');
      },
    });
  }

  openAddUser(): void {
    this.editingMe = false;
    this.form = this.emptyForm();
    this.formError = '';
    this.showForm = true;
  }

  closeForm(): void {
    this.showForm = false;
  }

  saveUser(): void {
    if (this.saving) {
      return;
    }

    this.saving = true;
    this.formError = '';

    const { email, age, phoneNumber, address } = this.form;
    const request = this.editingMe
      ? this.userService.updateMyDetails({ email, age, phoneNumber, address })
      : this.userService.createUser(this.form);

    request
      .pipe(
        finalize(() => {
          this.saving = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (response) => {
          this.showForm = false;
          this.notificationService.success(response.message);
          this.loadUsers();
        },
        error: (error: HttpErrorResponse) => {
          const fields = error.error?.errors;
          this.formError = fields
            ? Object.values(fields).join(' ')
            : error.error?.message || 'Unable to save the user.';
        },
      });
  }

  removeUser(user: AdminUser): void {
    if (!confirm(`Delete user ${user.username}?`)) {
      return;
    }

    this.userService.deleteUser(user.id).subscribe({
      next: (response) => {
        this.notificationService.success(response.message);
        this.loadUsers(this.users.length === 1 && this.currentPage > 1 ? this.currentPage - 1 : this.currentPage);
        this.cdr.markForCheck();
      },
      error: (error: HttpErrorResponse) => {
        this.notificationService.error(error.error?.message || 'Unable to delete the user.');
      },
    });
  }

  private emptyForm() {
    return {
      username: '',
      email: '',
      password: '',
      age: 18,
      phoneNumber: '',
      address: '',
      role: 'USER' as 'ADMIN' | 'USER',
    };
  }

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

  showDetailsModal = false;
  detailsLoading = false;
  detailsError = '';
  selectedUser: AdminUser | null = null;

  ngOnInit(): void {
    this.loadUsers();
  }

  get adminUsers(): number {
    return this.users.filter((user) => user.roles.includes('ADMIN')).length;
  }

  get customerUsers(): number {
    return this.users.filter((user) => user.roles.includes('USER')).length;
  }

  private getFilters(): AdminUserFilters {
    return {
      key: this.searchTerm.trim() || undefined,
      role: this.selectedRole === 'All' ? undefined : this.selectedRole,
      createdFrom: this.createdFrom || undefined,
      createdTo: this.createdTo || undefined,
    };
  }

  loadUsers(page = this.currentPage): void {
    if (this.loading || page < 1) {
      return;
    }

    if (this.createdFrom && this.createdTo && this.createdFrom > this.createdTo) {
      this.errorMessage = 'The start date cannot be after the end date.';
      return;
    }

    this.loading = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.userService
      .getUsers(this.getFilters(), page, this.pageSize)
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
      )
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

          this.errorMessage = error.error?.message || 'Unable to load users. Please try again.';
        },
      });
  }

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

  openUserDetails(user: AdminUser): void {
    this.showDetailsModal = true;
    this.detailsLoading = true;
    this.detailsError = '';
    this.selectedUser = null;

    this.userService
      .getUserById(user.id)
      .pipe(
        finalize(() => {
          this.detailsLoading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (response) => {
          this.selectedUser = response.data;
        },
        error: (error: HttpErrorResponse) => {
          this.detailsError =
            error.error?.message || 'Unable to retrieve user details. Please try again.';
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
