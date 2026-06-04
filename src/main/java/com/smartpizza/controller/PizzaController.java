package com.smartpizza.controller;

import com.smartpizza.dto.PizzaDto;
import com.smartpizza.service.PizzaService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/pizzas")
@CrossOrigin(origins = "http://localhost:5173")
public class PizzaController {

    private final PizzaService pizzaService;

    public PizzaController(PizzaService pizzaService) {
        this.pizzaService = pizzaService;
    }

    @GetMapping
    public ResponseEntity<List<PizzaDto>> getAllPizzas() {
        return ResponseEntity.ok(pizzaService.getAllPizzas());
    }

    @GetMapping("/available")
    public ResponseEntity<List<PizzaDto>> getAvailablePizzas() {
        return ResponseEntity.ok(pizzaService.getAvailablePizzas());
    }

    @GetMapping("/category/{category}")
    public ResponseEntity<List<PizzaDto>> getPizzasByCategory(@PathVariable String category) {
        return ResponseEntity.ok(pizzaService.getPizzasByCategory(category));
    }

    @GetMapping("/vegetarian")
    public ResponseEntity<List<PizzaDto>> getVegetarianPizzas() {
        return ResponseEntity.ok(pizzaService.getVegetarianPizzas());
    }

    @GetMapping("/top-rated")
    public ResponseEntity<List<PizzaDto>> getTopRatedPizzas() {
        return ResponseEntity.ok(pizzaService.getTopRatedPizzas());
    }

    @GetMapping("/search")
    public ResponseEntity<List<PizzaDto>> searchPizzas(@RequestParam String keyword) {
        return ResponseEntity.ok(pizzaService.searchPizzas(keyword));
    }

    @GetMapping("/{id}")
    public ResponseEntity<PizzaDto> getPizzaById(@PathVariable Long id) {
        return ResponseEntity.ok(pizzaService.getPizzaById(id));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<PizzaDto> createPizza(@RequestBody PizzaDto pizzaDto) {
        return ResponseEntity.ok(pizzaService.createPizza(pizzaDto));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<PizzaDto> updatePizza(@PathVariable Long id, @RequestBody PizzaDto pizzaDto) {
        return ResponseEntity.ok(pizzaService.updatePizza(id, pizzaDto));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deletePizza(@PathVariable Long id) {
        pizzaService.deletePizza(id);
        return ResponseEntity.noContent().build();
    }
}

