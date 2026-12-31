
package com.restaurant.management.repository;

import com.restaurant.management.entity.RestaurantOrder;
import com.restaurant.management.enums.OrderStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@Repository
public interface RestaurantOrderRepository
        extends JpaRepository<RestaurantOrder, Long>,
        JpaSpecificationExecutor<RestaurantOrder> {

    @Override
    @EntityGraph(attributePaths = "user")
    Page<RestaurantOrder> findAll(Pageable pageable);

    @Override
    @EntityGraph(attributePaths = "user")
    Page<RestaurantOrder> findAll(
            Specification<RestaurantOrder> specification,
            Pageable pageable
    );

    @Override
    @EntityGraph(attributePaths = {
            "user",
            "products",
            "items.product"
    })
    Optional<RestaurantOrder> findById(Long id);

    @EntityGraph(attributePaths = "user")
    Page<RestaurantOrder> findByUserId(
            Long userId,
            Pageable pageable
    );

    @EntityGraph(attributePaths = {
            "user",
            "products",
            "items.product"
    })
    Optional<RestaurantOrder> findByIdAndUserId(
            Long id,
            Long userId
    );

    @EntityGraph(attributePaths = "user")
    List<RestaurantOrder> findTop5ByOrderByIdDesc();

    boolean existsByProductsId(Long productId);

    boolean existsByUserId(Long userId);

    boolean existsByItems_Product_Id(Long productId);

    long countByStatus(OrderStatus status);

    @Query("select coalesce(sum(o.totalPrice), 0) from RestaurantOrder o where o.status <> :excluded")
    BigDecimal sumTotalPriceExcluding(@Param("excluded") OrderStatus excluded);
}
