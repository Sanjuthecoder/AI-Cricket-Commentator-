# 🏏 AI Cricket Commentator

Transform silent local cricket matches into professional, broadcast-quality experiences! 

The **AI Cricket Commentator** is a smart Chrome Extension and Spring Boot backend that automatically tracks live local cricket matches (via CricHeroes) and generates real-time, dynamic audio commentary using **Google Gemini AI** and **ElevenLabs TTS**, complete with synthesized stadium crowd noise.

---

## ✨ Features
- **Real-Time Context Extraction**: Silently fetches playing 11 squads, stadium details, toss results, and target scores directly from the browser DOM.
- **Dynamic AI Commentary (Gemini 2.5 Flash)**: Context-aware commentary that adjusts based on the match pace. It knows when a team is chasing, who the active bowler is, and fills idle time by talking about the venue and pitch conditions.
- **Ultra-Realistic Audio (ElevenLabs)**: Uses the ultra-low latency `eleven_flash_v2_5` model to generate broadcast-quality voices. Supports both English (Danny Morrison style) and Hindi (Aakash Chopra style).
- **Zero-Latency Dual Audio System**: To avoid awkward silences during network API calls, the extension utilizes the native Web Speech API to instantly play filler commentary, which is seamlessly interrupted when the high-quality ElevenLabs MP3 arrives from the backend.
- **Synthesized Crowd Noise**: Uses the native Web Audio API to generate a continuous, dynamic background crowd murmur (filtered white noise) that dynamically spikes and "roars" whenever the AI commentator speaks.

---

## 🚀 How to Run in Developer Mode

Since this extension requires a local backend, it is currently designed to run in Developer Mode on your desktop.

### 1. Start the Spring Boot Backend
1. Clone this repository.
2. Navigate to the `spring-backend` directory.
3. Create a `.env` file in the `spring-backend` folder with your API keys:
   ```env
   GEMINI_API_KEY=your_gemini_key
   ELEVENLABS_API_KEY=your_elevenlabs_key
   MONGODB_URI=your_mongodb_cluster_uri
   ```
4. Run the Spring Boot application (ensure you have Java 17+ installed):
   ```bash
   mvn clean spring-boot:run
   ```
   *The backend will start on `http://localhost:8080`.*

### 2. Install the Chrome Extension
1. Open Google Chrome and navigate to `chrome://extensions/`.
2. Toggle **Developer mode** ON (top right corner).
3. Click **Load unpacked** and select the `extension` folder from this repository.
4. Pin the Commentator extension to your toolbar.

### 3. Experience the Magic
1. Click the extension icon and toggle **Enable Audio** to ON.
2. Select your preferred language (English or Hindi).
3. Open a live match scorecard on **cricheroes.in**.
4. Enjoy! The extension will automatically detect score changes, synthesize crowd noise, and stream AI commentary.

---

## 🛠️ Tech Stack
- **Frontend / Extension**: Vanilla JavaScript, Manifest V3, Web Audio API, Web Speech API
- **Backend**: Java 17, Spring Boot 3.x, Spring AI
- **Database**: MongoDB Atlas
- **AI Models**: Google Gemini 2.5 Flash, ElevenLabs Flash V2.5

---

*Note: This project is a V1 Desktop Prototype. V2 will pivot to a Progressive Web App (PWA) to fully support mobile browsers.*
