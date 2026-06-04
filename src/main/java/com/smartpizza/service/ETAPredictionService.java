package com.smartpizza.service;

import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Random;

@Service
public class ETAPredictionService {
    
    private final Random random = new Random();
    
    public LocalDateTime predictETA(Double distance, String trafficCondition, String weatherCondition) {
        int baseTimeMinutes = 15;
        int distanceTimeMinutes = (int) (distance * 3);
        
        int trafficDelay = 0;
        switch (trafficCondition.toLowerCase()) {
            case "light":
                trafficDelay = 0;
                break;
            case "moderate":
                trafficDelay = 5;
                break;
            case "heavy":
                trafficDelay = 15;
                break;
            default:
                trafficDelay = random.nextInt(10);
        }
        
        int weatherDelay = 0;
        switch (weatherCondition.toLowerCase()) {
            case "clear":
                weatherDelay = 0;
                break;
            case "rain":
                weatherDelay = 10;
                break;
            case "snow":
                weatherDelay = 20;
                break;
            default:
                weatherDelay = random.nextInt(5);
        }
        
        int preparationTime = 20;
        int totalMinutes = preparationTime + baseTimeMinutes + distanceTimeMinutes + trafficDelay + weatherDelay;
        
        return LocalDateTime.now().plusMinutes(totalMinutes);
    }
    
    public int predictDuration(Double distance, String trafficCondition) {
        int baseTimeMinutes = 15;
        int distanceTimeMinutes = (int) (distance * 3);
        
        int trafficDelay = 0;
        switch (trafficCondition.toLowerCase()) {
            case "light":
                trafficDelay = 0;
                break;
            case "moderate":
                trafficDelay = 5;
                break;
            case "heavy":
                trafficDelay = 15;
                break;
            default:
                trafficDelay = random.nextInt(10);
        }
        
        return baseTimeMinutes + distanceTimeMinutes + trafficDelay;
    }
    
    public Double calculateDistance(Double lat1, Double lon1, Double lat2, Double lon2) {
        final int R = 6371;
        
        double latDistance = Math.toRadians(lat2 - lat1);
        double lonDistance = Math.toRadians(lon2 - lon1);
        
        double a = Math.sin(latDistance / 2) * Math.sin(latDistance / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(lonDistance / 2) * Math.sin(lonDistance / 2);
        
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        
        double distance = R * c;
        
        return distance;
    }
}
