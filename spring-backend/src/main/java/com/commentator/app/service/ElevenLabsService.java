package com.commentator.app.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.http.*;
import java.util.Map;

@Service
public class ElevenLabsService {

    @Value("${ELEVENLABS_API_KEY}")
    private String apiKey;

    private final RestTemplate restTemplate = new RestTemplate();

    public String generateAudio(String text, String language) {
        // Daniel - Steady Broadcaster (Danny Morrison vibe)
        String voiceId = "onwK4e9ZLuTAKqWW03F9";
        if ("hi".equals(language) || "hindi".equalsIgnoreCase(language)) {
            // Brian - Deep, Resonant (Aakash Chopra vibe)
            voiceId = "nPczCjzI2devNBz1zQrb";
        }

        String url = "https://api.elevenlabs.io/v1/text-to-speech/" + voiceId;

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("xi-api-key", apiKey);

        Map<String, Object> body = Map.of(
            "text", text,
            "model_id", "eleven_flash_v2_5",
            "voice_settings", Map.of(
                "stability", 0.5,
                "similarity_boost", 0.75
            )
        );

        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);

        try {
            ResponseEntity<byte[]> response = restTemplate.exchange(url, HttpMethod.POST, entity, byte[].class);
            if (response.getBody() != null) {
                String base64Audio = java.util.Base64.getEncoder().encodeToString(response.getBody());
                return "data:audio/mpeg;base64," + base64Audio;
            }
        } catch (Exception e) {
            System.err.println("ElevenLabs Error: " + e.getMessage());
        }
        return null;
    }

    // Returns raw MP3 bytes — used by backend to serve via HTTP instead of base64
    public byte[] generateAudioBytes(String text, String language) {
        String voiceId = "onwK4e9ZLuTAKqWW03F9"; // Daniel (English)
        if ("hi".equals(language) || "hindi".equalsIgnoreCase(language)) {
            voiceId = "nPczCjzI2devNBz1zQrb"; // Brian (Hindi)
        }

        String url = "https://api.elevenlabs.io/v1/text-to-speech/" + voiceId;

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("xi-api-key", apiKey);

        Map<String, Object> body = Map.of(
            "text", text,
            "model_id", "eleven_flash_v2_5",
            "voice_settings", Map.of(
                "stability", 0.5,
                "similarity_boost", 0.75
            )
        );

        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);

        try {
            ResponseEntity<byte[]> response = restTemplate.exchange(url, HttpMethod.POST, entity, byte[].class);
            return response.getBody();
        } catch (Exception e) {
            System.err.println("ElevenLabs Error (bytes): " + e.getMessage());
        }
        return null;
    }
}
