/**
 * LIVE CRICKET SCORE EXTRACTOR FOR COMMENTATOR EXTENSION
 * Continuous commentary: plays filler TTS instantly, overrides with AI audio when ready
 */

const EXTRACTOR_CONFIG = {
    "cricheroes.in": {
        scoreSelector: ".score-info",
        overSelector: ".overs",
        lastEventSelector: ".recent-balls"
    },
    "youtube.com": {
        scoreSelector: "#info-contents",
        overSelector: "none"
    }
};

let lastExtractedScore = "";
let currentAudio = null;
let idleTimer = null;
let fillerInterval = null;
let isAIAudioPlaying = false;
let isAudioEnabled = true;
let isMatchActive = false;
let matchContext = { stadium: "", toss: "", playing11: "" };
let contextFetched = false;

// Crowd noise state
let crowdAudioCtx = null;
let crowdGainNode = null;
let crowdSourceNode = null;
let isCrowdPlaying = false;

// ==========================================
// FILLER COMMENTARY - Plays instantly via browser TTS
// ==========================================
const FILLERS_EN = [
    "What a fascinating contest this is shaping up to be! The crowd is buzzing!",
    "The fielders are in position, the atmosphere is electric out there!",
    "This is the beauty of cricket, you never know what the next ball will bring!",
    "The batsman takes a moment to compose himself. Adjusts the helmet, taps the crease.",
    "The captain is having a quiet word with the bowler. Tactical change incoming perhaps?",
    "Look at the field placement! Very aggressive setup from the captain.",
    "The pitch looks like it has something for everyone today. Pace, spin, bounce!",
    "What a day for cricket! Perfect conditions, full house, and the game is alive!",
    "The drinks break is over, players are back. The intensity picks up again!",
    "These two batsmen have been rotating the strike beautifully today.",
    "The bowler runs in with purpose. He knows he needs a breakthrough here.",
    "Cricket is all about partnerships, and this one is building nicely.",
    "The crowd erupts every time the batsman takes guard! What support!",
    "The third umpire takes another look. Technology playing its role perfectly.",
    "What a time to be a cricket fan! This match has everything!"
];

const FILLERS_HI = [
    "क्या शानदार मुकाबला है ये! भीड़ उत्साहित है!",
    "क्रिकेट का असली मजा तो यही है, अगली गेंद क्या होगी कोई नहीं जानता!",
    "बल्लेबाज ने हेलमेट ठीक किया, क्रीज पर पैर जमाया। तैयार है!",
    "कप्तान गेंदबाज से कुछ बात कर रहे हैं। रणनीति बदल रही है शायद!",
    "क्या मैदान सजाया है कप्तान ने! बहुत आक्रामक फील्ड प्लेसमेंट!",
    "पिच पर सबके लिए कुछ न कुछ है आज। तेज, स्पिन, उछाल!",
    "क्रिकेट के लिए बिल्कुल सही मौसम! और मैच तो जीवंत है!",
    "ये दोनों बल्लेबाज़ बहुत अच्छे से स्ट्राइक रोटेट कर रहे हैं!",
    "गेंदबाज तेज़ी से दौड़ रहा है! विकेट की तलाश में है!",
    "क्रिकेट में साझेदारी सबकुछ है, और ये बन रही है!"
];

let currentLanguage = "en";
let lastFillerIndex = -1;

function getRandomFiller() {
    const fillers = currentLanguage === "hi" ? FILLERS_HI : FILLERS_EN;
    let index;
    do {
        index = Math.floor(Math.random() * fillers.length);
    } while (index === lastFillerIndex && fillers.length > 1);
    lastFillerIndex = index;
    return fillers[index];
}

function playFillerTTS() {
    // Don't play filler if AI audio is currently playing, or if audio is disabled, or no match active
    if (isAIAudioPlaying || !isAudioEnabled || !isMatchActive) return;

    const filler = getRandomFiller();
    console.log("[Commentator] Playing filler:", filler);
    showOverlay("🎙️ " + filler);
    speakText(filler);
}

function startFillerLoop() {
    if (fillerInterval) clearInterval(fillerInterval);
    // Play first filler immediately if ready
    if (isAudioEnabled && isMatchActive) {
        playFillerTTS();
    }
    // Then play a new filler every 12 seconds
    fillerInterval = setInterval(playFillerTTS, 12000);
}

function stopFillerLoop() {
    if (fillerInterval) {
        clearInterval(fillerInterval);
        fillerInterval = null;
    }
}

// ==========================================
// MATCH CONTEXT EXTRACTION (Toss, Stadium, Playing 11)
// ==========================================
async function fetchMatchContext() {
    if (contextFetched) return;
    try {
        const infoLink = document.querySelector('a[href*="match-info"]') || 
                         Array.from(document.querySelectorAll('a')).find(a => a.innerText.toLowerCase().includes('info'));
        
        let targetUrl = window.location.href.replace('scorecard', 'match-info');
        if (infoLink && infoLink.href) targetUrl = infoLink.href;

        if (targetUrl !== window.location.href) {
            console.log("[Commentator] Fetching match info from:", targetUrl);
            const res = await fetch(targetUrl);
            const html = await res.text();
            const doc = new DOMParser().parseFromString(html, 'text/html');
            
            const tossInfo = doc.querySelector('.toss-details, .toss')?.innerText || "";
            const venueInfo = doc.querySelector('.venue-details, .venue, .ground')?.innerText || "";
            const squads = Array.from(doc.querySelectorAll('.player-name, .team-player')).map(el => el.innerText.trim()).filter(Boolean).join(', ').substring(0, 300);
            
            matchContext = {
                toss: tossInfo.replace(/\s+/g, ' ').trim(),
                stadium: venueInfo.replace(/\s+/g, ' ').trim(),
                playing11: squads
            };
            contextFetched = true;
            console.log("[Commentator] Fetched Match Context:", matchContext);
        }
    } catch (e) {
        console.error("[Commentator] Failed to fetch match context", e);
    }
}

// ==========================================
// SCORE EXTRACTION
// ==========================================
function extractScore() {
    const domain = window.location.hostname;
    
    // CRICHEROES CANVAS WORKAROUND
    if (domain.includes("cricheroes.in") || domain.includes("cricheroes.com")) {
        const shareBtn = document.querySelector('a[href*="twitter.com/intent/tweet"]');
        if (shareBtn) {
            const url = new URL(shareBtn.href);
            const text = url.searchParams.get("text");
            if (text) {
                const scoreMatches = [...text.matchAll(/(\d+(?:\/\d+)?)\s*\((\d+\.\d+)\)/g)];
                
                if (scoreMatches.length > 0) {
                    let currentScore, currentOvers, targetScore = null;
                    
                    if (scoreMatches.length >= 2) {
                        // Usually the first score is the completed inning (target)
                        targetScore = scoreMatches[0][1];
                        currentScore = scoreMatches[1][1];
                        currentOvers = scoreMatches[1][2];
                    } else {
                        currentScore = scoreMatches[0][1];
                        currentOvers = scoreMatches[0][2];
                    }
                    
                    if (currentScore !== lastExtractedScore) {
                        console.log(`[Commentator] Score changed: ${currentScore} (${currentOvers} overs). Target: ${targetScore}`);
                        lastExtractedScore = currentScore;
                        if (!isMatchActive) {
                            isMatchActive = true;
                            startCrowdNoise(); // 🏟️ Start crowd atmosphere on first score detection
                        }
                        if (!contextFetched) fetchMatchContext();
                        sendScoreToBackend(currentScore, currentOvers, null, targetScore);
                    }
                    return;
                }
            }
        }
    }

    // FALLBACK FOR OTHER SITES
    const scorePatterns = [
        ".score-info", ".score", ".total-runs", "span[class*='score']", "div[class*='score']"
    ];
}

// ==========================================
// BACKEND COMMUNICATION
// ==========================================
function sendScoreToBackend(score, overs, forceEvent = null, targetScore = null) {
    const strikerName = document.querySelector('.striker-name')?.innerText || "The Batsman";
    const strikerRuns = document.querySelector('.striker-runs')?.innerText || "some";
    const bowlerName = document.querySelector('.bowler-name')?.innerText || "The Bowler";
    const recentEvent = forceEvent || (document.querySelector('.recent-balls')?.innerText || "UPDATE");

    chrome.runtime.sendMessage({
        type: "SCORE_UPDATED",
        data: {
            score: score,
            overs: overs,
            targetScore: targetScore,
            strikerName: strikerName,
            strikerRuns: strikerRuns,
            bowlerName: bowlerName,
            recentEvent: recentEvent,
            stadium: matchContext.stadium,
            toss: matchContext.toss,
            playing11: matchContext.playing11,
            url: window.location.href,
            timestamp: new Date().toISOString()
        }
    });

    if (forceEvent !== "IDLE") {
        resetIdleTimer(score, overs);
    }
}

function resetIdleTimer(score, overs) {
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
        console.log("[Commentator] Match is slow. Triggering IDLE event.");
        sendScoreToBackend(score, overs, "IDLE");
    }, 45000);
}

// ==========================================
// AUDIO & COMMENTARY PLAYBACK
// ==========================================
chrome.runtime.onMessage.addListener((message) => {
    if (message.type === "PLAY_COMMENTARY") {
        // 🔑 Always check if audio is enabled before playing anything
        if (!isAudioEnabled) {
            console.log("[Commentator] Audio is disabled. Ignoring PLAY_COMMENTARY.");
            return;
        }

        console.log("[Commentator] PLAY_COMMENTARY received. audioUrl:", message.audioUrl, "text:", message.text?.substring(0, 50));

        if (message.audioUrl) {
            // AI audio: a real MP3 served from localhost:8080/api/commentary/latest-audio
            console.log("[Commentator] 🔊 Playing AI audio from:", message.audioUrl);
            window.speechSynthesis.cancel();
            isAIAudioPlaying = true;
            showOverlay("🎤 " + message.text);
            playAudio(message.audioUrl);
        } else if (message.text) {
            // No audio URL — fall back to browser TTS
            console.log("[Commentator] No audio URL. Using browser TTS fallback.");
            showOverlay("📝 " + message.text);
            speakText(message.text);
        }
    }
});


function showOverlay(text) {
    let overlay = document.getElementById('commentator-overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'commentator-overlay';
        document.body.appendChild(overlay);
    }
    overlay.innerText = text;
    overlay.classList.add('visible');
    setTimeout(() => overlay.classList.remove('visible'), 6000);
}

function playAudio(url) {
    if (currentAudio) {
        currentAudio.pause();
        currentAudio.currentTime = 0;
    }
    currentAudio = new Audio(url);
    currentAudio.play()
        .then(() => {
            console.log("[Commentator] AI audio playing...");
            crowdReact(); // Crowd reacts when commentary starts!
        })
        .catch(err => console.error("Audio playback error:", err));
    
    // When AI audio finishes, resume fillers
    currentAudio.onended = () => {
        isAIAudioPlaying = false;
        console.log("[Commentator] AI audio finished. Fillers can resume.");
    };
}

function speakText(text) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = currentLanguage === "hi" ? "hi-IN" : "en-US";
    utterance.rate = 1.0;
    window.speechSynthesis.speak(utterance);
}

// ==========================================
// INITIALIZATION
// ==========================================
// Load language and audio preferences
chrome.storage.sync.get(['language', 'audioEnabled'], (settings) => {
    currentLanguage = settings.language || "en";
    isAudioEnabled = settings.audioEnabled !== false;
    console.log(`[Commentator] Language set to: ${currentLanguage}, Audio Enabled: ${isAudioEnabled}`);
});

// Stops ALL active audio immediately
function stopAllAudio() {
    window.speechSynthesis.cancel();
    if (currentAudio) {
        currentAudio.pause();
        currentAudio.currentTime = 0;
        currentAudio = null;
    }
    isAIAudioPlaying = false;
    stopCrowdNoise();
    console.log("[Commentator] ⏹️ All audio stopped.");
}

// ==========================================
// CROWD NOISE ENGINE (Web Audio API synthesis)
// ==========================================
function startCrowdNoise() {
    if (isCrowdPlaying || !isAudioEnabled) return;
    try {
        crowdAudioCtx = new (window.AudioContext || window.webkitAudioContext)();

        // 1. Generate white noise buffer (2 seconds, looped)
        const bufferSize = crowdAudioCtx.sampleRate * 2;
        const noiseBuffer = crowdAudioCtx.createBuffer(1, bufferSize, crowdAudioCtx.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        // 2. Loop the noise
        crowdSourceNode = crowdAudioCtx.createBufferSource();
        crowdSourceNode.buffer = noiseBuffer;
        crowdSourceNode.loop = true;

        // 3. Bandpass filter — centre ~350Hz gives that crowd murmur character
        const bandpass = crowdAudioCtx.createBiquadFilter();
        bandpass.type = 'bandpass';
        bandpass.frequency.value = 350;
        bandpass.Q.value = 0.8;

        // 4. Low-pass filter to smooth out harsh high-frequency noise
        const lowpass = crowdAudioCtx.createBiquadFilter();
        lowpass.type = 'lowpass';
        lowpass.frequency.value = 1200;

        // 5. Master gain — quiet background murmur
        crowdGainNode = crowdAudioCtx.createGain();
        crowdGainNode.gain.setValueAtTime(0.0, crowdAudioCtx.currentTime);
        crowdGainNode.gain.linearRampToValueAtTime(0.08, crowdAudioCtx.currentTime + 2.5);

        // Connect the chain: source → bandpass → lowpass → gain → speakers
        crowdSourceNode.connect(bandpass);
        bandpass.connect(lowpass);
        lowpass.connect(crowdGainNode);
        crowdGainNode.connect(crowdAudioCtx.destination);

        crowdSourceNode.start();
        isCrowdPlaying = true;
        console.log("[Commentator] 🏟️ Crowd noise started.");
    } catch (e) {
        console.error("[Commentator] Crowd noise error:", e);
    }
}

function stopCrowdNoise() {
    if (!isCrowdPlaying || !crowdAudioCtx) return;
    try {
        crowdGainNode.gain.linearRampToValueAtTime(0.0, crowdAudioCtx.currentTime + 1.5);
        setTimeout(() => {
            try { crowdSourceNode.stop(); } catch(e) {}
            try { crowdAudioCtx.close(); } catch(e) {}
            isCrowdPlaying = false;
        }, 1600);
        console.log("[Commentator] 🔇 Crowd noise stopping.");
    } catch (e) {}
}

// Spike crowd excitement when commentary plays, fade back after
function crowdReact() {
    if (!isCrowdPlaying || !crowdGainNode || !crowdAudioCtx) return;
    const now = crowdAudioCtx.currentTime;
    crowdGainNode.gain.cancelScheduledValues(now);
    crowdGainNode.gain.setValueAtTime(crowdGainNode.gain.value, now);
    crowdGainNode.gain.linearRampToValueAtTime(0.28, now + 0.5);  // crowd reacts!
    crowdGainNode.gain.linearRampToValueAtTime(0.08, now + 4.0);  // settle back
    console.log("[Commentator] 🏟️ Crowd reacting!");
}

// Listen for audio toggle changes from the popup
chrome.storage.onChanged.addListener((changes, namespace) => {
    if (changes.audioEnabled) {
        isAudioEnabled = changes.audioEnabled.newValue;
        if (!isAudioEnabled) {
            stopAllAudio();
            console.log("[Commentator] 🔇 Audio disabled — all playback stopped immediately.");
        } else {
            console.log("[Commentator] 🔊 Audio enabled.");
        }
    }
});

// Start observing the page for changes
const observer = new MutationObserver(() => {
    extractScore();
});

observer.observe(document.body, {
    childList: true,
    subtree: true
});

// Start filler loop (will only speak if audio enabled and match active)
startFillerLoop();

console.log("[Commentator] 🏏 Observer Active. Waiting for live match score before commenting...");
// Wait for a valid score extraction before setting IDLE timer
// resetIdleTimer(lastExtractedScore, "0.0");
