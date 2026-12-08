import {
  ChangeDetectorRef,
  Component,
  OnInit,
  inject,
} from '@angular/core';

import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';

import {
  AdminCategory,
  AdminCategoryService,
  CategoryRequest,
} from '../../../../core/services/admin-category.service';

@Component({
  selector: 'app-categories',
  imports: [FormsModule],
  templateUrl: './categories.html',
  styleUrl: './categories.scss',
})
export class Categories implements OnInit {

  private readonly categoryService = inject(AdminCategoryService);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly pageSize = 10;

  categories: AdminCategory[] = [];

  currentPage = 1;
  totalPages = 0;
  totalCategories = 0;

  searchTerm = '';

  loading = false;
  saving = false;
  deletingCategoryId: number | null = null;

  errorMessage = '';
  successMessage = '';

  showModal = false;
  isEditing = false;
  editingId: number | null = null;

  formData = this.getEmptyForm();

  ngOnInit(): void {
    this.loadCategories();
  }

  get popularCategories(): number {
    return this.categories.filter(
      category => category.popular,
    ).length;
  }

  get currentPageCategories(): number {
    return this.categories.length;
  }

  loadCategories(page: number = this.currentPage): void {
    if (
      this.loading ||
      !Number.isInteger(page) ||
      page < 1 ||
      (this.totalPages > 0 && page > this.totalPages)
    ) {
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    const key = this.searchTerm.trim();

    const request = key
      ? this.categoryService.searchCategories(
        key,
        page,
        this.pageSize,
      )
      : this.categoryService.getCategories(
        page,
        this.pageSize,
      );

    request
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: response => {
          if (!response.success || !response.data) {
            this.categories = [];
            this.totalCategories = 0;
            this.totalPages = 0;

            this.errorMessage =
              response.message || 'Unable to load categories.';

            return;
          }

          this.categories = response.data.content ?? [];
          this.currentPage = response.data.page;
          this.totalPages = response.data.totalPages;
          this.totalCategories = response.data.totalElements;
        },

        error: (error: HttpErrorResponse) => {
          this.categories = [];
          this.totalCategories = 0;
          this.totalPages = 0;

          if (key && error.status === 404) {
            this.errorMessage = '';
            return;
          }

          this.errorMessage =
            error.error?.message ||
            'Something went wrong while loading categories.';
        },
      });
  }

  searchCategories(): void {
    if (this.loading) return;

    this.currentPage = 1;
    this.totalPages = 0;

    this.loadCategories(1);
  }

  clearSearch(): void {
    if (this.loading) return;

    this.searchTerm = '';
    this.currentPage = 1;
    this.totalPages = 0;

    this.loadCategories(1);
  }

  goToPreviousPage(): void {
    if (this.currentPage > 1 && !this.loading) {
      this.loadCategories(this.currentPage - 1);
    }
  }

  goToNextPage(): void {
    if (
      this.currentPage < this.totalPages &&
      !this.loading
    ) {
      this.loadCategories(this.currentPage + 1);
    }
  }

  private getEmptyForm() {
    return {
      name: '',
      logo: '',
      flag: '',
      imagePath: '',
      popular: false,
    };
  }

  openAddModal(): void {
    this.isEditing = false;
    this.editingId = null;
    this.formData = this.getEmptyForm();
    this.errorMessage = '';
    this.showModal = true;
  }

  openEditModal(category: AdminCategory): void {
    this.isEditing = true;
    this.editingId = category.id;

    this.formData = {
      name: category.name,
      logo: category.logo,
      flag: category.flag,
      imagePath: category.imagePath ?? '',
      popular: category.popular,
    };

    this.errorMessage = '';
    this.showModal = true;
  }

  closeModal(): void {
    if (this.saving) return;

    this.showModal = false;
    this.formData = this.getEmptyForm();
    this.editingId = null;
    this.errorMessage = '';
  }

  saveCategory(): void {
    if (this.saving) return;

    const name = this.formData.name.trim();
    const logo = this.formData.logo.trim();
    const flag = this.formData.flag.trim();
    const imagePath = this.formData.imagePath.trim();

    if (!name || !logo || !flag) {
      this.errorMessage =
        'Name, logo and flag are required.';
      return;
    }

    const request: CategoryRequest = {
      name,
      logo,
      flag,
      imagePath,
      popular: this.formData.popular,
    };

    this.saving = true;
    this.errorMessage = '';

    const operation = this.isEditing && this.editingId !== null
      ? this.categoryService.updateCategory({
        ...request,
        id: this.editingId,
      })
      : this.categoryService.createCategory(request);

    operation
      .pipe(
        finalize(() => {
          this.saving = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: response => {
          if (!response.success || !response.data) {
            this.errorMessage =
              response.message || 'Unable to save category.';
            return;
          }

          this.successMessage =
            response.message || 'Category saved successfully.';

          this.showModal = false;
          this.formData = this.getEmptyForm();
          this.editingId = null;

          this.currentPage = 1;
          this.totalPages = 0;

          this.loadCategories(1);
        },

        error: error => {
          this.errorMessage =
            error?.error?.message ||
            'Something went wrong while saving the category.';
        },
      });
  }

  deleteCategory(category: AdminCategory): void {
    if (this.deletingCategoryId !== null || this.loading) {
      return;
    }

    const confirmed = confirm(
      `Are you sure you want to delete "${category.name}"?`,
    );

    if (!confirmed) return;

    this.deletingCategoryId = category.id;
    this.errorMessage = '';
    this.successMessage = '';

    this.categoryService.deleteCategory(category.id)
      .pipe(
        finalize(() => {
          this.deletingCategoryId = null;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: response => {
          if (!response.success) {
            this.errorMessage =
              response.message || 'Unable to delete category.';
            return;
          }

          this.successMessage =
            response.message || 'Category deleted successfully.';

          const targetPage =
            this.categories.length === 1 && this.currentPage > 1
              ? this.currentPage - 1
              : this.currentPage;

          this.loadCategories(targetPage);
        },

        error: error => {
          this.errorMessage =
            error?.error?.message ||
            'Something went wrong while deleting the category.';
        },
      });
  }
}
