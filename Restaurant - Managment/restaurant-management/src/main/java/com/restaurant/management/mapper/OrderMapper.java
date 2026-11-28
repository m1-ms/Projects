
package com.restaurant.management.mapper;

import com.restaurant.management.dto.response.OrderItemResponse;
import com.restaurant.management.dto.response.OrderResponse;
import com.restaurant.management.entity.Product;
import com.restaurant.management.entity.RestaurantOrder;
import com.restaurant.management.entity.RestaurantOrderItem;
import com.restaurant.management.enums.OrderStatus;
import org.springframework.stereotype.Component;

import java.util.Comparator;
import java.util.List;

@Component
public class OrderMapper {

    public OrderResponse toResponse(RestaurantOrder order) {

        List<OrderItemResponse> items = mapOrderItems(order);

        return OrderResponse.builder()
                .id(order.getId())
                .code(order.getCode())
                .status(order.getStatus() == null ? OrderStatus.PENDING : order.getStatus())

                .customerFullName(order.getCustomerFullName())
                .customerEmail(order.getCustomerEmail())
                .customerPhone(order.getCustomerPhone())

                .deliveryCity(order.getDeliveryCity())
                .deliveryAddress(order.getDeliveryAddress())
                .deliveryNotes(order.getDeliveryNotes())

                .paymentMethod(order.getPaymentMethod())

                .subtotal(order.getSubtotal())
                .deliveryFee(order.getDeliveryFee())
                .discountAmount(order.getDiscountAmount())
                .totalPrice(order.getTotalPrice())
                .totalNumber(order.getTotalNumber())

                .userId(order.getUser().getId())
                .username(order.getUser().getUsername())

                .items(items)

                .createdDate(order.getCreatedDate())
                .updatedDate(order.getUpdatedDate())
                .createdBy(order.getCreatedBy())
                .updatedBy(order.getUpdatedBy())
                .build();
    }

    private List<OrderItemResponse> mapOrderItems(RestaurantOrder order) {

        if (order.getItems() != null && !order.getItems().isEmpty()) {

            return order.getItems().stream()
                    .sorted(Comparator.comparing(RestaurantOrderItem::getId))
                    .map(item -> OrderItemResponse.builder()
                            .id(item.getId())
                            .productId(item.getProduct().getId())
                            .name(item.getProductName())
                            .description(item.getProductDescription())
                            .imagePath(item.getImagePath())
                            .unitPrice(item.getUnitPrice())
                            .quantity(item.getQuantity())
                            .selectedSize(item.getSelectedSize())
                            .lineTotal(item.getLineTotal())
                            .build())
                    .toList();
        }

        return order.getProducts().stream()
                .sorted(Comparator.comparing(Product::getId))
                .map(product -> OrderItemResponse.builder()
                        .id(null)
                        .productId(product.getId())
                        .name(product.getName())
                        .description(product.getDescription())
                        .imagePath(product.getImagePath())
                        .unitPrice(product.getPrice())
                        .quantity(1)
                        .selectedSize(null)
                        .lineTotal(product.getPrice())
                        .build())
                .toList();
    }
}
