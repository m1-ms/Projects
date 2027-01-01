
package com.restaurant.management.service;

import com.restaurant.management.dto.request.AuditSearchCriteria;
import com.restaurant.management.dto.request.OrderRequest;
import com.restaurant.management.dto.response.OrderResponse;
import com.restaurant.management.dto.response.OrderStatsResponse;
import com.restaurant.management.dto.response.PageResponse;
import com.restaurant.management.enums.OrderStatus;

public interface OrderService {

    OrderResponse create(OrderRequest request);

    PageResponse<OrderResponse> getMyOrders(int page, int size);

    OrderResponse getMyOrder(Long id);

    PageResponse<OrderResponse> getAllOrders(int page, int size);

    OrderStatsResponse getStats();

    String getAdminNote(Long id);

    String updateAdminNote(Long id, String note);

    void delete(Long id);

    OrderResponse getOrderById(Long id);

    OrderResponse updateStatus(Long id, OrderStatus status);

    PageResponse<OrderResponse> searchOrders(
            AuditSearchCriteria criteria,
            String key,
            OrderStatus status,
            int page,
            int size
    );
}
