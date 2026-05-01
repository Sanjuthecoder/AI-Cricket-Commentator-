package com.commentator.app.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.LocalDateTime;

@Document(collection = "match_context")
public class MatchEvent {
    @Id
    private String id;
    private String matchId;
    private String score;
    private String eventDescription;
    private String commentaryText;
    private String audioUrl;
    private String language;
    private LocalDateTime timestamp = LocalDateTime.now();

    // Getters and Setters
    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getMatchId() { return matchId; }
    public void setMatchId(String matchId) { this.matchId = matchId; }
    public String getScore() { return score; }
    public void setScore(String score) { this.score = score; }
    public String getEventDescription() { return eventDescription; }
    public void setEventDescription(String eventDescription) { this.eventDescription = eventDescription; }
    public String getCommentaryText() { return commentaryText; }
    public void setCommentaryText(String commentaryText) { this.commentaryText = commentaryText; }
    public String getAudioUrl() { return audioUrl; }
    public void setAudioUrl(String audioUrl) { this.audioUrl = audioUrl; }
    public String getLanguage() { return language; }
    public void setLanguage(String language) { this.language = language; }
    public LocalDateTime getTimestamp() { return timestamp; }

    // New Fields
    private String strikerName;
    private String strikerRuns;
    private String bowlerName;
    private String recentEvent;
    
    // Advanced Context Fields
    private String targetScore;
    private String stadium;
    private String toss;
    private String playing11;

    public String getStrikerName() { return strikerName; }
    public void setStrikerName(String strikerName) { this.strikerName = strikerName; }
    public String getStrikerRuns() { return strikerRuns; }
    public void setStrikerRuns(String strikerRuns) { this.strikerRuns = strikerRuns; }
    public String getBowlerName() { return bowlerName; }
    public void setBowlerName(String bowlerName) { this.bowlerName = bowlerName; }
    public String getRecentEvent() { return recentEvent; }
    public void setRecentEvent(String recentEvent) { this.recentEvent = recentEvent; }

    public String getTargetScore() { return targetScore; }
    public void setTargetScore(String targetScore) { this.targetScore = targetScore; }
    public String getStadium() { return stadium; }
    public void setStadium(String stadium) { this.stadium = stadium; }
    public String getToss() { return toss; }
    public void setToss(String toss) { this.toss = toss; }
    public String getPlaying11() { return playing11; }
    public void setPlaying11(String playing11) { this.playing11 = playing11; }
}
