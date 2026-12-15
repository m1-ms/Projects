
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { of } from 'rxjs';

import { ProductDetails } from './product-details';

import {
  AdminProductDetailsService,
} from '../../../../core/services/admin-product-details.service';

import {
  AdminProductService,
} from '../../../../core/services/admin-product.service';

const mockDetails = [
  {
    id: 1,
    productId: 7,
    productName: 'Classic Burger',
    ingredients: 'Beef, cheese, lettuce',
    calories: 520,
    preparationTimeMinutes: 15,
    servingSize: '1 Person',
  },
  {
    id: 2,
    productId: 8,
    productName: 'Chicken Pizza',
    ingredients: 'Chicken, cheese, tomato',
    calories: null,
    preparationTimeMinutes: null,
    servingSize: null,
  },
];

const mockProduct = {
  id: 7,
  name: 'Classic Burger',
  description: 'Classic beef burger',
  price: 9.5,
  categoryId: 1,
  categoryName: 'Burgers',
  imagePath: null,
  featured: false,
  active: true,
};

describe('ProductDetails', () => {
  let component: ProductDetails;
  let fixture: ComponentFixture<ProductDetails>;

  let detailsService: {
    getProductDetails: ReturnType<typeof vi.fn>;
    getProductDetailsById: ReturnType<typeof vi.fn>;
    createProductDetails: ReturnType<typeof vi.fn>;
    updateProductDetails: ReturnType<typeof vi.fn>;
    deleteProductDetails: ReturnType<typeof vi.fn>;
  };

  let productService: {
    getProducts: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    detailsService = {
      getProductDetails: vi.fn().mockReturnValue(
        of({
          success: true,
          message: 'Retrieved successfully',
          data: {
            content: mockDetails,
            page: 1,
            size: 10,
            totalElements: 2,
            totalPages: 1,
          },
        }),
      ),

      getProductDetailsById: vi.fn(),

      createProductDetails: vi.fn().mockReturnValue(
        of({
          success: true,
          message: 'Created successfully',
          data: mockDetails[0],
        }),
      ),

      updateProductDetails: vi.fn().mockReturnValue(
        of({
          success: true,
          message: 'Updated successfully',
          data: mockDetails[0],
        }),
      ),

      deleteProductDetails: vi.fn().mockReturnValue(
        of({
          success: true,
          message: 'Deleted successfully',
          data: null,
        }),
      ),
    };

    productService = {
      getProducts: vi.fn().mockReturnValue(
        of({
          success: true,
          message: 'Retrieved successfully',
          data: {
            content: [mockProduct],
            page: 1,
            size: 50,
            totalElements: 1,
            totalPages: 1,
          },
        }),
      ),
    };

    await TestBed.configureTestingModule({
      imports: [ProductDetails],
      providers: [
        {
          provide: AdminProductDetailsService,
          useValue: detailsService,
        },
        {
          provide: AdminProductService,
          useValue: productService,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ProductDetails);
    component = fixture.componentInstance;

    fixture.detectChanges();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load product details on initialization', () => {
    expect(detailsService.getProductDetails)
      .toHaveBeenCalledWith(1, 10);

    expect(component.details).toEqual(mockDetails);
    expect(component.totalDetails).toBe(2);
  });

  it('should load products for the selection list', () => {
    expect(productService.getProducts)
      .toHaveBeenCalledWith(1, 50);

    expect(component.products).toEqual([mockProduct]);
  });

  it('should calculate records with calories', () => {
    expect(component.detailsWithCalories).toBe(1);
  });

  it('should calculate records with preparation time', () => {
    expect(component.detailsWithPreparationTime).toBe(1);
  });

  it('should open the add modal with an empty form', () => {
    component.openAddModal();

    expect(component.showModal).toBe(true);
    expect(component.isEditing).toBe(false);
    expect(component.formData.productId).toBeNull();
    expect(component.formData.ingredients).toBe('');
  });

  it('should populate the form when editing a record', () => {
    component.openEditModal(mockDetails[0]);

    expect(component.showModal).toBe(true);
    expect(component.isEditing).toBe(true);
    expect(component.editingId).toBe(1);
    expect(component.formData.productId).toBe(7);
    expect(component.formData.ingredients)
      .toBe('Beef, cheese, lettuce');
  });

  it('should close the modal and reset the form', () => {
    component.openAddModal();
    component.formData.ingredients = 'Test ingredients';

    component.closeModal();

    expect(component.showModal).toBe(false);
    expect(component.formData.ingredients).toBe('');
  });

  it('should reject empty ingredients', () => {
    component.openAddModal();
    component.formData.productId = 7;

    component.saveProductDetails();

    expect(component.errorMessage).toBeTruthy();
    expect(detailsService.createProductDetails).not.toHaveBeenCalled();
  });

  it('should reject calories outside the allowed range', () => {
    component.openAddModal();

    component.formData.productId = 7;
    component.formData.ingredients = 'Beef and cheese';
    component.formData.calories = 10001;

    component.saveProductDetails();

    expect(component.errorMessage).toBeTruthy();
    expect(detailsService.createProductDetails).not.toHaveBeenCalled();
  });

  it('should reject preparation time outside the allowed range', () => {
    component.openAddModal();

    component.formData.productId = 7;
    component.formData.ingredients = 'Beef and cheese';
    component.formData.preparationTimeMinutes = 0;

    component.saveProductDetails();

    expect(component.errorMessage).toBeTruthy();
    expect(detailsService.createProductDetails).not.toHaveBeenCalled();
  });

  it('should require a product when creating details', () => {
    component.openAddModal();
    component.formData.ingredients = 'Beef and cheese';

    component.saveProductDetails();

    expect(component.errorMessage).toBe('Please select a product.');
    expect(detailsService.createProductDetails).not.toHaveBeenCalled();
  });

  it('should create product details successfully', () => {
    component.openAddModal();

    component.formData.productId = 7;
    component.formData.ingredients = 'Beef, cheese and lettuce';
    component.formData.calories = 450;
    component.formData.preparationTimeMinutes = 15;
    component.formData.servingSize = '1 Person';

    component.saveProductDetails();

    expect(detailsService.createProductDetails).toHaveBeenCalledWith({
      productId: 7,
      ingredients: 'Beef, cheese and lettuce',
      calories: 450,
      preparationTimeMinutes: 15,
      servingSize: '1 Person',
    });

    expect(component.showModal).toBe(false);
    expect(component.successMessage).toBe('Created successfully');
  });

  it('should update product details successfully', () => {
    component.openEditModal(mockDetails[0]);

    component.formData.ingredients = 'Updated ingredients';

    component.saveProductDetails();

    expect(detailsService.updateProductDetails).toHaveBeenCalledWith({
      id: 1,
      ingredients: 'Updated ingredients',
      calories: 520,
      preparationTimeMinutes: 15,
      servingSize: '1 Person',
    });

    expect(component.showModal).toBe(false);
    expect(component.successMessage).toBe('Updated successfully');
  });

  it('should delete product details after confirmation', () => {
    vi.stubGlobal('confirm', vi.fn().mockReturnValue(true));

    component.deleteProductDetails(mockDetails[0]);

    expect(detailsService.deleteProductDetails)
      .toHaveBeenCalledWith(1);

    expect(component.successMessage).toBe('Deleted successfully');
  });

  it('should not delete product details when confirmation is rejected', () => {
    vi.stubGlobal('confirm', vi.fn().mockReturnValue(false));

    component.deleteProductDetails(mockDetails[0]);

    expect(detailsService.deleteProductDetails).not.toHaveBeenCalled();
  });

  it('should request the next page', () => {
    component.totalPages = 2;

    component.goToNextPage();

    expect(detailsService.getProductDetails)
      .toHaveBeenLastCalledWith(2, 10);
  });

  it('should not go to the previous page when already on the first page', () => {
    component.currentPage = 1;

    component.goToPreviousPage();

    expect(detailsService.getProductDetails)
      .toHaveBeenCalledTimes(1);
  });
});
