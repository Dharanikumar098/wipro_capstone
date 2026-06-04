package com.smartpizza.service;

import com.smartpizza.dto.CartDto;
import com.smartpizza.dto.CartItemDto;
import com.smartpizza.entity.Cart;
import com.smartpizza.entity.CartItem;
import com.smartpizza.entity.Pizza;
import com.smartpizza.entity.User;
import com.smartpizza.repository.CartRepository;
import com.smartpizza.repository.CartItemRepository;
import com.smartpizza.repository.PizzaRepository;
import com.smartpizza.repository.CouponRepository;
import com.smartpizza.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class CartService {

    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final UserRepository userRepository;
    private final PizzaRepository pizzaRepository;
    private final CouponRepository couponRepository;

    public CartService(CartRepository cartRepository, CartItemRepository cartItemRepository,
                       UserRepository userRepository, PizzaRepository pizzaRepository,
                       CouponRepository couponRepository) {
        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.userRepository = userRepository;
        this.pizzaRepository = pizzaRepository;
        this.couponRepository = couponRepository;
    }

    public CartDto getCartByUserId(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        Cart cart = cartRepository.findByUser(user)
                .orElseGet(() -> createNewCart(user));
        return convertToDto(cart);
    }

    @Transactional
    public CartDto addToCart(Long userId, Long pizzaId, Integer quantity, String customizations) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Pizza pizza = pizzaRepository.findById(pizzaId)
                .orElseThrow(() -> new RuntimeException("Pizza not found"));

        Cart cart = cartRepository.findByUser(user)
                .orElseGet(() -> createNewCart(user));

        // Ensure list is never null
        if (cart.getCartItems() == null) {
            cart.setCartItems(new ArrayList<>());
        }

        CartItem existingItem = cart.getCartItems().stream()
                .filter(item -> item.getPizza().getId().equals(pizzaId))
                .filter(item -> {
                    if (customizations == null) return item.getCustomizations() == null;
                    return customizations.equals(item.getCustomizations());
                })
                .findFirst()
                .orElse(null);

        if (existingItem != null) {
            existingItem.setQuantity(existingItem.getQuantity() + quantity);
            existingItem.setTotalPrice(existingItem.getUnitPrice()
                    .multiply(BigDecimal.valueOf(existingItem.getQuantity())));
            cartItemRepository.save(existingItem);
        } else {
            CartItem cartItem = new CartItem();
            cartItem.setCart(cart);
            cartItem.setPizza(pizza);
            cartItem.setQuantity(quantity);
            cartItem.setUnitPrice(pizza.getPrice());
            cartItem.setTotalPrice(pizza.getPrice().multiply(BigDecimal.valueOf(quantity)));
            cartItem.setCustomizations(customizations);
            cartItemRepository.save(cartItem);
            cart.getCartItems().add(cartItem);
        }

        updateCartTotal(cart);
        return convertToDto(cart);
    }

    @Transactional
    public CartDto updateCartItem(Long userId, Long cartItemId, Integer quantity) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Cart cart = cartRepository.findByUser(user)
                .orElseThrow(() -> new RuntimeException("Cart not found"));

        CartItem cartItem = cartItemRepository.findById(cartItemId)
                .orElseThrow(() -> new RuntimeException("Cart item not found"));

        if (!cartItem.getCart().getId().equals(cart.getId())) {
            throw new RuntimeException("Cart item does not belong to user's cart");
        }

        if (quantity <= 0) {
            cartItemRepository.delete(cartItem);
            if (cart.getCartItems() != null) {
                cart.getCartItems().remove(cartItem);
            }
        } else {
            cartItem.setQuantity(quantity);
            cartItem.setTotalPrice(cartItem.getUnitPrice().multiply(BigDecimal.valueOf(quantity)));
            cartItemRepository.save(cartItem);
        }

        updateCartTotal(cart);
        return convertToDto(cart);
    }

    @Transactional
    public CartDto removeFromCart(Long userId, Long cartItemId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Cart cart = cartRepository.findByUser(user)
                .orElseThrow(() -> new RuntimeException("Cart not found"));

        CartItem cartItem = cartItemRepository.findById(cartItemId)
                .orElseThrow(() -> new RuntimeException("Cart item not found"));

        if (!cartItem.getCart().getId().equals(cart.getId())) {
            throw new RuntimeException("Cart item does not belong to user's cart");
        }

        cartItemRepository.delete(cartItem);
        if (cart.getCartItems() != null) {
            cart.getCartItems().remove(cartItem);
        }
        updateCartTotal(cart);
        return convertToDto(cart);
    }

    @Transactional
    public void clearCart(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Cart cart = cartRepository.findByUser(user)
                .orElseThrow(() -> new RuntimeException("Cart not found"));

        if (cart.getCartItems() != null) {
            cartItemRepository.deleteAll(cart.getCartItems());
            cart.getCartItems().clear();
        }
        cart.setTotalAmount(BigDecimal.ZERO);
        cart.setDiscountAmount(BigDecimal.ZERO);
        cart.setFinalAmount(BigDecimal.ZERO);
        cart.setCouponCode(null);
        cartRepository.save(cart);
    }
    @Transactional
    public CartDto addComboToCart(Long userId, List<Long> pizzaIds, int discountPercent) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Cart cart = cartRepository.findByUser(user)
                .orElseGet(() -> createNewCart(user));

        if (cart.getCartItems() == null) {
            cart.setCartItems(new ArrayList<>());
        }

        // Add each pizza at discounted price
        for (Long pizzaId : pizzaIds) {
            Pizza pizza = pizzaRepository.findById(pizzaId)
                    .orElseThrow(() -> new RuntimeException("Pizza not found: " + pizzaId));

            BigDecimal originalPrice = pizza.getPrice();
            BigDecimal discount = originalPrice.multiply(BigDecimal.valueOf(discountPercent)).divide(BigDecimal.valueOf(100), 2, java.math.RoundingMode.HALF_UP);
            BigDecimal discountedPrice = originalPrice.subtract(discount);

            String comboCustomization = "Combo Deal -" + discountPercent + "%";

            // Check if this exact combo item is already in cart. Do not merge
            // discounted combo items with normal cart items for the same pizza.
            CartItem existing = cart.getCartItems().stream()
                    .filter(item -> item.getPizza().getId().equals(pizzaId))
                    .filter(item -> comboCustomization.equals(item.getCustomizations()))
                    .findFirst().orElse(null);

            if (existing != null) {
                existing.setQuantity(existing.getQuantity() + 1);
                existing.setTotalPrice(existing.getUnitPrice().multiply(BigDecimal.valueOf(existing.getQuantity())));
                cartItemRepository.save(existing);
            } else {
                CartItem cartItem = new CartItem();
                cartItem.setCart(cart);
                cartItem.setPizza(pizza);
                cartItem.setQuantity(1);
                cartItem.setUnitPrice(discountedPrice);
                cartItem.setTotalPrice(discountedPrice);
                cartItem.setCustomizations(comboCustomization);
                cartItemRepository.save(cartItem);
                cart.getCartItems().add(cartItem);
            }
        }

        updateCartTotal(cart);
        return convertToDto(cart);
    }

    @Transactional
    public CartDto applyCoupon(Long userId, String couponCode) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Cart cart = cartRepository.findByUser(user)
                .orElseThrow(() -> new RuntimeException("Cart not found"));

        // Validate coupon via CouponService logic inline
        BigDecimal orderAmount = cart.getTotalAmount();
        // Find coupon
        com.smartpizza.entity.Coupon coupon = couponRepository.findValidCoupon(couponCode)
                .orElseThrow(() -> new RuntimeException("Invalid or expired coupon"));

        if (orderAmount.compareTo(coupon.getMinOrderAmount()) < 0) {
            throw new RuntimeException("Order amount ₹" + orderAmount + " is less than minimum ₹" + coupon.getMinOrderAmount());
        }
        if (coupon.getUsedCount() >= coupon.getUsageLimit()) {
            throw new RuntimeException("Coupon usage limit exceeded");
        }

        BigDecimal discount = calculateCouponDiscount(coupon, orderAmount);

        cart.setCouponCode(couponCode.toUpperCase());
        cart.setDiscountAmount(discount);
        cart.setFinalAmount(orderAmount.subtract(discount));
        cartRepository.save(cart);

        return convertToDto(cart);
    }

    @Transactional
    public CartDto removeCoupon(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        Cart cart = cartRepository.findByUser(user)
                .orElseThrow(() -> new RuntimeException("Cart not found"));

        cart.setCouponCode(null);
        cart.setDiscountAmount(BigDecimal.ZERO);
        cart.setFinalAmount(cart.getTotalAmount());
        cartRepository.save(cart);

        return convertToDto(cart);
    }


    private Cart createNewCart(User user) {
        Cart cart = new Cart();
        cart.setUser(user);
        cart.setCartItems(new ArrayList<>());
        cart.setTotalAmount(BigDecimal.ZERO);
        cart.setDiscountAmount(BigDecimal.ZERO);
        cart.setFinalAmount(BigDecimal.ZERO);
        return cartRepository.save(cart);
    }

    private void updateCartTotal(Cart cart) {
        List<CartItem> items = cart.getCartItems();
        BigDecimal total = (items == null || items.isEmpty())
                ? BigDecimal.ZERO
                : items.stream()
                        .map(CartItem::getTotalPrice)
                        .reduce(BigDecimal.ZERO, BigDecimal::add);

        cart.setTotalAmount(total);
        BigDecimal discount = recalculateActiveCoupon(cart, total);
        cart.setDiscountAmount(discount);
        cart.setFinalAmount(total.subtract(discount));
        cartRepository.save(cart);
    }

    private BigDecimal recalculateActiveCoupon(Cart cart, BigDecimal total) {
        if (cart.getCouponCode() == null || cart.getCouponCode().isBlank()) {
            return BigDecimal.ZERO;
        }

        return couponRepository.findValidCoupon(cart.getCouponCode())
                .filter(coupon -> total.compareTo(coupon.getMinOrderAmount()) >= 0)
                .filter(coupon -> coupon.getUsedCount() < coupon.getUsageLimit())
                .map(coupon -> calculateCouponDiscount(coupon, total))
                .orElseGet(() -> {
                    cart.setCouponCode(null);
                    return BigDecimal.ZERO;
                });
    }

    private BigDecimal calculateCouponDiscount(com.smartpizza.entity.Coupon coupon, BigDecimal orderAmount) {
        BigDecimal discount;
        if (coupon.getDiscountType() == com.smartpizza.entity.Coupon.DiscountType.PERCENTAGE) {
            discount = orderAmount
                    .multiply(coupon.getDiscountValue())
                    .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        } else {
            discount = coupon.getDiscountValue();
        }
        if (discount.compareTo(coupon.getMaxDiscountAmount()) > 0) {
            discount = coupon.getMaxDiscountAmount();
        }
        return discount.setScale(2, RoundingMode.HALF_UP);
    }

    private CartDto convertToDto(Cart cart) {
        List<CartItem> items = cart.getCartItems() != null ? cart.getCartItems() : new ArrayList<>();
        List<CartItemDto> cartItemDtos = items.stream()
                .map(this::convertCartItemToDto)
                .collect(Collectors.toList());

        return new CartDto(
                cart.getId(),
                cartItemDtos,
                cart.getTotalAmount() != null ? cart.getTotalAmount() : BigDecimal.ZERO,
                cart.getCouponCode(),
                cart.getDiscountAmount() != null ? cart.getDiscountAmount() : BigDecimal.ZERO,
                cart.getFinalAmount() != null ? cart.getFinalAmount() : BigDecimal.ZERO
        );
    }

    private CartItemDto convertCartItemToDto(CartItem cartItem) {
        return new CartItemDto(
                cartItem.getId(),
                cartItem.getPizza().getId(),
                cartItem.getPizza().getName(),
                cartItem.getPizza().getImageUrl(),
                cartItem.getQuantity(),
                cartItem.getUnitPrice(),
                cartItem.getTotalPrice(),
                cartItem.getCustomizations()
        );
    }
}



