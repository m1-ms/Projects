package com.restaurant.management.repository;

import com.restaurant.management.entity.Product;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProductRepository extends JpaRepository<Product, Long>,
        JpaSpecificationExecutor<Product> {

    @Override
    @EntityGraph(attributePaths = "category")
    Page<Product> findAll(Pageable pageable);

    @Override
    @EntityGraph(attributePaths = "category")
    Page<Product> findAll(
            Specification<Product> specification,
            Pageable pageable
    );

    @Override
    @EntityGraph(attributePaths = "category")
    Optional<Product> findById(Long id);

    @EntityGraph(attributePaths = "category")
    Page<Product> findByCategoryId(
            Long categoryId,
            Pageable pageable
    );

    @EntityGraph(attributePaths = "category")
    Page<Product> findByActiveTrue(Pageable pageable);

    @EntityGraph(attributePaths = "category")
    Page<Product> findByActiveTrueAndCategoryId(
            Long categoryId,
            Pageable pageable
    );

    @EntityGraph(attributePaths = "category")
    Optional<Product> findByIdAndActiveTrue(Long id);

    @EntityGraph(attributePaths = "category")
    @Query("""
            select p from Product p
            where p.active = true
              and (:categoryId is null or p.category.id = :categoryId)
              and (:key is null
                   or lower(p.name) like lower(concat('%', :key, '%'))
                   or lower(p.description) like lower(concat('%', :key, '%')))
            """)
    Page<Product> searchActive(
            @Param("categoryId") Long categoryId,
            @Param("key") String key,
            Pageable pageable
    );

    @EntityGraph(attributePaths = "category")
    @Query("""
            select p from Product p
            where (:categoryId is null or p.category.id = :categoryId)
              and (:key is null
                   or lower(p.name) like lower(concat('%', :key, '%'))
                   or lower(p.description) like lower(concat('%', :key, '%')))
              and (:active is null or p.active = :active)
            """)
    Page<Product> search(
            @Param("categoryId") Long categoryId,
            @Param("key") String key,
            @Param("active") Boolean active,
            Pageable pageable
    );

    @EntityGraph(attributePaths = "category")
    List<Product> findTop5ByOrderByIdDesc();

    @EntityGraph(attributePaths = "category")
    Page<Product> findByFeaturedTrueAndActiveTrue(Pageable pageable);

    boolean existsByCategoryId(Long categoryId);
}