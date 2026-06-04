package com.smartpizza.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Entity
@Table(name = "pizzas")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Pizza {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @Column(nullable = false)
    private String name;
    
    @Column(columnDefinition = "TEXT")
    private String description;
    
    @Column(nullable = false)
    private BigDecimal price;
    
    @Column(nullable = false)
    private String imageUrl;
    
    @Column(nullable = false)
    private String category;
    
    @Column(nullable = false)
    private Boolean available = true;
    
    @Column(nullable = false)
    private Integer preparationTime;
    
    @Column(nullable = false)
    private Boolean isVegetarian;
    
    @Column(nullable = false)
    private Boolean isSpicy;
    
    @Column
    private Integer calories;
    
    @Column
    private String tags;
    
    @Column
    private Double rating;
    
    @Column
    private Integer ratingCount;
}
