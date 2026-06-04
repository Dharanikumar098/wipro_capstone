package com.smartpizza.service;

import com.smartpizza.dto.PizzaDto;
import com.smartpizza.entity.Order;
import com.smartpizza.entity.OrderItem;
import com.smartpizza.entity.Pizza;
import com.smartpizza.entity.User;
import com.smartpizza.repository.OrderRepository;
import com.smartpizza.repository.PizzaRepository;
import com.smartpizza.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class RecommendationService {
    
    private final PizzaRepository pizzaRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    
    public RecommendationService(PizzaRepository pizzaRepository, OrderRepository orderRepository,
                                UserRepository userRepository) {
        this.pizzaRepository = pizzaRepository;
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
    }
    
    public List<PizzaDto> getPersonalizedRecommendations(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        
        List<Order> userOrders = orderRepository.findUserOrdersByDateDesc(user);
        
        if (userOrders.isEmpty()) {
            return getPopularPizzas();
        }
        
        Map<Long, Integer> pizzaFrequency = new HashMap<>();
        Set<String> userCategories = new HashSet<>();
        Set<Long> userPizzaIds = new HashSet<>();
        boolean prefersVeg = false;
        boolean prefersSpicy = false;
        
        for (Order order : userOrders) {
            for (OrderItem item : order.getOrderItems()) {
                Long pizzaId = item.getPizza().getId();
                pizzaFrequency.put(pizzaId, pizzaFrequency.getOrDefault(pizzaId, 0) + item.getQuantity());
                userPizzaIds.add(pizzaId);
                
                if (item.getPizza().getCategory() != null) {
                    userCategories.add(item.getPizza().getCategory().toLowerCase());
                }
                prefersVeg = prefersVeg || Boolean.TRUE.equals(item.getPizza().getIsVegetarian());
                prefersSpicy = prefersSpicy || Boolean.TRUE.equals(item.getPizza().getIsSpicy());
            }
        }
        
        List<Pizza> allPizzas = pizzaRepository.findByAvailableTrue();
        Map<Long, Double> collaborativeScores = buildCollaborativeScores(user, userPizzaIds);
        Set<String> preferredTags = extractPreferredTags(userOrders);
        Map<Pizza, Double> pizzaScores = new HashMap<>();
        
        for (Pizza pizza : allPizzas) {
            double score = 0.0;
            
            if (pizza.getCategory() != null && userCategories.contains(pizza.getCategory().toLowerCase())) {
                score += 3.0;
            }
            
            if (pizza.getRating() != null) {
                score += pizza.getRating() * 0.5;
            }
            
            if (pizza.getRatingCount() != null && pizza.getRatingCount() > 10) {
                score += 1.0;
            }
            
            if (Boolean.TRUE.equals(pizza.getIsVegetarian()) && prefersVeg) {
                score += 2.0;
            }
            
            if (Boolean.TRUE.equals(pizza.getIsSpicy()) && prefersSpicy) {
                score += 1.5;
            }

            score += collaborativeScores.getOrDefault(pizza.getId(), 0.0);
            score += tagAffinityScore(pizza, preferredTags);
            score += recencyBoost(userOrders, pizza.getId());

            if (userPizzaIds.contains(pizza.getId())) {
                score -= 1.0;
            }
            
            pizzaScores.put(pizza, score);
        }
        
        return pizzaScores.entrySet().stream()
                .sorted(Map.Entry.<Pizza, Double>comparingByValue().reversed())
                .limit(6)
                .map(entry -> convertToDto(entry.getKey()))
                .collect(Collectors.toList());
    }
    
    public List<PizzaDto> getPopularPizzas() {
        return pizzaRepository.findTopRatedPizzas().stream()
                .limit(6)
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }
    
    public List<PizzaDto> getSeasonalRecommendations() {
        Calendar calendar = Calendar.getInstance();
        int month = calendar.get(Calendar.MONTH);
        
        String seasonalCategory;
        switch (month) {
            case Calendar.DECEMBER:
            case Calendar.JANUARY:
                seasonalCategory = "specialty";
                break;
            case Calendar.JUNE:
            case Calendar.JULY:
            case Calendar.AUGUST:
                seasonalCategory = "classic";
                break;
            default:
                seasonalCategory = "premium";
        }
        
        List<Pizza> seasonalPizzas = pizzaRepository.findByCategory(seasonalCategory);
        
        if (seasonalPizzas.isEmpty()) {
            return getPopularPizzas();
        }
        
        return seasonalPizzas.stream()
                .limit(4)
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }
    
    public List<PizzaDto> getComboRecommendations(Long userId) {
        List<PizzaDto> personalized = getPersonalizedRecommendations(userId);
        List<PizzaDto> popular = getPopularPizzas();
        
        Set<Long> recommendedIds = personalized.stream()
                .map(PizzaDto::getId)
                .collect(Collectors.toSet());
        
        List<PizzaDto> additional = popular.stream()
                .filter(pizza -> !recommendedIds.contains(pizza.getId()))
                .limit(2)
                .collect(Collectors.toList());
        
        List<PizzaDto> combo = new ArrayList<>(personalized);
        combo.addAll(additional);
        
        return combo.stream().limit(6).collect(Collectors.toList());
    }

    private Map<Long, Double> buildCollaborativeScores(User user, Set<Long> userPizzaIds) {
        Map<Long, Double> scores = new HashMap<>();
        List<Order> allOrders = orderRepository.findAll();

        Map<Long, Set<Long>> pizzasByUser = new HashMap<>();
        Map<Long, Integer> globalFrequency = new HashMap<>();

        for (Order order : allOrders) {
            if (order.getUser() == null) continue;
            Set<Long> ids = pizzasByUser.computeIfAbsent(order.getUser().getId(), id -> new HashSet<>());
            for (OrderItem item : order.getOrderItems()) {
                Long pizzaId = item.getPizza().getId();
                ids.add(pizzaId);
                globalFrequency.put(pizzaId, globalFrequency.getOrDefault(pizzaId, 0) + item.getQuantity());
            }
        }

        Set<Long> currentUserSet = pizzasByUser.getOrDefault(user.getId(), Set.of());
        for (Map.Entry<Long, Set<Long>> entry : pizzasByUser.entrySet()) {
            if (entry.getKey().equals(user.getId())) continue;
            Set<Long> otherSet = entry.getValue();
            long overlap = otherSet.stream().filter(currentUserSet::contains).count();
            if (overlap == 0) continue;

            double similarity = overlap / Math.sqrt(Math.max(currentUserSet.size(), 1) * Math.max(otherSet.size(), 1));
            for (Long pizzaId : otherSet) {
                if (!userPizzaIds.contains(pizzaId)) {
                    scores.put(pizzaId, scores.getOrDefault(pizzaId, 0.0) + similarity * 4.0);
                }
            }
        }

        globalFrequency.forEach((pizzaId, count) ->
                scores.put(pizzaId, scores.getOrDefault(pizzaId, 0.0) + Math.min(count * 0.15, 2.0)));
        return scores;
    }

    private Set<String> extractPreferredTags(List<Order> orders) {
        Set<String> tags = new HashSet<>();
        orders.stream()
                .limit(5)
                .flatMap(order -> order.getOrderItems().stream())
                .map(item -> item.getPizza().getTags())
                .filter(Objects::nonNull)
                .flatMap(value -> Arrays.stream(value.toLowerCase().split(",")))
                .map(String::trim)
                .filter(tag -> !tag.isBlank())
                .forEach(tags::add);
        return tags;
    }

    private double tagAffinityScore(Pizza pizza, Set<String> preferredTags) {
        if (pizza.getTags() == null || preferredTags.isEmpty()) return 0.0;
        return Arrays.stream(pizza.getTags().toLowerCase().split(","))
                .map(String::trim)
                .filter(preferredTags::contains)
                .count() * 0.75;
    }

    private double recencyBoost(List<Order> orders, Long pizzaId) {
        for (int i = 0; i < Math.min(orders.size(), 3); i++) {
            boolean seenRecently = orders.get(i).getOrderItems().stream()
                    .anyMatch(item -> item.getPizza().getId().equals(pizzaId));
            if (seenRecently) return 0.6;
        }
        return 0.0;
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
}
