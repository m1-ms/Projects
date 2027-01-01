
package com.restaurant.management.controller;

import com.restaurant.management.dto.request.AuditSearchCriteria;
import com.restaurant.management.dto.request.OrderStatusUpdateRequest;
import com.restaurant.management.dto.response.ApiResponse;
import com.restaurant.management.dto.response.OrderResponse;
import com.restaurant.management.dto.response.OrderStatsResponse;
import com.restaurant.management.dto.response.PageResponse;
import com.restaurant.management.enums.OrderStatus;
import com.restaurant.management.service.OrderService;
import com.restaurant.management.util.MessageService;
import com.restaurant.management.dto.request.AdminNoteRequest;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PutMapping;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

@Validated
@RestController
@RequestMapping("/api/admin/orders")
@RequiredArgsConstructor
public class AdminOrderController {

    private final OrderService orderService;
    private final MessageService messages;

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<OrderResponse>>> getAll(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success(
                messages.get("success.retrieved"),
                orderService.getAllOrders(page, size)
        ));
    }

    @GetMapping("/{id}/note")
    public ResponseEntity<ApiResponse<String>> getNote(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(
                messages.get("success.retrieved"), orderService.getAdminNote(id)));
    }

    @PutMapping("/{id}/note")
    public ResponseEntity<ApiResponse<String>> updateNote(
            @PathVariable Long id, @Valid @RequestBody AdminNoteRequest request) {
        return ResponseEntity.ok(ApiResponse.success(
                messages.get("success.updated"), orderService.updateAdminNote(id, request.getNote())));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Long id) {
        orderService.delete(id);
        return ResponseEntity.ok(ApiResponse.success(messages.get("success.deleted"), null));
    }

    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<OrderStatsResponse>> getStats() {
        return ResponseEntity.ok(ApiResponse.success(
                messages.get("success.retrieved"),
                orderService.getStats()));
    }

    @GetMapping("/search")
    public ResponseEntity<ApiResponse<PageResponse<OrderResponse>>> search(
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate createdFrom,

            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate createdTo,

            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate updatedFrom,

            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate updatedTo,

            @RequestParam(required = false)
            @Size(max = 50, message = "{search.user.size}")
            String createdBy,

            @RequestParam(required = false)
            @Size(max = 50, message = "{search.user.size}")
            String updatedBy,

            @RequestParam(required = false)
            @Size(max = 100, message = "{order.key.size}")
            String key,

            @RequestParam(required = false) OrderStatus status,

            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int size) {

        AuditSearchCriteria criteria = new AuditSearchCriteria(
                createdFrom,
                createdTo,
                updatedFrom,
                updatedTo,
                createdBy,
                updatedBy
        );

        return ResponseEntity.ok(ApiResponse.success(
                messages.get("success.retrieved"),
                orderService.searchOrders(criteria, key, status, page, size)
        ));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<OrderResponse>> getById(
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(
                messages.get("success.retrieved"),
                orderService.getOrderById(id)
        ));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<OrderResponse>> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody OrderStatusUpdateRequest request) {

        return ResponseEntity.ok(ApiResponse.success(
                messages.get("success.updated"),
                orderService.updateStatus(id, request.getStatus())
        ));
    }
}
