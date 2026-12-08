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
  AdminProductService,
  AdminProductRequest,
} from '../../../../core/services/admin-product.service';

import {
  Product as ApiProduct,
} from '../../../../core/services/product.service';

import {
  Category,
  CategoryService,
} from '../../../../core/services/category.service';

interface ProductForm {
  name: string;
  description: string;
  categoryId: number | null;
  price: number | null;
  imagePath: string;
  featured: boolean;
  active: boolean;
}

@Component({
  selector: 'app-products',
  imports: [FormsModule],
  templateUrl: './products.html',
  styleUrl: './products.scss',
})
export class Products implements OnInit {

  private readonly productService = inject(AdminProductService);
  private readonly categoryService = inject(CategoryService);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly pageSize = 10;

  products: ApiProduct[] = [];
  categories: Category[] = [];

  currentPage = 1;
  totalPages = 0;
  totalProducts = 0;

  searchTerm = '';
  selectedCategoryId: number | null = null;
  selectedStatus = 'All';

  loading = false;
  categoriesLoading = false;
  saving = false;

  errorMessage = '';
  successMessage = '';
  categoryErrorMessage = '';

  updatingProductId: number | null = null;
  deletingProductId: number | null = null;

  showModal = false;
  isEditing = false;
  editingId: number | null = null;

  formData: ProductForm = this.getEmptyForm();

  ngOnInit(): void {
    this.loadCategories();
    this.loadProducts();
  }

  // Statistics

  get activeProducts(): number {
    return this.products.filter(
      product => product.active,
    ).length;
  }

  get inactiveProducts(): number {
    return this.products.filter(
      product => !product.active,
    ).length;
  }

  get featuredProducts(): number {
    return this.products.filter(
      product => product.featured,
    ).length;
  }

  get currentPageProducts(): number {
    return this.products.length;
  }

  // Filtered Products

  get filteredProducts(): ApiProduct[] {
    return this.products.filter(product => {
      const matchesStatus =
        this.selectedStatus === 'All' ||
        (this.selectedStatus === 'Active' && product.active) ||
        (this.selectedStatus === 'Inactive' && !product.active);

      return matchesStatus;
    });
  }

  // Load Categories

  private loadCategories(): void {
    this.categoriesLoading = true;
    this.categoryErrorMessage = '';

    this.categoryService.getCategories(1, 50)
      .pipe(
        finalize(() => {
          this.categoriesLoading = false;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: response => {
          if (!response.success || !response.data) {
            this.categories = [];
            this.categoryErrorMessage =
              response.message || 'Unable to load categories.';
            return;
          }

          this.categories = response.data.content ?? [];
        },

        error: (error: HttpErrorResponse) => {
          this.categories = [];
          this.categoryErrorMessage =
            error.error?.message ||
            'Unable to load product categories.';
        },
      });
  }

  // Load Products

  loadProducts(page: number = this.currentPage): void {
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
    const categoryId = this.selectedCategoryId;

    const hasFilters = Boolean(key) || categoryId !== null;

    const request = hasFilters
      ? this.productService.searchProducts(
        key,
        categoryId,
        page,
        this.pageSize,
      )
      : this.productService.getProducts(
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
            this.products = [];
            this.totalProducts = 0;
            this.totalPages = 0;

            this.errorMessage =
              response.message || 'Unable to load products.';

            return;
          }

          this.products = response.data.content ?? [];
          this.currentPage = response.data.page;
          this.totalPages = response.data.totalPages;
          this.totalProducts = response.data.totalElements;
        },

        error: (error: HttpErrorResponse) => {
          this.products = [];

          if (hasFilters && error.status === 404) {
            this.totalProducts = 0;
            this.totalPages = 0;
            return;
          }

          this.errorMessage =
            error.error?.message ||
            'Something went wrong while loading products.';
        },
      });
  }

  // Search and Filters

  searchProducts(): void {
    if (this.loading) return;

    this.currentPage = 1;
    this.totalPages = 0;

    this.loadProducts(1);
  }

  applyFilters(): void {
    if (this.loading) return;

    this.currentPage = 1;
    this.totalPages = 0;

    this.loadProducts(1);
  }

  clearFilters(): void {
    if (this.loading) return;

    this.searchTerm = '';
    this.selectedCategoryId = null;
    this.selectedStatus = 'All';

    this.currentPage = 1;
    this.totalPages = 0;

    this.loadProducts(1);
  }

  // Pagination

  goToPreviousPage(): void {
    if (this.currentPage > 1 && !this.loading) {
      this.loadProducts(this.currentPage - 1);
    }
  }

  goToNextPage(): void {
    if (
      this.currentPage < this.totalPages &&
      !this.loading
    ) {
      this.loadProducts(this.currentPage + 1);
    }
  }

  // Form

  private getEmptyForm(): ProductForm {
    return {
      name: '',
      description: '',
      categoryId: null,
      price: null,
      imagePath: '',
      featured: false,
      active: true,
    };
  }

  openAddModal(): void {
    this.isEditing = false;
    this.editingId = null;
    this.formData = this.getEmptyForm();
    this.errorMessage = '';

    this.showModal = true;
  }

  openEditModal(product: ApiProduct): void {
    this.isEditing = true;
    this.editingId = product.id;

    this.formData = {
      name: product.name,
      description: product.description,
      categoryId: product.categoryId,
      price: product.price,
      imagePath: product.imagePath ?? '',
      featured: product.featured,
      active: product.active,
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

  saveProduct(): void {
    if (this.saving) return;

    const name = this.formData.name.trim();
    const description = this.formData.description.trim();
    const imagePath = this.formData.imagePath.trim();

    const price = Number(this.formData.price);
    const categoryId = this.formData.categoryId;

    if (
      !name ||
      !description ||
      categoryId === null ||
      !Number.isInteger(categoryId) ||
      categoryId <= 0 ||
      !Number.isFinite(price) ||
      price <= 0
    ) {
      this.errorMessage =
        'Please provide valid product information.';
      return;
    }

    const request: AdminProductRequest = {
      name,
      description,
      price,
      categoryId,
      imagePath: imagePath || null,
      featured: this.formData.featured,
      active: this.formData.active,
    };

    this.saving = true;
    this.errorMessage = '';

    const operation =
      this.isEditing && this.editingId !== null
        ? this.productService.updateProduct({
          ...request,
          id: this.editingId,
        })
        : this.productService.createProduct(request);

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
              response.message || 'Unable to save product.';
            return;
          }

          this.successMessage =
            response.message || 'Product saved successfully.';

          this.showModal = false;
          this.formData = this.getEmptyForm();
          this.editingId = null;

          if (!this.isEditing) {
            this.searchTerm = '';
            this.selectedCategoryId = null;
            this.selectedStatus = 'All';
          }

          this.currentPage = 1;
          this.totalPages = 0;

          this.loadProducts(1);
        },

        error: error => {
          this.errorMessage =
            error?.error?.message ||
            'Something went wrong while saving the product.';
        },
      });
  }

  // Update Product Status

  toggleStatus(product: ApiProduct): void {
    this.updateProduct(product, {
      active: !product.active,
    });
  }

  // Update Featured Status

  toggleFeatured(product: ApiProduct): void {
    this.updateProduct(product, {
      featured: !product.featured,
    });
  }

  private updateProduct(
    product: ApiProduct,
    changes: Partial<Pick<ApiProduct, 'active' | 'featured'>>,
  ): void {
    if (
      this.updatingProductId !== null ||
      this.saving
    ) {
      return;
    }

    this.updatingProductId = product.id;
    this.errorMessage = '';

    this.productService.updateProduct({
      id: product.id,
      name: product.name,
      description: product.description,
      price: product.price,
      categoryId: product.categoryId,
      imagePath: product.imagePath,
      featured: changes.featured ?? product.featured,
      active: changes.active ?? product.active,
    })
      .pipe(
        finalize(() => {
          this.updatingProductId = null;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: response => {
          if (!response.success || !response.data) {
            this.errorMessage =
              response.message || 'Unable to update product.';
            return;
          }

          this.products = this.products.map(item =>
            item.id === product.id ? response.data : item,
          );

          this.successMessage =
            response.message || 'Product updated successfully.';
        },

        error: error => {
          this.errorMessage =
            error?.error?.message ||
            'Something went wrong while updating the product.';
        },
      });
  }

  // Delete Product

  deleteProduct(product: ApiProduct): void {
    if (
      this.deletingProductId !== null ||
      this.loading
    ) {
      return;
    }

    const confirmed = confirm(
      `Are you sure you want to delete "${product.name}"?`,
    );

    if (!confirmed) return;

    this.deletingProductId = product.id;
    this.errorMessage = '';
    this.successMessage = '';

    this.productService.deleteProduct(product.id)
      .pipe(
        finalize(() => {
          this.deletingProductId = null;
          this.cdr.detectChanges();
        }),
      )
      .subscribe({
        next: response => {
          if (!response.success) {
            this.errorMessage =
              response.message || 'Unable to delete product.';
            return;
          }

          this.successMessage =
            response.message || 'Product deleted successfully.';

          const targetPage =
            this.products.length === 1 && this.currentPage > 1
              ? this.currentPage - 1
              : this.currentPage;

          this.loadProducts(targetPage);
        },

        error: error => {
          this.errorMessage =
            error?.error?.message ||
            'Unable to delete this product. It may be linked to an order.';
        },
      });
  }

  getCategoryName(categoryId: number): string {
    return this.categories.find(
      category => category.id === categoryId,
    )?.name ?? 'Unknown Category';
  }
}
