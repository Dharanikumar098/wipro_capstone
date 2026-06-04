package com.smartpizza.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "coupons")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Coupon {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @Column(unique = true, nullable = false)
    private String code;
    
    @Column(nullable = false)
    private String description;
    
    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    private DiscountType discountType;
    
    @Column(nullable = false)
    private BigDecimal discountValue;
    
    @Column(nullable = false)
    private BigDecimal minOrderAmount;
    
    @Column(nullable = false)
    private BigDecimal maxDiscountAmount;
    
    @Column(nullable = false)
    private LocalDate startDate;
    
    @Column(nullable = false)
    private LocalDate endDate;
    
    @Column(nullable = false)
    private Integer usageLimit;
    
    @Column(nullable = false)
    private Integer usedCount = 0;
    
    @Column(nullable = false)
    private Boolean active = true;
    
    @Column
    private String applicableCategories;
    
    public enum DiscountType {
        PERCENTAGE,
        FLAT
    }
}
