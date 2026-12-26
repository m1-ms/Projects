package com.restaurant.management.controller;

import com.restaurant.management.dto.response.ApiResponse;
import com.restaurant.management.dto.response.PageResponse;
import com.restaurant.management.dto.response.ProductResponse;
import com.restaurant.management.service.FavoriteService;
import com.restaurant.management.util.MessageService;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Validated
@RestController
@RequestMapping("/api/favorites")
@RequiredArgsConstructor
public class FavoritesController {

    private final FavoriteService favoriteService;
    private final MessageService messages;

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<ProductResponse>>> getFavorites(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success(
                messages.get("success.retrieved"),
                favoriteService.getFavorites(page, size)));
    }

    @PostMapping("/{productId}")
    public ResponseEntity<ApiResponse<Void>> addFavorite(
            @PathVariable @Positive(message = "{product.id.invalid}") Long productId) {
        favoriteService.addFavorite(productId);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(messages.get("success.created"), null));
    }

    @DeleteMapping("/{productId}")
    public ResponseEntity<ApiResponse<Void>> removeFavorite(
            @PathVariable @Positive(message = "{product.id.invalid}") Long productId) {
        favoriteService.removeFavorite(productId);
        return ResponseEntity.ok(ApiResponse.success(messages.get("success.deleted"), null));
    }

    @DeleteMapping
    public ResponseEntity<ApiResponse<Void>> clearFavorites() {
        favoriteService.clearFavorites();
        return ResponseEntity.ok(ApiResponse.success(messages.get("success.deleted"), null));
    }
}