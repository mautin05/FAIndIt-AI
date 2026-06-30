package com.faindit.backend.controller;

import com.faindit.backend.dto.PredictionRequestDto;
import com.faindit.backend.dto.PredictionResponseDto;
import com.faindit.backend.service.AiEngineService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@RestController
@RequestMapping("/api/predict")
@RequiredArgsConstructor
public class PredictionController {

    private final AiEngineService aiEngineService;

    @PostMapping
    public ResponseEntity<PredictionResponseDto> predict(
            @RequestBody PredictionRequestDto requestDto) {

        PredictionResponseDto response = aiEngineService.predictDefect(requestDto);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/extract-metrics")
    public ResponseEntity<Map<String, Object>> extractMetrics(
            @RequestParam("file") MultipartFile file) {

        try {
            RestTemplate restTemplate = new RestTemplate();

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.MULTIPART_FORM_DATA);

            MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();

            body.add("file", new ByteArrayResource(file.getBytes()) {
                @Override
                public String getFilename() {
                    return file.getOriginalFilename();
                }
            });

            HttpEntity<MultiValueMap<String, Object>> requestEntity =
                    new HttpEntity<>(body, headers);

            String aiEngineUrl = "http://localhost:8000/extract-metrics/";

            @SuppressWarnings("unchecked")
            Map<String, Object> response =
                    restTemplate.postForObject(
                            aiEngineUrl,
                            requestEntity,
                            Map.class);

            return ResponseEntity.ok(response);

        } catch (Exception e) {
            throw new RuntimeException("Could not extract metrics: " + e.getMessage(), e);
        }
    }

    @PostMapping("/scan-project")
    public ResponseEntity<Map<String, Object>> scanProject(
            @RequestParam("file") MultipartFile file) {

        try {
            RestTemplate restTemplate = new RestTemplate();

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.MULTIPART_FORM_DATA);

            MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();

            body.add("file", new ByteArrayResource(file.getBytes()) {
                @Override
                public String getFilename() {
                    return file.getOriginalFilename();
                }
            });

            HttpEntity<MultiValueMap<String, Object>> requestEntity =
                    new HttpEntity<>(body, headers);

            String aiEngineUrl = "http://localhost:8000/scan-project/";

            @SuppressWarnings("unchecked")
            Map<String, Object> response =
                    restTemplate.postForObject(
                            aiEngineUrl,
                            requestEntity,
                            Map.class);

            return ResponseEntity.ok(response);

        } catch (Exception e) {
            throw new RuntimeException("Could not scan project: " + e.getMessage(), e);
        }
    }
}