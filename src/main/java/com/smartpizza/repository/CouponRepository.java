package com.smartpizza.repository;

import com.smartpizza.entity.Coupon;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CouponRepository extends JpaRepository<Coupon, Long> {
    
    Optional<Coupon> findByCode(String code);
    
    List<Coupon> findByActiveTrue();
    
    @Query("SELECT c FROM Coupon c WHERE c.active = true AND c.startDate <= CURRENT_DATE AND c.endDate >= CURRENT_DATE")
    List<Coupon> findActiveCoupons();
    
    @Query("SELECT c FROM Coupon c WHERE c.code = :code AND c.active = true AND c.startDate <= CURRENT_DATE AND c.endDate >= CURRENT_DATE")
    Optional<Coupon> findValidCoupon(String code);
}
