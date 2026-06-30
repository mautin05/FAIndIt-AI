package com.faindit.backend.controller;

import com.faindit.backend.model.Dataset;
import com.faindit.backend.model.User;
import com.faindit.backend.repository.DatasetRepository;
import com.faindit.backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;
import java.util.Map;

@RestController
@RequestMapping("/api/datasets")
@RequiredArgsConstructor
public class DatasetController {

    private final DatasetRepository datasetRepository;
    private final UserRepository userRepository;

    @GetMapping
    public ResponseEntity<List<Dataset>> getAllDatasets() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userRepository.findByUsername(username).orElseThrow();
        return ResponseEntity.ok(datasetRepository.findByUploadedById(user.getId()));
    }

    @PostMapping("/upload")
    public ResponseEntity<Dataset> uploadDataset(@RequestParam("file") MultipartFile file) {
        try {
            String username = SecurityContextHolder.getContext().getAuthentication().getName();
            User user = userRepository.findByUsername(username).orElseThrow();

            // Call AI Engine for bulk prediction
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
            
            HttpEntity<MultiValueMap<String, Object>> requestEntity = new HttpEntity<>(body, headers);
            String aiEngineUrl = "http://localhost:8000/predict-csv/";
            
            @SuppressWarnings("unchecked")
            Map<String, Integer> prediction = restTemplate.postForObject(aiEngineUrl, requestEntity, Map.class);
            
            int normalCount = prediction != null ? prediction.getOrDefault("normal", 0) : 0;
            int defectiveCount = prediction != null ? prediction.getOrDefault("defective", 0) : 0;
            int rows = prediction != null ? prediction.getOrDefault("total", 0) : 0;

            BufferedReader reader = new BufferedReader(new InputStreamReader(file.getInputStream()));
            String headerLine = reader.readLine();

            Dataset dataset = Dataset.builder()
                    .name(file.getOriginalFilename())
                    .rowsCount(rows)
                    .featuresCount(headerLine != null ? headerLine.split(",").length : 0)
                    .featuresList(headerLine)
                    .normalCount(normalCount)
                    .defectiveCount(defectiveCount)
                    .uploadedAt(LocalDateTime.now())
                    .uploadedBy(user)
                    .build();

            return ResponseEntity.ok(datasetRepository.save(dataset));
        } catch (Exception e) {
            throw new RuntimeException("Could not upload the file: " + e.getMessage());
        }
    }
}
