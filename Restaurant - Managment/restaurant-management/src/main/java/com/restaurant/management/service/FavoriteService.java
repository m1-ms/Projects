package com.restaurant.management.service;

import com.restaurant.management.dto.response.PageResponse;
import com.restaurant.management.dto.response.ProductResponse;

public interface FavoriteService {

    PageResponse<ProductResponse> getFavorites(int page, int size);

    void addFavorite(Long productId);

    void removeFavorite(Long productId);

    void clearFavorites();
}