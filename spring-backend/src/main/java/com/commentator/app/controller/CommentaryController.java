package com.commentator.app.controller;

import com.commentator.app.model.MatchEvent;
import com.commentator.app.repository.MatchEventRepository;
import com.commentator.app.service.CommentaryAiService;
import com.commentator.app.service.ElevenLabsService;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/commentary")
@CrossOrigin("*")
public class CommentaryController {

    private final MatchEventRepository repository;
    private final CommentaryAiService aiService;
    private final ElevenLabsService elevenLabsService;

    // In-memory store for the latest audio — served via GET /latest-audio
    private static volatile byte[] latestAudioBytes = null;

    public CommentaryController(MatchEventRepository repository, 
                                CommentaryAiService aiService,
                                ElevenLabsService elevenLabsService) {
        this.repository = repository;
        this.aiService = aiService;
        this.elevenLabsService = elevenLabsService;
    }

    @PostMapping("/update")
    public MatchEvent receiveUpdate(@RequestBody MatchEvent event) {
        String language = event.getLanguage() != null ? event.getLanguage() : "English";

        String commentary;
        try {
            // 1. Generate AI Commentary
            commentary = aiService.generateCommentary(event);
        } catch (Exception e) {
            // Auto-retry once after waiting (Gemini free tier: 20 RPM)
            try {
                System.out.println("Gemini rate limited. Waiting 6s and retrying...");
                Thread.sleep(6000);
                commentary = aiService.generateCommentary(event);
            } catch (Exception retryEx) {
                System.err.println("Gemini retry also failed: " + retryEx.getMessage());
                commentary = "Score update: " + event.getScore() + ". The action continues!";
            }
        }
        event.setCommentaryText(commentary);

        try {
            // 2. Generate Audio via ElevenLabs — store raw bytes in memory
            byte[] audioBytes = elevenLabsService.generateAudioBytes(commentary, language);
            if (audioBytes != null) {
                latestAudioBytes = audioBytes;
                // Give extension a tiny URL to fetch — no large base64 in response
                event.setAudioUrl("http://localhost:8080/api/commentary/latest-audio");
                System.out.println("Audio ready: " + audioBytes.length + " bytes → served at /latest-audio");
            }
        } catch (Exception e) {
            System.err.println("ElevenLabs API Error: " + e.getMessage());
        }
        
        System.out.println("AI Commentary: " + commentary);
        
        // Save to MongoDB Atlas
        try {
            return repository.save(event);
        } catch (Exception e) {
            System.err.println("MongoDB Save Error: " + e.getMessage());
            return event; // Return the event even if save fails
        }
    }

    @GetMapping("/status")
    public String getStatus() {
        return "Backend is Live!";
    }

    // Serves the latest ElevenLabs audio as a real MP3 — tiny URL, no base64 bloat
    @GetMapping(value = "/latest-audio", produces = "audio/mpeg")
    public ResponseEntity<byte[]> getLatestAudio() {
        if (latestAudioBytes == null) {
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.ok()
            .contentType(MediaType.parseMediaType("audio/mpeg"))
            .body(latestAudioBytes);
    }

    @GetMapping("/history/{matchId}")
    public List<MatchEvent> getHistory(@PathVariable String matchId) {
        return repository.findByMatchIdOrderByTimestampDesc(matchId);
    }
}
