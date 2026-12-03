# CYPHER — Windows Desktop Voice Assistant

**CYPHER** is a calm, refined, futuristic, minimalist personal desktop voice assistant for Windows. It combines Apple-like simplicity with a dark, intelligent technology-butler atmosphere.

---

## ⚡ Core Features

1. **Wake Phrase & Voice Interaction**
   - Responds to the wake phrase: **"Cypher"** (e.g., *"Cypher, what time is it?"*, *"Cypher, calculate 7 times 84"*).
   - High-fidelity visual voice wave and dynamic audio-volume reactivity.
   - Text-to-Speech synthesizer with automated markdown stripping before speech.

2. **Central Animated Mechanical-Energy Orb**
   - Concentric kinetic rings with segmented mechanical notches and vector radial spokes.
   - Real-time state transitions: `Idle` (calm orange), `Listening` (cyan pulse), `Thinking` (scanning orange-red), `Speaking` (intense energy pulse), `Camera Active` (dual-ring scan), `Stopped` (dim quiet amber), and `Error` (muted red).

3. **Emergency STOP System (Highest Priority)**
   - Saying **"Stop"**, **"Cancel"**, **"Halt"**, or **"Shut up"**, pressing the **Escape** key, clicking the permanent top **STOP** button, or showing a **Closed Fist** gesture immediately interrupts speech, cancels pending network/Gemini queries, closes the camera, and returns CYPHER to standby.

4. **Local Deterministic Safety Boundaries**
   - Strictly blocks dangerous shell executables (`powershell.exe`, `cmd.exe`, `bash`, `regedit.exe`, `.bat`, `.vbs`, `.msi`).
   - Strictly blocks destructive file actions (delete, erase, wipe, format, encrypt, modify).
   - Requires explicit user confirmation before launching permitted applications (`Calculator`, `Notepad`, `Paint`, `Settings`, `Spotify`, `File Explorer`).
   - Warns users before closing applications about potential unsaved work.
   - Restricts file exploration strictly to permitted user folders (`Documents`, `Downloads`, `Pictures`, `Music`, `Desktop`, `Videos`).

5. **Direct User-Command Website Navigation & Search**
   - Unrestricted destinations based solely on direct user command (e.g., *"Cypher, open YouTube"*, *"Cypher, search the web for quantum physics"*).
   - Zero automatic or unauthorized web browsing.

6. **Privacy-Preserving Vision & Gesture Control**
   - Camera is **disabled by default** with a prominent active indicator and a one-click **Turn Camera Off** button.
   - Supported local optical gestures:
     - ✋ **Open Palm**: Start voice listening
     - ✊ **Closed Fist**: Immediate emergency STOP
     - ✌ **Two Fingers (V)**: Toggle camera stream
   - Desktop object recognition detects common items (laptop, bottle, cup, phone, keyboard) without facial tracking or emotional inference.

7. **Gemini AI Intelligence & Advisory**
   - Provides world knowledge, reasoning, and conversational intelligence through the Gemini 2.5 Flash API.
   - Gemini operates as an untrusted advisory layer — local deterministic code validates all actions.

8. **Automated 13-Point Test Suite**
   - Interactive built-in test runner validating all safety rules, speech interruption, AbortController cancellation, sandboxing, permitted folders, and log sanitization.

---

## 🛠️ Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS, Lucide Icons, Motion
- **Backend**: Node.js, Express, `@google/genai`
- **Audio & Speech**: Web Speech API (`SpeechSynthesis` & `webkitSpeechRecognition`), Web Audio API (`AudioContext`, `AnalyserNode`)
- **Vision**: Canvas 2D frame analysis, MediaDevices WebRTC API

---

## 🚀 Running the Project

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Configure Gemini API Key** *(Optional - Local fallback works offline)*:
   Create a `.env` file based on `.env.example`:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```

3. **Start Development Server**:
   ```bash
   npm run dev
   ```
   Open your browser at `http://localhost:3000`.

4. **Production Build**:
   ```bash
   npm run build
   npm start
   ```

---

## 📋 Keyboard Shortcuts

- <kbd>Escape</kbd>: **Emergency STOP** (interrupts speech, cancels queries, turns off camera)
- <kbd>Enter</kbd>: Send typed command
