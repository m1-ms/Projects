package com.restaurant.management.service.impl;

import com.restaurant.management.dto.response.PageResponse;
import com.restaurant.management.dto.response.ProductResponse;
import com.restaurant.management.entity.Product;
import com.restaurant.management.entity.RestaurantFavorite;
import com.restaurant.management.entity.RestaurantUser;
import com.restaurant.management.exception.ResourceNotFoundException;
import com.restaurant.management.mapper.ProductMapper;
import com.restaurant.management.repository.ProductRepository;
import com.restaurant.management.repository.RestaurantFavoriteRepository;
import com.restaurant.management.security.CurrentUserService;
import com.restaurant.management.service.FavoriteService;
import com.restaurant.management.util.PaginationUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class FavoriteServiceImpl implements FavoriteService {

    private final RestaurantFavoriteRepository favoriteRepository;
    private final ProductRepository productRepository;
    private final CurrentUserService currentUserService;
    private final ProductMapper productMapper;

    @Override
    @Transactional(readOnly = true)
    public PageResponse<ProductResponse> getFavorites(int page, int size) {
        RestaurantUser user = currentUserService.getCurrentUser();
        Pageable pageable = PaginationUtil.toPageable(
                page, size, Sort.by(Sort.Direction.DESC, "id"));

        return PageResponse.from(
                favoriteRepository
                        .findByUser_IdAndProduct_ActiveTrue(user.getId(), pageable)
                        .map(favorite -> productMapper.toResponse(favorite.getProduct())));
    }

    @Override
    @Transactional
    public void addFavorite(Long productId) {
        RestaurantUser user = currentUserService.getCurrentUser();

        Product product = productRepository
                .findByIdAndActiveTrue(productId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "product.notfound", String.valueOf(productId)));

        boolean alreadyFavorite = favoriteRepository
                .findByUser_IdAndProduct_Id(user.getId(), productId)
                .isPresent();

        if (!alreadyFavorite) {
            RestaurantFavorite favorite = new RestaurantFavorite();
            favorite.setUser(user);
            favorite.setProduct(product);
            favoriteRepository.save(favorite);
        }
    }

    @Override
    @Transactional
    public void removeFavorite(Long productId) {
        RestaurantUser user = currentUserService.getCurrentUser();
        favoriteRepository.deleteByUser_IdAndProduct_Id(user.getId(), productId);
    }

    @Override
    @Transactional
    public void clearFavorites() {
        RestaurantUser user = currentUserService.getCurrentUser();
        favoriteRepository.deleteAllByUser_Id(user.getId());
    }
}