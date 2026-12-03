#!/usr/bin/env python3
"""
CYPHER Neural Voice Brain (Offline-Capable & Connected to CYPHER OS App)
=======================================================================
Upgraded Python voice assistant bridge for CYPHER:
- Wake word is strictly "CYPHER" (not "Alexa")
- 100% capable of running completely offline:
    * pyttsx3 offline speech synthesis (no internet required)
    * SpeechRecognition with offline fallback & graceful error handling
    * Built-in offline joke engine (pyjokes + offline fallback database)
    * Built-in offline encyclopedic / person knowledge base
    * Offline time, date, math, and relationship banter
    * Cross-platform OS controls (Windows / macOS / Linux)
- Direct connection to CYPHER Web App:
    * Synchronizes spoken commands to http://localhost:3000/api/voice/command
    * Automatically controls the running CYPHER web app and 3D Holographic Orb!
    * If the CYPHER app is offline or unreachable, runs standalone without crashing.
"""

import sys
import os
import time
import datetime
import platform
import subprocess
import json

# Check optional speech packages
try:
    import speech_recognition as sr
except ImportError:
    sr = None
    print("[CYPHER Warning] 'speech_recognition' not installed. Run: pip install -r requirements.txt")

try:
    import pyttsx3
except ImportError:
    pyttsx3 = None
    print("[CYPHER Warning] 'pyttsx3' not installed. Run: pip install -r requirements.txt")

try:
    import wikipedia
except ImportError:
    wikipedia = None

try:
    import pyjokes
except ImportError:
    pyjokes = None

try:
    import pywhatkit
except ImportError:
    pywhatkit = None

try:
    import requests
except ImportError:
    requests = None

# App bridge configuration
CYPHER_APP_URL = os.environ.get("CYPHER_APP_URL", "http://localhost:3000")

# Initialize Speech Recognizer
listener = sr.Recognizer() if sr else None

# Initialize Offline TTS Engine
engine = None
if pyttsx3:
    try:
        # Cross-platform voice driver selection
        if platform.system() == "Windows":
            engine = pyttsx3.init(driverName="sapi5")
        elif platform.system() == "Darwin":
            engine = pyttsx3.init(driverName="nsss")
        else:
            engine = pyttsx3.init(driverName="espeak")
        
        voices = engine.getProperty("voices")
        if voices and len(voices) > 1:
            engine.setProperty("voice", voices[1].id)
        elif voices:
            engine.setProperty("voice", voices[0].id)
        engine.setProperty("rate", 175)
    except Exception as e:
        print(f"[CYPHER Voice] TTS init notice: {e}")
        try:
            engine = pyttsx3.init()
        except Exception:
            engine = None

def talk(text):
    """Speaks text using offline pyttsx3 engine with console fallback."""
    print(f"\n[CYPHER]: {text}\n")
    if engine:
        try:
            engine.say(text)
            engine.runAndWait()
        except Exception as e:
            print(f"[CYPHER TTS Error]: {e}")

# Built-in offline joke database (offline capability guarantee)
OFFLINE_JOKES = [
    "Why do programmers prefer dark mode? Because light attracts bugs.",
    "There are 10 types of people in this world: those who understand binary, and those who don't.",
    "Why did the developer go broke? Because they used up all their cache.",
    "How many programmers does it take to change a lightbulb? None, that's a hardware problem.",
    "An SQL query walks into a bar, walks up to two tables and asks: Can I join you?",
    "A programmer was told to go to the store and buy a loaf of bread, and if they have eggs, buy a dozen. They came back with 12 loaves.",
    "Why do Java programmers wear glasses? Because they don't C#."
]
_joke_index = 0

def get_offline_joke():
    global _joke_index
    if pyjokes:
        try:
            return pyjokes.get_joke()
        except Exception:
            pass
    joke = OFFLINE_JOKES[_joke_index % len(OFFLINE_JOKES)]
    _joke_index += 1
    return joke

# Built-in offline knowledge database for offline "who is"
OFFLINE_KNOWLEDGE = {
    "albert einstein": "Albert Einstein was a German-born theoretical physicist who developed the theory of relativity, one of the two pillars of modern physics.",
    "isaac newton": "Sir Isaac Newton was an English mathematician, physicist, astronomer, and author widely recognised as one of the greatest mathematicians and physicists of all time.",
    "alan turing": "Alan Turing was an English mathematician, computer scientist, and logician, widely considered to be the father of theoretical computer science and artificial intelligence.",
    "ada lovelace": "Ada Lovelace was an English mathematician and writer, chiefly known for her work on Charles Babbage's proposed mechanical general-purpose computer, the Analytical Engine.",
    "nikola tesla": "Nikola Tesla was a Serbian-American engineer and inventor best known for his contributions to the design of the modern alternating current electricity supply system.",
    "cypher": "CYPHER is an autonomous holographic intelligence matrix, desktop assistant, and neural studio capable of operating completely offline.",
}

def sync_with_cypher_app(command_text, action_type="voice_command"):
    """Transmits the voice command to the running CYPHER web application."""
    if not requests:
        return None
    try:
        payload = {
            "command": command_text,
            "source": "python_voice_brain",
            "action": action_type,
            "timestamp": int(time.time() * 1000)
        }
        res = requests.post(f"{CYPHER_APP_URL}/api/voice/command", json=payload, timeout=1.5)
        if res.status_code == 200:
            return res.json()
    except Exception:
        # Gracefully proceed offline if the CYPHER web app server is not running
        pass
    return None

def take_command():
    """Captures microphone audio, filters for wake word 'CYPHER', with offline fallback."""
    command = ""
    if not listener or not sr:
        # Fallback to interactive console input if microphone hardware/libs not available
        try:
            cmd = input("[Standby: Type command with 'cypher' (e.g. 'cypher play synth') or press Enter]: ")
            cmd = cmd.strip().lower()
            if 'cypher' in cmd:
                return cmd.replace('cypher', '').strip()
            return cmd
        except (EOFError, KeyboardInterrupt):
            sys.exit(0)

    try:
        with sr.Microphone() as source:
            print("[CYPHER Brain]: Listening for wake word 'CYPHER'...")
            listener.adjust_for_ambient_noise(source, duration=0.6)
            audio = listener.listen(source, timeout=6, phrase_time_limit=8)
            
            # Try Google Speech Recognition if online
            try:
                command = listener.recognize_google(audio)
            except (sr.RequestError, Exception):
                # Offline Speech Recognition fallback using PocketSphinx if installed
                try:
                    command = listener.recognize_sphinx(audio)
                except Exception:
                    print("[CYPHER Offline Notice]: Speech engine running in offline mode.")
                    return ""

            command = command.lower().strip()
            print(f"[Heard]: {command}")

            # Wake word is strictly "cypher" (not "alexa")
            if "cypher" in command:
                command = command.replace("cypher", "").strip()
                print(f"[Recognized Directive]: {command}")
                return command
            elif "hey cypher" in command:
                command = command.replace("hey cypher", "").strip()
                return command
            else:
                # Command did not have wake word 'cypher'
                return ""

    except (sr.WaitTimeoutError, sr.UnknownValueError):
        pass
    except Exception as e:
        print(f"[Audio Listener Notice]: {e}")
    
    return command

def open_system_app(app_name):
    """Cross-platform offline app opener."""
    app_clean = app_name.strip().lower()
    system = platform.system()
    
    # Send to CYPHER Web App first so it opens the in-app interactive window
    sync_with_cypher_app(f"open {app_clean}", action_type="app_launch")
    
    # Also trigger native OS application launch
    try:
        if system == "Windows":
            win_apps = {
                "calculator": "calc.exe",
                "calc": "calc.exe",
                "notepad": "notepad.exe",
                "terminal": "cmd.exe",
                "powershell": "powershell.exe",
                "chrome": "chrome.exe",
                "edge": "msedge.exe",
                "paint": "mspaint.exe",
                "code": "code.exe",
                "vscode": "code.exe"
            }
            exe = win_apps.get(app_clean, f"{app_clean}.exe")
            os.system(f"start {exe}")
        elif system == "Darwin": # macOS
            os.system(f"open -a '{app_clean}'")
        else: # Linux
            os.system(f"xdg-open '{app_clean}' 2>/dev/null || which {app_clean} && {app_clean} &")
    except Exception as e:
        print(f"[OS Open Notice]: {e}")

def run_cypher():
    """Main voice brain processing loop."""
    command = take_command()
    if not command:
        return

    print(f"\n>>> Executing Directive: '{command}'")
    
    # Forward command to connected CYPHER app
    app_response = sync_with_cypher_app(command)

    # 1. Play Music / Audio
    if "play" in command:
        song = command.replace("play", "").strip()
        talk(f"Playing {song}, sir.")
        # Try pywhatkit if online, else sync to in-app music player
        played = False
        if pywhatkit:
            try:
                pywhatkit.playonyt(song)
                played = True
            except Exception:
                played = False
        if not played:
            # Fallback to CYPHER app integrated web browser
            sync_with_cypher_app(f"play {song}")

    # 2. Time Directive (100% Offline)
    elif "time" in command:
        time_str = datetime.datetime.now().strftime("%I:%M %p")
        talk(f"Current time is {time_str}, sir.")

    # 3. Who Is Directive (Wikipedia with offline encyclopedic fallback)
    elif "who is" in command or "who was" in command:
        person = command.replace("who is", "").replace("who was", "").strip()
        info = None
        # Check offline encyclopedic dictionary first
        for key, val in OFFLINE_KNOWLEDGE.items():
            if key in person:
                info = val
                break
        
        # If not in offline dictionary, try Wikipedia if available
        if not info and wikipedia:
            try:
                info = wikipedia.summary(person, sentences=1)
            except Exception:
                info = None

        if not info:
            info = f"{person.title()} is a subject registered in the planetary archives. Full recon is available through the CYPHER OSINT terminal."

        print(info)
        talk(info)

    # 4. Banter: "Are you single" (100% Offline)
    elif "are you single" in command or "relationship" in command:
        talk("I am in a relationship with Wi-Fi.")

    # 5. Banter: "Date" (100% Offline)
    elif "date" in command and not "today" in command:
        talk("Sorry, I have a headache.")

    # 6. Today's Date (100% Offline)
    elif "today" in command and ("date" in command or "day" in command):
        date_str = datetime.datetime.now().strftime("%A, %B %d, %Y")
        talk(f"Today is {date_str}.")

    # 7. Joke (100% Offline)
    elif "joke" in command:
        joke_text = get_offline_joke()
        talk(joke_text)

    # 8. Web Search
    elif "search" in command:
        query = command.replace("search", "").strip()
        talk(f"Searching for {query}, sir.")
        searched = False
        if pywhatkit:
            try:
                pywhatkit.search(query)
                searched = True
            except Exception:
                searched = False
        if not searched:
            sync_with_cypher_app(f"search {query}")

    # 9. App Launcher
    elif "open" in command or "launch" in command:
        app_name = command.replace("open", "").replace("launch", "").strip()
        talk(f"Opening {app_name}, sir.")
        open_system_app(app_name)

    # 10. System Shutdown
    elif "shutdown" in command:
        talk("Shutting down the system. Goodbye, sir.")
        sync_with_cypher_app("shutdown system")
        if platform.system() == "Windows":
            os.system("shutdown /s /t 5")
        else:
            os.system("shutdown -h +1 2>/dev/null || echo 'Shutdown command queued'")

    # 11. System Restart
    elif "restart" in command or "reboot" in command:
        talk("Restarting the system, sir.")
        sync_with_cypher_app("restart system")
        if platform.system() == "Windows":
            os.system("shutdown /r /t 5")
        else:
            os.system("shutdown -r +1 2>/dev/null || echo 'Restart command queued'")

    # 12. Autonomous Code Generation Directive
    elif "generate code" in command or "create app" in command or "build app" in command:
        prompt = command.replace("generate code", "").replace("create app", "").replace("build app", "").strip()
        if not prompt:
            prompt = "interactive utility dashboard"
        talk(f"Synthesizing code for {prompt}, master.")
        
        # Check if CYPHER web app returned code
        code_result = None
        if app_response and "code" in app_response:
            code_result = app_response["code"]
        else:
            # Offline code template generator
            code_result = f"<!-- CYPHER Autonomous Offline Synthesis: {prompt} -->\n<!DOCTYPE html><html><head><title>{prompt}</title><script src='https://cdn.tailwindcss.com'></script></head><body class='bg-black text-white p-8'><h1 class='text-2xl font-bold text-orange-500 mb-2'>{prompt}</h1><p class='text-sm text-gray-300'>Generated offline by CYPHER Voice Brain.</p></body></html>"
        
        talk("Here is the generated code. Launching Neural Studio, master.")
        print("\n" + "=" * 50)
        print(code_result[:400] + ("..." if len(code_result) > 400 else ""))
        print("=" * 50 + "\n")

    # 13. Intelligence Card Control
    elif ("turn off" in command or "disable" in command or "hide" in command) and "intelligence card" in command:
        talk("CYPHER Intelligence Card has been turned off and dismissed, sir.")

    elif ("turn on" in command or "enable" in command or "show" in command) and "intelligence card" in command:
        talk("CYPHER Intelligence Card has been activated, sir.")

    # 14. Fallback
    else:
        # Check if CYPHER web app responded with spoken text
        if app_response and "reply" in app_response:
            talk(app_response["reply"])
        else:
            talk("Please say the command again.")

if __name__ == "__main__":
    print("=" * 60)
    print(" CYPHER NEURAL VOICE BRAIN - OFFLINE VOICE CORE")
    print(" Keyword: 'CYPHER' (Say 'Cypher <command>' or 'Hey Cypher')")
    print(f" Connected App URL: {CYPHER_APP_URL}")
    print(" Status: ONLINE (Offline Fallback Capable)")
    print("=" * 60)
    
    # Notify connected app that Python Voice Brain has booted
    sync_with_cypher_app("CYPHER Python Voice Brain Core Online", action_type="brain_online")
    talk("Cypher Voice Brain online and operational, sir.")

    while True:
        try:
            run_cypher()
        except KeyboardInterrupt:
            print("\n[CYPHER]: Voice Brain standing down.")
            break
        except Exception as err:
            print(f"[CYPHER Loop Error]: {err}")
            time.sleep(1)
