package com.faindit.backend.controller;

import com.faindit.backend.model.Dataset;
import com.faindit.backend.model.User;
import com.faindit.backend.repository.DatasetRepository;
import com.faindit.backend.repository.UserRepository;
import com.lowagie.text.Document;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.Paragraph;
import com.lowagie.text.pdf.PdfWriter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.io.ByteArrayOutputStream;
import java.util.List;

@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
public class ReportController {

    private final DatasetRepository datasetRepository;
    private final UserRepository userRepository;

    @GetMapping("/generate")
    public ResponseEntity<byte[]> generateReport() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userRepository.findByUsername(username).orElseThrow();
        
        List<Dataset> datasets = datasetRepository.findByUploadedById(user.getId());
        
        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Document document = new Document();
            PdfWriter.getInstance(document, baos);
            document.open();
            
            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 18);
            Font normalFont = FontFactory.getFont(FontFactory.HELVETICA, 12);
            
            int totalDefects = datasets.stream().mapToInt(d -> d.getDefectiveCount() != null ? d.getDefectiveCount() : 0).sum();
            int totalNormal = datasets.stream().mapToInt(d -> d.getNormalCount() != null ? d.getNormalCount() : 0).sum();
            
            document.add(new Paragraph("FAIndIt AI - System Report", titleFont));
            document.add(new Paragraph(" "));
            document.add(new Paragraph("User: " + username, normalFont));
            document.add(new Paragraph("Total Datasets Processed: " + datasets.size(), normalFont));
            document.add(new Paragraph("Total Clean Modules: " + totalNormal, normalFont));
            document.add(new Paragraph("Total Defective Modules: " + totalDefects, normalFont));
            document.add(new Paragraph(" "));
            document.add(new Paragraph("Dataset Defect Analysis:", FontFactory.getFont(FontFactory.HELVETICA_BOLD, 14)));
            document.add(new Paragraph("----------------------------------------", normalFont));
            
            for (Dataset dataset : datasets) {
                document.add(new Paragraph("Dataset Name: " + dataset.getName(), FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12)));
                document.add(new Paragraph("Total Rows Processed: " + dataset.getRowsCount(), normalFont));
                document.add(new Paragraph("Features Analyzed: " + dataset.getFeaturesCount(), normalFont));
                document.add(new Paragraph("Clean Modules: " + (dataset.getNormalCount() != null ? dataset.getNormalCount() : 0), normalFont));
                document.add(new Paragraph("Defective Modules: " + (dataset.getDefectiveCount() != null ? dataset.getDefectiveCount() : 0), normalFont));
                document.add(new Paragraph("Upload Date: " + dataset.getUploadedAt().toString(), normalFont));
                document.add(new Paragraph(" ", normalFont));
            }
            
            document.close();
            
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_PDF);
            headers.setContentDispositionFormData("attachment", "system_report.pdf");
            
            return ResponseEntity.ok()
                    .headers(headers)
                    .body(baos.toByteArray());
        } catch (Exception e) {
            throw new RuntimeException("Failed to generate PDF report", e);
        }
    }
}
