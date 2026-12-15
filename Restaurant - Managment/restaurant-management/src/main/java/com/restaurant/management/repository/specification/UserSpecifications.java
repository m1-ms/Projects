package com.restaurant.management.repository.specification;

import com.restaurant.management.entity.RestaurantUser;
import com.restaurant.management.entity.RestaurantUserDetails;
import com.restaurant.management.enums.RoleCode;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.util.ArrayList;
import java.util.List;

public final class UserSpecifications {

    private UserSpecifications() {
    }

    public static Specification<RestaurantUser> matching(String key, RoleCode role) {
        return (root, query, builder) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (key != null) {
                String pattern = SpecificationSupport.containsPattern(key);

                Join<RestaurantUser, RestaurantUserDetails> detailsJoin =
                        root.join("details", JoinType.LEFT);

                predicates.add(builder.or(
                        builder.like(
                                builder.lower(root.<String>get("username")),
                                pattern,
                                SpecificationSupport.LIKE_ESCAPE
                        ),
                        builder.like(
                                builder.lower(detailsJoin.<String>get("email")),
                                pattern,
                                SpecificationSupport.LIKE_ESCAPE
                        ),
                        builder.like(
                                builder.lower(detailsJoin.<String>get("phoneNumber")),
                                pattern,
                                SpecificationSupport.LIKE_ESCAPE
                        )
                ));
            }

            if (role != null) {
                predicates.add(builder.equal(
                        root.join("roles", JoinType.INNER).<RoleCode>get("code"),
                        role
                ));
            }

            return builder.and(predicates.toArray(new Predicate[0]));
        };
    }
}