package com.smartpizza.controller;

import com.smartpizza.dto.CartDto;
import com.smartpizza.security.UserPrincipal;
import com.smartpizza.service.CartService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/cart")
@CrossOrigin(origins = "http://localhost:5173")
public class CartController {

    private final CartService cartService;

    public CartController(CartService cartService) {
        this.cartService = cartService;
    }

    @GetMapping
    public ResponseEntity<CartDto> getCart(@AuthenticationPrincipal UserPrincipal userPrincipal) {
        return ResponseEntity.ok(cartService.getCartByUserId(userPrincipal.getId()));
    }

    @PostMapping("/add")
    public ResponseEntity<CartDto> addToCart(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @RequestParam Long pizzaId,
            @RequestParam Integer quantity,
            @RequestParam(required = false) String customizations) {
        return ResponseEntity.ok(cartService.addToCart(userPrincipal.getId(), pizzaId, quantity, customizations));
    }

    @PutMapping("/items/{cartItemId}")
    public ResponseEntity<CartDto> updateCartItem(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long cartItemId,
            @RequestParam Integer quantity) {
        return ResponseEntity.ok(cartService.updateCartItem(userPrincipal.getId(), cartItemId, quantity));
    }

    @DeleteMapping("/items/{cartItemId}")
    public ResponseEntity<CartDto> removeFromCart(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long cartItemId) {
        return ResponseEntity.ok(cartService.removeFromCart(userPrincipal.getId(), cartItemId));
    }

    @DeleteMapping("/clear")
    public ResponseEntity<Void> clearCart(@AuthenticationPrincipal UserPrincipal userPrincipal) {
        cartService.clearCart(userPrincipal.getId());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/add-combo")
    public ResponseEntity<CartDto> addComboToCart(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @RequestParam List<Long> pizzaIds,
            @RequestParam(defaultValue = "10") int discountPercent) {
        return ResponseEntity.ok(cartService.addComboToCart(userPrincipal.getId(), pizzaIds, discountPercent));
    }

    @PostMapping("/apply-coupon")
    public ResponseEntity<CartDto> applyCoupon(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @RequestParam String couponCode) {
        return ResponseEntity.ok(cartService.applyCoupon(userPrincipal.getId(), couponCode));
    }

    @PostMapping("/remove-coupon")
    public ResponseEntity<CartDto> removeCoupon(
            @AuthenticationPrincipal UserPrincipal userPrincipal) {
        return ResponseEntity.ok(cartService.removeCoupon(userPrincipal.getId()));
    }}

