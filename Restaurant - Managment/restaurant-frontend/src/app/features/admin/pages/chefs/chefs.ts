import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize, Subscription } from 'rxjs';

import {
  AdminChef,
  AdminChefRequest,
  AdminChefService,
} from '../../../../core/services/admin-chef.service';

interface ChefForm {
  name: string;
  specialization: string;
  logoPath: string;
  facebookLink: string;
  twitterLink: string;
  instagramLink: string;
}

@Component({
  selector: 'app-chefs',
  imports: [FormsModule],
  templateUrl: './chefs.html',
  styleUrl: './chefs.scss',
})
export class Chefs implements OnInit {
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly chefService = inject(AdminChefService);

  readonly pageSize = 10;

  chefs: AdminChef[] = [];

  currentPage = 1;
  totalPages = 0;
  totalChefs = 0;

  searchTerm = '';

  loading = false;
  saving = false;
  deletingChefId: number | null = null;

  errorMessage = '';
  successMessage = '';

  showModal = false;
  isEditing = false;
  editingId: number | null = null;

  formData: ChefForm = this.getEmptyForm();

  ngOnInit(): void {
    this.loadChefs();
  }

  // Searching is done by the backend.
  get filteredChefs(): AdminChef[] {
    return this.chefs;
  }

  private chefsRequest?: Subscription;
  private searchTimer?: ReturnType<typeof setTimeout>;

  onSearchChange(): void {
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.loadChefs(1), 350);
  }

  getEmptyForm(): ChefForm {
    return {
      name: '',
      specialization: '',
      logoPath: '',
      facebookLink: '',
      twitterLink: '',
      instagramLink: '',
    };
  }

  loadChefs(page = this.currentPage): void {
    if (page < 1) {
      return;
    }

    this.chefsRequest?.unsubscribe();
    this.loading = true;
    this.cdr.markForCheck();
    this.errorMessage = '';

    this.chefsRequest = this.chefService
      .getChefs(page, this.pageSize, this.searchTerm.trim())
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (response) => {
          this.chefs = response.data.content ?? [];
          this.currentPage = response.data.page;
          this.totalPages = response.data.totalPages;
          this.totalChefs = response.data.totalElements;
        },
        error: (error: HttpErrorResponse) => {
          this.chefs = [];
          this.totalPages = 0;
          this.totalChefs = 0;
          this.errorMessage = error.error?.message || 'Unable to load chefs. Please try again.';
        },
      });
  }

  goToPreviousPage(): void {
    if (!this.loading && this.currentPage > 1) {
      this.loadChefs(this.currentPage - 1);
    }
  }

  goToNextPage(): void {
    if (!this.loading && this.currentPage < this.totalPages) {
      this.loadChefs(this.currentPage + 1);
    }
  }

  openAddModal(): void {
    this.isEditing = false;
    this.editingId = null;
    this.formData = this.getEmptyForm();
    this.errorMessage = '';
    this.showModal = true;
  }

  openEditModal(chef: AdminChef): void {
    this.isEditing = true;
    this.editingId = chef.id;

    this.formData = {
      name: chef.name,
      specialization: chef.specialization,
      logoPath: chef.logoPath ?? '',
      facebookLink: chef.facebookLink ?? '',
      twitterLink: chef.twitterLink ?? '',
      instagramLink: chef.instagramLink ?? '',
    };

    this.errorMessage = '';
    this.showModal = true;
  }

  closeModal(): void {
    if (this.saving) {
      return;
    }

    this.showModal = false;
    this.formData = this.getEmptyForm();
  }

  saveChef(): void {
    const name = this.formData.name.trim();
    const specialization = this.formData.specialization.trim();

    if (!name || !specialization || this.saving) {
      return;
    }

    const request: AdminChefRequest = {
      name,
      specialization,
      logoPath: this.cleanValue(this.formData.logoPath),
      facebookLink: this.cleanValue(this.formData.facebookLink),
      twitterLink: this.cleanValue(this.formData.twitterLink),
      instagramLink: this.cleanValue(this.formData.instagramLink),
    };

    const wasEditing = this.isEditing;
    const editingId = this.editingId;

    if (wasEditing && editingId === null) {
      return;
    }

    this.saving = true;
    this.errorMessage = '';
    this.successMessage = '';

    const saveRequest = wasEditing
      ? this.chefService.updateChef({
          ...request,
          id: editingId!,
        })
      : this.chefService.createChef(request);

    saveRequest
      .pipe(
        finalize(() => {
          this.saving = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (response) => {
          this.successMessage =
            response.message ||
            (wasEditing ? 'Chef updated successfully.' : 'Chef created successfully.');

          this.showModal = false;
          this.formData = this.getEmptyForm();

          const targetPage = wasEditing
            ? this.currentPage
            : Math.max(1, Math.ceil((this.totalChefs + 1) / this.pageSize));

          this.loadChefs(targetPage);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage = error.error?.message || 'Unable to save chef. Please try again.';
        },
      });
  }

  deleteChef(id: number): void {
    if (this.deletingChefId !== null) {
      return;
    }

    const confirmed = confirm('Are you sure you want to delete this chef?');

    if (!confirmed) {
      return;
    }

    this.deletingChefId = id;
    this.errorMessage = '';
    this.successMessage = '';

    const targetPage =
      this.chefs.length === 1 && this.currentPage > 1 ? this.currentPage - 1 : this.currentPage;

    this.chefService
      .deleteChef(id)
      .pipe(
        finalize(() => {
          this.deletingChefId = null;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: (response) => {
          this.successMessage = response.message || 'Chef deleted successfully.';

          this.loadChefs(targetPage);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage = error.error?.message || 'Unable to delete chef. Please try again.';
        },
      });
  }

  private cleanValue(value: string): string | null {
    const cleaned = value.trim();
    return cleaned ? cleaned : null;
  }
}
