/**
 * BACKGROUND SERVICE WORKER - THE BRIDGE
 */

const BACKEND_URL = "http://localhost:8080/api/commentary/update";
let lastRequestTime = 0;
const MIN_REQUEST_INTERVAL = 6000; // 6 seconds - trigger Gemini every 6s (10 RPM, under 20 RPM limit)

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === "SCORE_UPDATED") {
        handleScoreUpdate(message.data, sender.tab.id);
    }
    return true; // Keep channel open for async
});

async function handleScoreUpdate(matchData, tabId) {
    // 1. Get user preferences
    const settings = await chrome.storage.sync.get(['language', 'audioEnabled']);
    
    // Default to true if not set
    const isAudioEnabled = settings.audioEnabled !== false;
    
    if (!isAudioEnabled) {
        console.log("[Commentator Bridge] Audio is disabled in settings. Skipping.");
        return;
    }

    console.log("[Commentator Bridge] Forwarding match data to backend...");

    // Rate limiting - prevent rapid-fire requests
    const now = Date.now();
    if (now - lastRequestTime < MIN_REQUEST_INTERVAL) {
        console.log("[Commentator Bridge] Cooldown active. Skipping request.");
        return;
    }
    lastRequestTime = now;

    try {
        const response = await fetch(BACKEND_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                matchId: "live-match-123",
                score: matchData.score,
                targetScore: matchData.targetScore,
                eventDescription: `Update at ${matchData.overs}`,
                language: settings.language || "en",
                strikerName: matchData.strikerName,
                strikerRuns: matchData.strikerRuns,
                bowlerName: matchData.bowlerName,
                recentEvent: matchData.recentEvent,
                stadium: matchData.stadium,
                toss: matchData.toss,
                playing11: matchData.playing11
            })
        });

        if (response.ok) {
            const result = await response.json();
            console.log("[Commentator Bridge] AI Commentary Received:", result.commentaryText);
            console.log("[Commentator Bridge] AudioUrl:", result.audioUrl);
            
            // Send commentary + small audio URL directly to the tab
            // The audio is served as a real MP3 from localhost:8080/api/commentary/latest-audio
            chrome.tabs.sendMessage(tabId, {
                type: "PLAY_COMMENTARY",
                text: result.commentaryText,
                audioUrl: result.audioUrl || null
            }).catch(err => console.warn("[Commentator Bridge] Could not send to tab:", err));
        } else {
            console.error("[Commentator Bridge] Backend error status:", response.status);
        }
    } catch (error) {
        console.error("[Commentator Bridge] Error contacting backend (is it running at http://localhost:8080?):", error);
    }
}
