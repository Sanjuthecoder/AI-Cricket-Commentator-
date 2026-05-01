package com.commentator.app.service;

import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.ai.chat.prompt.PromptTemplate;
import org.springframework.stereotype.Service;
import com.commentator.app.model.MatchEvent;
import java.util.Map;

@Service
public class CommentaryAiService {

    private final ChatModel chatModel;

    public CommentaryAiService(ChatModel chatModel) {
        this.chatModel = chatModel;
    }

    public String generateCommentary(MatchEvent event) {
        
        String language = event.getLanguage() != null ? event.getLanguage() : "English";
        String personality = "You are a professional, highly energetic, and exciting cricket commentator like Danny Morrison.";
        if ("hi".equals(language) || "hindi".equalsIgnoreCase(language)) {
            personality = "You are an enthusiastic Hindi cricket commentator like Aakash Chopra. Use clever rhymes and energetic Hindi phrases.";
        }

        String template = """
                {personality}
                
                Current Match Situation:
                Score: {score} in {overs} overs.
                Target Score (if chasing): {targetScore}
                Batsman on strike: {strikerName} (Batting on {strikerRuns}).
                Current Bowler: {bowlerName}.
                Match Event/Pace: {recentEvent}
                
                Match Context:
                Stadium/Venue: {stadium}
                Toss: {toss}
                Playing 11 Details: {playing11}
                
                Instructions:
                - If the Match Event is "IDLE" or "SLOW": The match is currently paused or very slow with no updates. Keep the audience entertained! Talk about the weather, pitch conditions, the venue ({stadium}), analyze the batsman's innings so far, or give some quirky advice. Keep speaking but don't mention any new runs.
                - If the Match Event is "UPDATE" or shows runs/wickets: React thrillingly and contextually to the current state of the game! Mention the target score if they are chasing.
                - Generate ONLY the spoken commentary text. 
                - Keep it punchy and engaging, under 2-3 sentences. Do not use emojis.
                """;

        PromptTemplate promptTemplate = new PromptTemplate(template);
        Prompt prompt = promptTemplate.create(Map.ofEntries(
            Map.entry("personality", personality),
            Map.entry("score", event.getScore() != null ? event.getScore() : ""),
            Map.entry("overs", event.getEventDescription() != null ? event.getEventDescription() : ""),
            Map.entry("strikerName", event.getStrikerName() != null ? event.getStrikerName() : "The Batsman"),
            Map.entry("strikerRuns", event.getStrikerRuns() != null ? event.getStrikerRuns() : "0"),
            Map.entry("bowlerName", event.getBowlerName() != null ? event.getBowlerName() : "The Bowler"),
            Map.entry("recentEvent", event.getRecentEvent() != null ? event.getRecentEvent() : "UPDATE"),
            Map.entry("targetScore", event.getTargetScore() != null ? event.getTargetScore() : "Not chasing yet"),
            Map.entry("stadium", event.getStadium() != null && !event.getStadium().isEmpty() ? event.getStadium() : "Unknown"),
            Map.entry("toss", event.getToss() != null && !event.getToss().isEmpty() ? event.getToss() : "Unknown"),
            Map.entry("playing11", event.getPlaying11() != null && !event.getPlaying11().isEmpty() ? event.getPlaying11() : "Unknown")
        ));

        return chatModel.call(prompt).getResult().getOutput().getText();
    }
}
