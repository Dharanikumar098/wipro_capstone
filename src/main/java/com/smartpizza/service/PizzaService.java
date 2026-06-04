package com.smartpizza.service;

import com.smartpizza.dto.PizzaDto;
import com.smartpizza.entity.Pizza;
import com.smartpizza.repository.PizzaRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class PizzaService {
    
    private final PizzaRepository pizzaRepository;
    
    public PizzaService(PizzaRepository pizzaRepository) {
        this.pizzaRepository = pizzaRepository;
    }
    
    public List<PizzaDto> getAllPizzas() {
        return pizzaRepository.findAll().stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }
    
    public List<PizzaDto> getAvailablePizzas() {
        return pizzaRepository.findByAvailableTrue().stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }
    
    public List<PizzaDto> getPizzasByCategory(String category) {
        return pizzaRepository.findByCategory(category).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }
    
    public List<PizzaDto> getVegetarianPizzas() {
        return pizzaRepository.findByIsVegetarianTrue().stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }
    
    public List<PizzaDto> getTopRatedPizzas() {
        return pizzaRepository.findTopRatedPizzas().stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }
    
    public List<PizzaDto> searchPizzas(String keyword) {
        return pizzaRepository.searchPizzas(keyword).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }
    
    public PizzaDto getPizzaById(Long id) {
        Pizza pizza = pizzaRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Pizza not found"));
        return convertToDto(pizza);
    }
    
    public PizzaDto createPizza(PizzaDto pizzaDto) {
        Pizza pizza = convertToEntity(pizzaDto);
        Pizza savedPizza = pizzaRepository.save(pizza);
        return convertToDto(savedPizza);
    }
    
    public PizzaDto updatePizza(Long id, PizzaDto pizzaDto) {
        Pizza pizza = pizzaRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Pizza not found"));
        
        pizza.setName(pizzaDto.getName());
        pizza.setDescription(pizzaDto.getDescription());
        pizza.setPrice(pizzaDto.getPrice());
        pizza.setImageUrl(pizzaDto.getImageUrl());
        pizza.setCategory(pizzaDto.getCategory());
        pizza.setAvailable(pizzaDto.getAvailable());
        pizza.setPreparationTime(pizzaDto.getPreparationTime());
        pizza.setIsVegetarian(pizzaDto.getIsVegetarian());
        pizza.setIsSpicy(pizzaDto.getIsSpicy());
        pizza.setCalories(pizzaDto.getCalories());
        pizza.setTags(pizzaDto.getTags());
        
        Pizza updatedPizza = pizzaRepository.save(pizza);
        return convertToDto(updatedPizza);
    }
    
    public void deletePizza(Long id) {
        Pizza pizza = pizzaRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Pizza not found"));
        pizzaRepository.delete(pizza);
    }
    
    private PizzaDto convertToDto(Pizza pizza) {
        return new PizzaDto(
                pizza.getId(),
                pizza.getName(),
                pizza.getDescription(),
                pizza.getPrice(),
                pizza.getImageUrl(),
                pizza.getCategory(),
                pizza.getAvailable(),
                pizza.getPreparationTime(),
                pizza.getIsVegetarian(),
                pizza.getIsSpicy(),
                pizza.getCalories(),
                pizza.getTags(),
                pizza.getRating(),
                pizza.getRatingCount()
        );
    }
    
    private Pizza convertToEntity(PizzaDto pizzaDto) {
        Pizza pizza = new Pizza();
        pizza.setName(pizzaDto.getName());
        pizza.setDescription(pizzaDto.getDescription());
        pizza.setPrice(pizzaDto.getPrice());
        pizza.setImageUrl(pizzaDto.getImageUrl());
        pizza.setCategory(pizzaDto.getCategory());
        pizza.setAvailable(pizzaDto.getAvailable() != null ? pizzaDto.getAvailable() : true);
        pizza.setPreparationTime(pizzaDto.getPreparationTime());
        pizza.setIsVegetarian(pizzaDto.getIsVegetarian());
        pizza.setIsSpicy(pizzaDto.getIsSpicy());
        pizza.setCalories(pizzaDto.getCalories());
        pizza.setTags(pizzaDto.getTags());
        pizza.setRating(pizzaDto.getRating());
        pizza.setRatingCount(pizzaDto.getRatingCount());
        return pizza;
    }
}
