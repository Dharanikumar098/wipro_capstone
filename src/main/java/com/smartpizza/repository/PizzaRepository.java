package com.smartpizza.repository;

import com.smartpizza.entity.Pizza;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PizzaRepository extends JpaRepository<Pizza, Long> {
    
    List<Pizza> findByCategory(String category);
    
    List<Pizza> findByAvailableTrue();
    
    List<Pizza> findByIsVegetarianTrue();
    
    List<Pizza> findByIsSpicyTrue();
    
    @Query("SELECT p FROM Pizza p WHERE p.available = true ORDER BY p.rating DESC")
    List<Pizza> findTopRatedPizzas();
    
    @Query("SELECT p FROM Pizza p WHERE p.name LIKE %:keyword% OR p.description LIKE %:keyword%")
    List<Pizza> searchPizzas(String keyword);
}
