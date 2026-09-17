# app.py
import os
import requests
from flask import Flask, render_template, request, jsonify
from dotenv import load_dotenv

# 1. ANCHOR: Boot Environment Variables Pipeline
# Pulls hidden security keys from the root .env file privately into the server memory runtime
load_dotenv()

# NOTE: the original project set template_folder='.' but the templates
# actually live in the templates/ subfolder, which is Flask's default.
app = Flask(__name__)

# 2. ANCHOR: Configuration Handshake Mount
# Maps variables explicitly so they are accessible inside all html page contexts via {{ config.VARIABLE_NAME }}
def _clean_env(key, default=None):
    """Reads an env var and strips stray whitespace/newlines that can sneak
    in from copy-pasting into .env and silently break a URL or key."""
    value = os.getenv(key, default)
    return value.strip() if isinstance(value, str) else value

app.config.update(
    FIREBASE_API_KEY=_clean_env("FIREBASE_API_KEY"),
    FIREBASE_AUTH_DOMAIN=_clean_env("FIREBASE_AUTH_DOMAIN"),
    FIREBASE_PROJECT_ID=_clean_env("FIREBASE_PROJECT_ID"),
    FIREBASE_STORAGE_BUCKET=_clean_env("FIREBASE_STORAGE_BUCKET"),
    FIREBASE_MESSAGING_SENDER_ID=_clean_env("FIREBASE_MESSAGING_SENDER_ID"),
    appId=_clean_env("FIREBASE_APP_ID"),  # Kept matching case mapping parameters
    OPENAI_API_KEY=_clean_env("OPENAI_API_KEY"),
    # Groq's API is OpenAI-compatible but lives at a different base URL and
    # uses different model names. Defaults below assume a Groq key; if you
    # switch to a real OpenAI key later, set CHAT_API_BASE_URL and
    # CHAT_API_MODEL in .env to override these.
    CHAT_API_BASE_URL=_clean_env("CHAT_API_BASE_URL", "https://api.groq.com/openai/v1/chat/completions"),
    CHAT_API_MODEL=_clean_env("CHAT_API_MODEL", "openai/gpt-oss-120b"),
    # A vision-capable model for open-vocabulary scene description — used by
    # the "Describe Scene" feature on the Object Scan page. coco-ssd only
    # recognizes 80 fixed categories client-side; this covers everything else.
    VISION_API_MODEL=_clean_env("VISION_API_MODEL", "qwen/qwen3.6-27b"),
)

# Debug print at startup so you can see in the terminal exactly what
# base URL/model this server session is actually going to use.
print(f"[VisionMate] Chat API base URL: {app.config['CHAT_API_BASE_URL']!r}")
print(f"[VisionMate] Chat API model:    {app.config['CHAT_API_MODEL']!r}")
print(f"[VisionMate] API key present:   {bool(app.config['OPENAI_API_KEY'])}")

# 3. ANCHOR: System Routing Mapping Engine

@app.route('/')
def index():
    """Renders the entry Sign-In gateway and core 8-Sector Dashboard Hub."""
    return render_template('index.html')


@app.route('/object-detection')
def object_detection():
    """Renders the live camera object-detection scanner page."""
    return render_template('object.html')

@app.route('/currency-reader')
def currency_reader():
    """Renders the localized web speech banknote currency valuation scanning page."""
    return render_template('currency.html')


@app.route('/document-reader')
def document_reader():
    """Renders the sign and text layout character reading screen workspace."""
    return render_template('reader.html')


@app.route('/voice-chat')
def voice_chat():
    """Renders the interactive voice recognition conversation chatbot dialogue box."""
    return render_template('assistant.html')


@app.route('/emergency-sos')
def emergency_sos():
    """Renders the high-visibility instant critical SOS panic coordinate broadcaster."""
    return render_template('emergency.html')


@app.route('/color-scanner')
def color_scanner():
    """Renders the item appearance tracking and medicine color mapping screen."""
    return render_template('colors.html')


@app.route('/settings')
def settings():
    """Renders the text-to-speech audio speed pitch calibration workspace control board."""
    return render_template('settings.html')


@app.route('/logs')
def logs():
    """Renders the Firestore dynamic real-time system tracking event history terminal."""
    return render_template('logs.html')


@app.route('/api/chat', methods=['POST'])
def chat_api():
    """Proxies a transcribed voice query (plus recent conversation history) to
    the configured chat model and returns a spoken reply. Keeps the API key
    server-side so it's never exposed to the browser."""
    api_key = app.config.get("OPENAI_API_KEY")
    if not api_key:
        return jsonify({"error": "OPENAI_API_KEY is not configured on the server."}), 500

    payload = request.get_json(silent=True) or {}
    user_message = payload.get("message", "").strip()
    if not user_message:
        return jsonify({"error": "No message provided."}), 400

    # Recent turns from the browser, e.g. [{"role": "user"/"assistant", "content": "..."}, ...]
    # Trimmed to the last 6 turns server-side so a long session can't blow up the request.
    history = payload.get("history", [])
    if not isinstance(history, list):
        history = []
    history = [
        {"role": turn.get("role"), "content": turn.get("content")}
        for turn in history[-6:]
        if isinstance(turn, dict) and turn.get("role") in ("user", "assistant") and turn.get("content")
    ]

    messages = [
        {
            "role": "system",
            "content": (
                "You are VisionMate, a helpful voice assistant for a visually-impaired user. "
                "Keep replies conversational and reasonably complete (2-5 sentences) since "
                "they'll be read aloud — enough detail to be genuinely useful, not just a "
                "fragment. Remember the conversation so far and answer follow-up questions "
                "in context."
            ),
        },
        *history,
        {"role": "user", "content": user_message},
    ]

    try:
        response = requests.post(
            app.config["CHAT_API_BASE_URL"],
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
            json={
                "model": app.config["CHAT_API_MODEL"],
                "messages": messages,
                "max_tokens": 350,
            },
            timeout=20,
        )
        response.raise_for_status()
        reply = response.json()["choices"][0]["message"]["content"].strip()
        return jsonify({"reply": reply})
    except requests.exceptions.RequestException as e:
        return jsonify({"error": f"Chat request failed: {e}"}), 502


@app.route('/api/describe-scene', methods=['POST'])
def describe_scene_api():
    """Sends a captured camera frame to a vision-capable model for open-
    vocabulary scene description — covers anything, unlike the fixed 80-class
    coco-ssd detector running client-side on the Object Scan page."""
    api_key = app.config.get("OPENAI_API_KEY")
    if not api_key:
        return jsonify({"error": "OPENAI_API_KEY is not configured on the server."}), 500

    payload = request.get_json(silent=True) or {}
    image_data_url = payload.get("image", "")
    if not image_data_url.startswith("data:image"):
        return jsonify({"error": "No valid image provided."}), 400

    try:
        response = requests.post(
            app.config["CHAT_API_BASE_URL"],
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
            json={
                "model": app.config["VISION_API_MODEL"],
                "messages": [
                    {
                        "role": "system",
                        "content": (
                            "You are describing a camera scene for a blind or low-vision user. "
                            "In 2-4 sentences, describe the most important objects, people, text, "
                            "or hazards visible, prioritizing anything relevant to safety or "
                            "orientation. Be concise and concrete — this will be read aloud."
                        ),
                    },
                    {
                        "role": "user",
                        "content": [
                            {"type": "text", "text": "What's in front of me right now?"},
                            {"type": "image_url", "image_url": {"url": image_data_url}},
                        ],
                    },
                ],
                "max_tokens": 250,
            },
            timeout=25,
        )
        response.raise_for_status()
        description = response.json()["choices"][0]["message"]["content"].strip()
        return jsonify({"description": description})
    except requests.exceptions.RequestException as e:
        return jsonify({"error": f"Scene description request failed: {e}"}), 502


# 4. ANCHOR: Server Live Execution Initializer
if __name__ == '__main__':
    # Starts a local developer network tunnel on port 5000 with hot-reload monitoring enabled
    app.run(debug=True, port=5000)