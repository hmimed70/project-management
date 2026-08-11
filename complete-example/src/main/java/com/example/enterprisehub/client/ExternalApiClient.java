package com.example.enterprisehub.client;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.time.Duration;
import java.util.Map;

@Component
public class ExternalApiClient {

    private final WebClient webClient;

    public ExternalApiClient(@Value("${app.external-api.url}") String apiUrl) {
        this.webClient = WebClient.builder()
                .baseUrl(apiUrl)
                .build();
    }

    public Map<String, Object> fetchCurrencyRates() {
        try {
            return webClient.get()
                    .retrieve()
                    .bodyToMono(Map.class)
                    .timeout(Duration.ofSeconds(5))
                    .onErrorResume(ex -> Mono.just(Map.of("status", "fallback", "rates", Map.of("EUR", 0.92, "GBP", 0.79))))
                    .block();
        } catch (Exception e) {
            return Map.of("status", "offline", "rates", Map.of("EUR", 0.92, "GBP", 0.79));
        }
    }
}
