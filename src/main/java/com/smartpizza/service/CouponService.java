package com.smartpizza.service;

import com.smartpizza.entity.Coupon;
import com.smartpizza.repository.CouponRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Service
public class CouponService {
    
    private final CouponRepository couponRepository;
    
    public CouponService(CouponRepository couponRepository) {
        this.couponRepository = couponRepository;
    }
    
    public List<Coupon> getAllCoupons() {
        return couponRepository.findAll();
    }
    
    public List<Coupon> getActiveCoupons() {
        return couponRepository.findActiveCoupons();
    }
    
    public Coupon getCouponById(Long id) {
        return couponRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Coupon not found"));
    }
    
    public Coupon getCouponByCode(String code) {
        return couponRepository.findByCode(code)
                .orElseThrow(() -> new RuntimeException("Coupon not found"));
    }
    
    public Coupon createCoupon(Coupon coupon) {
        return couponRepository.save(coupon);
    }
    
    public Coupon updateCoupon(Long id, Coupon coupon) {
        Coupon existingCoupon = couponRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Coupon not found"));
        
        existingCoupon.setCode(coupon.getCode());
        existingCoupon.setDescription(coupon.getDescription());
        existingCoupon.setDiscountType(coupon.getDiscountType());
        existingCoupon.setDiscountValue(coupon.getDiscountValue());
        existingCoupon.setMinOrderAmount(coupon.getMinOrderAmount());
        existingCoupon.setMaxDiscountAmount(coupon.getMaxDiscountAmount());
        existingCoupon.setStartDate(coupon.getStartDate());
        existingCoupon.setEndDate(coupon.getEndDate());
        existingCoupon.setUsageLimit(coupon.getUsageLimit());
        existingCoupon.setActive(coupon.getActive());
        existingCoupon.setApplicableCategories(coupon.getApplicableCategories());
        
        return couponRepository.save(existingCoupon);
    }
    
    public void deleteCoupon(Long id) {
        Coupon coupon = couponRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Coupon not found"));
        couponRepository.delete(coupon);
    }
    
    public BigDecimal validateCoupon(String code, BigDecimal orderAmount) {
        Coupon coupon = couponRepository.findValidCoupon(code)
                .orElseThrow(() -> new RuntimeException("Invalid or expired coupon"));
        
        if (orderAmount.compareTo(coupon.getMinOrderAmount()) < 0) {
            throw new RuntimeException("Order amount is less than minimum required");
        }
        
        if (coupon.getUsedCount() >= coupon.getUsageLimit()) {
            throw new RuntimeException("Coupon usage limit exceeded");
        }
        
        BigDecimal discount;
        if (coupon.getDiscountType() == Coupon.DiscountType.PERCENTAGE) {
            discount = orderAmount.multiply(coupon.getDiscountValue().divide(BigDecimal.valueOf(100)));
        } else {
            discount = coupon.getDiscountValue();
        }
        
        if (discount.compareTo(coupon.getMaxDiscountAmount()) > 0) {
            discount = coupon.getMaxDiscountAmount();
        }
        
        return discount;
    }
    
    public void incrementCouponUsage(String code) {
        Coupon coupon = couponRepository.findByCode(code)
                .orElseThrow(() -> new RuntimeException("Coupon not found"));
        
        coupon.setUsedCount(coupon.getUsedCount() + 1);
        couponRepository.save(coupon);
    }
}
