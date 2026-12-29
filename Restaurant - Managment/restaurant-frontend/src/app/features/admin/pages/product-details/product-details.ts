
import {
  ChangeDetectorRef,
  Component,
  OnInit,
  inject,
} from '@angular/core';

import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize, Subscription } from 'rxjs';

import {
  AdminProductDetails,
  AdminProductDetailsService,
  AdminProductDetailsCreateRequest,
  AdminProductDetailsUpdateRequest,
} from '../../../../core/services/admin-product-details.service';

import { AdminProductService } from '../../../../core/services/admin-product.service';
import { Product } from '../../../../core/services/product.service';

interface ProductDetailsForm {
  productId: number | null;
  ingredients: string;
  calories: number | null;
  preparationTimeMinutes: number | null;
  servingSize: string;
}

@Component({
  selector: 'app-product-details',
  imports: [FormsModule],
  templateUrl: './product-details.html',
  styleUrl: './product-details.scss',
})
export class ProductDetails implements OnInit {

  private readonly detailsService = inject(AdminProductDetailsService);
  private readonly productService = inject(AdminProductService);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly pageSize = 10;

  details: AdminProductDetails[] = [];
  products: Product[] = [];

  currentPage = 1;
  totalPages = 0;
  totalDetails = 0;

  loading = false;
  productsLoading = false;
  saving = false;

  errorMessage = '';
  successMessage = '';
  productsErrorMessage = '';

  deletingDetailsId: number | null = null;

  showModal = false;
  isEditing = false;
  editingId: number | null = null;
  editingProductName = '';

  formData: ProductDetailsForm = this.getEmptyForm();

  searchTerm = '';
  private detailsRequest?: Subscription;
  private searchTimer?: ReturnType<typeof setTimeout>;

  onSearchChange(): void {
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.loadProductDetails(1), 350);
  }

  ngOnInit(): void {
    this.loadProductDetails();
    this.loadProducts();
  }

  // Statistics

  get detailsWithCalories(): number {
    return this.details.filter(
      item => item.calories !== null,
    ).length;
  }

  get detailsWithPreparationTime(): number {
    return this.details.filter(
      item => item.preparationTimeMinutes !== null,
    ).length;
  }

  // Load Product Details

  loadProductDetails(page: number = this.currentPage): void {
    if (!Number.isInteger(page) || page < 1) {
      return;
    }

    this.detailsRequest?.unsubscribe();
    this.loading = true;
    this.errorMessage = '';
    this.cdr.markForCheck();

    const key = this.searchTerm.trim();
    const request = key
      ? this.detailsService.getProductDetails(page, this.pageSize, key)
      : this.detailsService.getProductDetails(page, this.pageSize);

    this.detailsRequest = request
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: response => {
          if (!response.success || !response.data) {
            this.details = [];
            this.totalDetails = 0;
            this.totalPages = 0;

            this.errorMessage =
              response.message || 'Unable to load product details.';

            return;
          }

          this.details = response.data.content ?? [];
          this.currentPage = response.data.page;
          this.totalPages = response.data.totalPages;
          this.totalDetails = response.data.totalElements;
        },

        error: (error: HttpErrorResponse) => {
          this.details = [];
          this.totalDetails = 0;
          this.totalPages = 0;

          this.errorMessage =
            error.error?.message ||
            'Something went wrong while loading product details.';
        },
      });
  }

  // Load Products for Selection

  private loadProducts(): void {
    this.productsLoading = true;
    this.productsErrorMessage = '';

    this.productService.getProducts(1, 50)
      .pipe(
        finalize(() => {
          this.productsLoading = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: response => {
          if (!response.success || !response.data) {
            this.products = [];
            this.productsErrorMessage =
              response.message || 'Unable to load products.';
            return;
          }

          this.products = response.data.content ?? [];
        },

        error: (error: HttpErrorResponse) => {
          this.products = [];
          this.productsErrorMessage =
            error.error?.message || 'Unable to load products.';
        },
      });
  }

  // Pagination

  goToPreviousPage(): void {
    if (this.currentPage > 1 && !this.loading) {
      this.loadProductDetails(this.currentPage - 1);
    }
  }

  goToNextPage(): void {
    if (
      this.currentPage < this.totalPages &&
      !this.loading
    ) {
      this.loadProductDetails(this.currentPage + 1);
    }
  }

  // Form

  private getEmptyForm(): ProductDetailsForm {
    return {
      productId: null,
      ingredients: '',
      calories: null,
      preparationTimeMinutes: null,
      servingSize: '',
    };
  }

  openAddModal(): void {
    this.isEditing = false;
    this.editingId = null;
    this.formData = this.getEmptyForm();
    this.errorMessage = '';
    this.showModal = true;
  }

  openEditModal(item: AdminProductDetails): void {
    this.isEditing = true;
    this.editingId = item.id;
    this.editingProductName = item.productName;

    this.formData = {
      productId: item.productId,
      ingredients: item.ingredients,
      calories: item.calories,
      preparationTimeMinutes: item.preparationTimeMinutes,
      servingSize: item.servingSize ?? '',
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

  // Save Product Details

  saveProductDetails(): void {
    if (this.saving) return;

    const ingredients = this.formData.ingredients.trim();
    const servingSize = this.formData.servingSize.trim();

    const calories = this.formData.calories;
    const preparationTimeMinutes =
      this.formData.preparationTimeMinutes;

    if (
      !ingredients ||
      ingredients.length > 1000 ||
      (calories !== null &&
        (!Number.isInteger(calories) || calories < 0 || calories > 10000)) ||
      (preparationTimeMinutes !== null &&
        (!Number.isInteger(preparationTimeMinutes) ||
          preparationTimeMinutes < 1 ||
          preparationTimeMinutes > 1440)) ||
      servingSize.length > 100
    ) {
      this.errorMessage = 'Please provide valid product details.';
      return;
    }

    const requestData = {
      ingredients,
      calories,
      preparationTimeMinutes,
      servingSize: servingSize || null,
    };

    let operation;

    if (this.isEditing && this.editingId !== null) {
      const request: AdminProductDetailsUpdateRequest = {
        ...requestData,
        id: this.editingId,
      };

      operation = this.detailsService.updateProductDetails(request);
    } else {
      const productId = this.formData.productId;

      if (
        productId === null ||
        !Number.isInteger(productId) ||
        productId <= 0
      ) {
        this.errorMessage = 'Please select a product.';
        return;
      }

      const request: AdminProductDetailsCreateRequest = {
        ...requestData,
        productId,
      };

      operation = this.detailsService.createProductDetails(request);
    }

    this.saving = true;
    this.errorMessage = '';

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
              response.message || 'Unable to save product details.';
            return;
          }

          const wasEditing = this.isEditing;

          this.successMessage =
            response.message || 'Product details saved successfully.';

          this.showModal = false;
          this.formData = this.getEmptyForm();
          this.editingId = null;
          this.isEditing = false;

          const targetPage = wasEditing ? this.currentPage : 1;

          this.loadProductDetails(targetPage);
        },

        error: (error: HttpErrorResponse) => {
          this.errorMessage =
            error.error?.message ||
            'Something went wrong while saving product details.';
        },
      });
  }

  // Delete Product Details

  deleteProductDetails(item: AdminProductDetails): void {
    if (
      this.deletingDetailsId !== null ||
      this.loading
    ) {
      return;
    }

    const confirmed = confirm(
      `Are you sure you want to delete the details for "${item.productName}"?`,
    );

    if (!confirmed) return;

    this.deletingDetailsId = item.id;
    this.errorMessage = '';
    this.successMessage = '';

    this.detailsService.deleteProductDetails(item.id)
      .pipe(
        finalize(() => {
          this.deletingDetailsId = null;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: response => {
          if (!response.success) {
            this.errorMessage =
              response.message || 'Unable to delete product details.';
            return;
          }

          this.successMessage =
            response.message || 'Product details deleted successfully.';

          const targetPage =
            this.details.length === 1 && this.currentPage > 1
              ? this.currentPage - 1
              : this.currentPage;

          this.loadProductDetails(targetPage);
        },

        error: (error: HttpErrorResponse) => {
          this.errorMessage =
            error.error?.message ||
            'Something went wrong while deleting product details.';
        },
      });
  }
}
