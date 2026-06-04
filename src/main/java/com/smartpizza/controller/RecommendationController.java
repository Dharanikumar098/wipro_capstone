package com.smartpizza.controller;

import com.smartpizza.dto.PizzaDto;
import com.smartpizza.service.RecommendationService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/recommendations")
@CrossOrigin(origins = "http://localhost:5173")
public class RecommendationController {
    
    private final RecommendationService recommendationService;
    
    public RecommendationController(RecommendationService recommendationService) {
        this.recommendationService = recommendationService;
    }
    
    @GetMapping("/personalized/{userId}")
    public ResponseEntity<List<PizzaDto>> getPersonalizedRecommendations(@PathVariable Long userId) {
        return ResponseEntity.ok(recommendationService.getPersonalizedRecommendations(userId));
    }
    
    @GetMapping("/popular")
    public ResponseEntity<List<PizzaDto>> getPopularPizzas() {
        return ResponseEntity.ok(recommendationService.getPopularPizzas());
    }
    
    @GetMapping("/seasonal")
    public ResponseEntity<List<PizzaDto>> getSeasonalRecommendations() {
        return ResponseEntity.ok(recommendationService.getSeasonalRecommendations());
    }
    
    @GetMapping("/combo/{userId}")
    public ResponseEntity<List<PizzaDto>> getComboRecommendations(@PathVariable Long userId) {
        return ResponseEntity.ok(recommendationService.getComboRecommendations(userId));
    }
}

