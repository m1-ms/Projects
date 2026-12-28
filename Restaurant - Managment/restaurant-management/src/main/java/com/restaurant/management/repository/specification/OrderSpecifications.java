package com.restaurant.management.repository.specification;

import com.restaurant.management.entity.RestaurantOrder;
import com.restaurant.management.enums.OrderStatus;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.util.stream.Stream;

public final class OrderSpecifications {

    private OrderSpecifications() {
    }

    public static Specification<RestaurantOrder> matching(String key, OrderStatus status) {
        return (root, query, builder) -> {
            Predicate result = builder.conjunction();

            if (status != null) {
                result = builder.and(result, builder.equal(root.get("status"), status));
            }

            if (key != null && !key.isBlank()) {
                String pattern = SpecificationSupport.containsPattern(key.trim());
                Predicate[] matches = Stream.of("code", "customerFullName", "customerEmail", "customerPhone")
                        .map(field -> builder.like(builder.lower(root.<String>get(field)),
                                pattern, SpecificationSupport.LIKE_ESCAPE))
                        .toArray(Predicate[]::new);
                result = builder.and(result, builder.or(matches));
            }

            return result;
        };
    }
}