package com.restaurant.management.repository;

import com.restaurant.management.entity.RestaurantFavorite;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.Optional;

@Repository
public interface RestaurantFavoriteRepository
        extends JpaRepository<RestaurantFavorite, Long> {

    @EntityGraph(attributePaths = {
            "product",
            "product.category"
    })
    Page<RestaurantFavorite> findByUser_IdAndProduct_ActiveTrue(
            Long userId,
            Pageable pageable
    );

    Optional<RestaurantFavorite> findByUser_IdAndProduct_Id(
            Long userId,
            Long productId
    );

    void deleteByUser_IdAndProduct_Id(
            Long userId,
            Long productId
    );

    void deleteAllByUser_Id(Long userId);

    void deleteByProduct_IdIn(Collection<Long> productIds);
}