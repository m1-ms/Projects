
package com.restaurant.management.service.impl;

import com.restaurant.management.config.CacheNames;
import com.restaurant.management.dto.request.AuditSearchCriteria;
import com.restaurant.management.dto.request.OrderItemRequest;
import com.restaurant.management.dto.request.OrderRequest;
import com.restaurant.management.dto.response.OrderResponse;
import com.restaurant.management.dto.response.OrderStatsResponse;
import com.restaurant.management.dto.response.PageResponse;
import com.restaurant.management.entity.Product;
import com.restaurant.management.entity.RestaurantOrder;
import com.restaurant.management.entity.RestaurantOrderItem;
import com.restaurant.management.entity.RestaurantUser;
import com.restaurant.management.enums.OrderStatus;
import com.restaurant.management.repository.specification.OrderSpecifications;
import com.restaurant.management.exception.EmptyResultException;
import com.restaurant.management.exception.InvalidRequestException;
import com.restaurant.management.exception.ResourceNotFoundException;
import com.restaurant.management.mapper.OrderMapper;
import com.restaurant.management.repository.ProductRepository;
import com.restaurant.management.repository.RestaurantOrderRepository;
import com.restaurant.management.security.CurrentUserService;
import com.restaurant.management.service.OrderService;
import com.restaurant.management.util.PaginationUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class OrderServiceImpl implements OrderService {

    private static final BigDecimal DELIVERY_FEE = new BigDecimal("3.99");

    private final RestaurantOrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final CurrentUserService currentUserService;
    private final OrderMapper orderMapper;

    @Override
    @Transactional
    @CacheEvict(cacheNames = CacheNames.DASHBOARD, allEntries = true)
    public OrderResponse create(OrderRequest request) {

        RestaurantUser user = currentUserService.getCurrentUser();

        Set<OrderLineKey> uniqueLines = new HashSet<>();

        for (OrderItemRequest item : request.getItems()) {
            OrderLineKey key = new OrderLineKey(
                    item.getProductId(),
                    normalizeSize(item.getSelectedSize())
            );

            if (!uniqueLines.add(key)) {
                throw new InvalidRequestException(
                        "order.products.duplicate",
                        String.valueOf(item.getProductId())
                );
            }
        }

        Set<Long> productIds = request.getItems().stream()
                .map(OrderItemRequest::getProductId)
                .collect(Collectors.toCollection(LinkedHashSet::new));

        Map<Long, Product> products = new HashMap<>();

        productRepository.findAllById(productIds)
                .forEach(product -> products.put(product.getId(), product));

        for (Long productId : productIds) {
            Product product = products.get(productId);

            if (product == null || !product.isActive()) {
                throw new ResourceNotFoundException(
                        "product.notfound",
                        String.valueOf(productId)
                );
            }
        }

        RestaurantOrder order = new RestaurantOrder();

        order.setCode(generateCode());
        order.setStatus(OrderStatus.PENDING);
        order.setUser(user);
        order.getProducts().addAll(products.values());

        order.setCustomerFullName(request.getCustomerFullName().trim());
        order.setCustomerEmail(request.getCustomerEmail().trim());
        order.setCustomerPhone(request.getCustomerPhone().trim());

        order.setDeliveryCity(request.getDeliveryCity().trim());
        order.setDeliveryAddress(request.getDeliveryAddress().trim());
        order.setDeliveryNotes(normalizeNotes(request.getDeliveryNotes()));

        order.setPaymentMethod(request.getPaymentMethod());

        BigDecimal subtotal = BigDecimal.ZERO;
        int totalNumber = 0;

        for (OrderItemRequest requestedItem : request.getItems()) {

            Product product = products.get(requestedItem.getProductId());

            BigDecimal unitPrice = product.getPrice()
                    .setScale(2, RoundingMode.HALF_UP);

            BigDecimal lineTotal = unitPrice
                    .multiply(BigDecimal.valueOf(requestedItem.getQuantity()))
                    .setScale(2, RoundingMode.HALF_UP);

            RestaurantOrderItem orderItem = new RestaurantOrderItem();

            orderItem.setProduct(product);
            orderItem.setProductName(product.getName());
            orderItem.setProductDescription(product.getDescription());
            orderItem.setImagePath(product.getImagePath());
            orderItem.setUnitPrice(unitPrice);
            orderItem.setQuantity(requestedItem.getQuantity());
            orderItem.setSelectedSize(normalizeSize(requestedItem.getSelectedSize()));
            orderItem.setLineTotal(lineTotal);

            order.addItem(orderItem);

            subtotal = subtotal.add(lineTotal);
            totalNumber += requestedItem.getQuantity();
        }

        subtotal = subtotal.setScale(2, RoundingMode.HALF_UP);

        BigDecimal discountAmount = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

        BigDecimal totalPrice = subtotal
                .add(DELIVERY_FEE)
                .subtract(discountAmount)
                .setScale(2, RoundingMode.HALF_UP);

        order.setSubtotal(subtotal);
        order.setDeliveryFee(DELIVERY_FEE);
        order.setDiscountAmount(discountAmount);
        order.setTotalPrice(totalPrice);
        order.setTotalNumber(totalNumber);

        RestaurantOrder savedOrder = orderRepository.save(order);

        return orderMapper.toResponse(savedOrder);
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<OrderResponse> getMyOrders(int page, int size) {
        Pageable pageable = PaginationUtil.toPageable(
                page,
                size,
                Sort.by(Sort.Direction.DESC, "id")
        );

        RestaurantUser user = currentUserService.getCurrentUser();

        Page<OrderResponse> result = orderRepository
                .findByUserId(user.getId(), pageable)
                .map(orderMapper::toResponse);

        return PageResponse.from(result);
    }

    @Override
    @Transactional(readOnly = true)
    public OrderResponse getMyOrder(Long id) {
        RestaurantUser user = currentUserService.getCurrentUser();

        RestaurantOrder order = orderRepository
                .findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "order.notfound",
                        String.valueOf(id)
                ));

        return orderMapper.toResponse(order);
    }

    @Override
    @Transactional(readOnly = true)
    public String getAdminNote(Long id) {
        return findOrder(id).getAdminNote();
    }

    @Override
    @Transactional
    public String updateAdminNote(Long id, String note) {
        RestaurantOrder order = findOrder(id);
        order.setAdminNote(note == null || note.isBlank() ? null : note.trim());
        return order.getAdminNote();
    }

    @Override
    @Transactional
    @CacheEvict(cacheNames = CacheNames.DASHBOARD, allEntries = true)
    public void delete(Long id) {
        orderRepository.delete(findOrder(id));
    }

    private RestaurantOrder findOrder(Long id) {
        return orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("order.notfound", String.valueOf(id)));
    }

    @Override
    @Transactional(readOnly = true)
    public OrderStatsResponse getStats() {
        return new OrderStatsResponse(
                orderRepository.count(),
                orderRepository.countByStatus(OrderStatus.PENDING),
                orderRepository.countByStatus(OrderStatus.PROCESSING),
                orderRepository.countByStatus(OrderStatus.COMPLETED),
                orderRepository.sumTotalPriceExcluding(OrderStatus.CANCELLED));
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<OrderResponse> getAllOrders(int page, int size) {
        Pageable pageable = PaginationUtil.toPageable(
                page,
                size,
                Sort.by(Sort.Direction.DESC, "id")
        );

        Page<OrderResponse> result = orderRepository
                .findAll(pageable)
                .map(orderMapper::toResponse);

        return PageResponse.from(result);
    }

    @Override
    @Transactional(readOnly = true)
    public OrderResponse getOrderById(Long id) {
        RestaurantOrder order = orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "order.notfound",
                        String.valueOf(id)
                ));

        return orderMapper.toResponse(order);
    }

    @Override
    @Transactional
    @CacheEvict(cacheNames = CacheNames.DASHBOARD, allEntries = true)
    public OrderResponse updateStatus(Long id, OrderStatus status) {

        RestaurantOrder order = orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "order.notfound",
                        String.valueOf(id)
                ));

        OrderStatus currentStatus = order.getStatus() == null
                ? OrderStatus.PENDING
                : order.getStatus();

        if (currentStatus == status) {
            return orderMapper.toResponse(order);
        }

        boolean validTransition = switch (currentStatus) {
            case PENDING ->
                    status == OrderStatus.PROCESSING ||
                            status == OrderStatus.CANCELLED;

            case PROCESSING ->
                    status == OrderStatus.COMPLETED ||
                            status == OrderStatus.CANCELLED;

            case COMPLETED, CANCELLED -> false;
        };

        if (!validTransition) {
            throw new InvalidRequestException(
                    "order.status.invalid.transition",
                    currentStatus,
                    status
            );
        }

        order.setStatus(status);

        return orderMapper.toResponse(orderRepository.save(order));
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<OrderResponse> searchOrders(
            AuditSearchCriteria criteria,
            String key,
            OrderStatus status,
            int page,
            int size
    ) {
        Pageable pageable = PaginationUtil.toPageable(
                page,
                size,
                Sort.by(Sort.Direction.DESC, "id")
        );

        criteria.validate();

        Specification<RestaurantOrder> specification =
                com.restaurant.management.repository.specification.AuditSpecifications
                        .<RestaurantOrder>matching(criteria)
                        .and(OrderSpecifications.matching(key, status));

        Page<OrderResponse> result = orderRepository
                .findAll(specification, pageable)
                .map(orderMapper::toResponse);

        if (result.getTotalElements() == 0) {
            throw new EmptyResultException("order.search.empty");
        }

        return PageResponse.from(result);
    }

    private String generateCode() {
        return "ORD-" + UUID.randomUUID()
                .toString()
                .replace("-", "")
                .substring(0, 10)
                .toUpperCase();
    }

    private String normalizeSize(String size) {
        if (size == null || size.isBlank()) {
            return null;
        }

        return size.trim();
    }

    private String normalizeNotes(String notes) {
        if (notes == null || notes.isBlank()) {
            return null;
        }

        return notes.trim();
    }

    private record OrderLineKey(Long productId, String selectedSize) {
    }
}
