package com.faindit.backend.service;

import com.faindit.backend.dto.PredictionRequestDto;
import com.faindit.backend.dto.PredictionResponseDto;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

@Service
public class AiEngineService {

    private final WebClient webClient;

    public AiEngineService(@Value("${ai.engine.url}") String aiEngineUrl) {
        this.webClient = WebClient.builder()
                .baseUrl(aiEngineUrl)
                .build();
    }

    public PredictionResponseDto predictDefect(PredictionRequestDto requestDto) {
        return webClient.post()
                .uri("/predict/")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(requestDto)
                .retrieve()
                .bodyToMono(PredictionResponseDto.class)
                .block();
    }
}
