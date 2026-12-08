import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';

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

  // Filter the currently loaded page.
  get filteredChefs(): AdminChef[] {
    const term = this.searchTerm.trim().toLowerCase();

    if (!term) {
      return this.chefs;
    }

    return this.chefs.filter((chef) =>
      chef.name.toLowerCase().includes(term) ||
      chef.specialization.toLowerCase().includes(term),
    );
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

  // Load chefs from the backend.
  loadChefs(page = this.currentPage): void {
    if (this.loading || page < 1) {
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    this.chefService
      .getChefs(page, this.pageSize)
      .pipe(finalize(() => (this.loading = false)))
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
          this.errorMessage =
            error.error?.message || 'Unable to load chefs. Please try again.';
        },
      });
  }

  // Pagination.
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

  // Open create modal.
  openAddModal(): void {
    this.isEditing = false;
    this.editingId = null;
    this.formData = this.getEmptyForm();
    this.errorMessage = '';
    this.showModal = true;
  }

  // Open edit modal.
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

  // Save a new chef or update an existing one.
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
      .pipe(finalize(() => (this.saving = false)))
      .subscribe({
        next: (response) => {
          this.successMessage =
            response.message ||
            (wasEditing
              ? 'Chef updated successfully.'
              : 'Chef created successfully.');

          this.showModal = false;
          this.formData = this.getEmptyForm();

          const targetPage = wasEditing
            ? this.currentPage
            : Math.max(1, Math.ceil((this.totalChefs + 1) / this.pageSize));

          this.loadChefs(targetPage);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage =
            error.error?.message || 'Unable to save chef. Please try again.';
        },
      });
  }

  // Delete a chef.
  deleteChef(id: number): void {
    if (this.deletingChefId !== null) {
      return;
    }

    const confirmed = confirm(
      'Are you sure you want to delete this chef?',
    );

    if (!confirmed) {
      return;
    }

    this.deletingChefId = id;
    this.errorMessage = '';
    this.successMessage = '';

    const targetPage =
      this.chefs.length === 1 && this.currentPage > 1
        ? this.currentPage - 1
        : this.currentPage;

    this.chefService
      .deleteChef(id)
      .pipe(finalize(() => (this.deletingChefId = null)))
      .subscribe({
        next: (response) => {
          this.successMessage =
            response.message || 'Chef deleted successfully.';

          this.loadChefs(targetPage);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage =
            error.error?.message || 'Unable to delete chef. Please try again.';
        },
      });
  }

  private cleanValue(value: string): string | null {
    const cleaned = value.trim();
    return cleaned ? cleaned : null;
  }
}
