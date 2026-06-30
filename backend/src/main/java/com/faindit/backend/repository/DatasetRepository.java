package com.faindit.backend.repository;

import com.faindit.backend.model.Dataset;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface DatasetRepository extends JpaRepository<Dataset, Long> {
    List<Dataset> findByUploadedById(Long userId);
}
