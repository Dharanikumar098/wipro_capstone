package com.smartpizza.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PizzaDto {
    
    private Long id;
    private String name;
    private String description;
    private BigDecimal price;
    private String imageUrl;
    private String category;
    private Boolean available;
    private Integer preparationTime;
    private Boolean isVegetarian;
    private Boolean isSpicy;
    private Integer calories;
    private String tags;
    private Double rating;
    private Integer ratingCount;
}
