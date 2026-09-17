// js/object-vision.js
import { auth, logAssistantData } from './firebase-config.js';
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.11.1/firebase-auth.js";

// DOM Targets
const video = document.getElementById('webcamView');
const canvas = document.getElementById('canvasOverlay');
const ctx = canvas.getContext('2d');
const exitBtn = document.getElementById('exitBtn');

let model = null;
let lastSpokenObject = "";
let speakDebounceTimeout = null;
let isScanningActive = false;

// Universal Audio Feedback Engine
function speak(message) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(message);
    window.speechSynthesis.speak(utterance);
}

// Security Interceptor Guard Clause
onAuthStateChanged(auth, (user) => {
    if (!user) {
        speak("Session expired. Navigating back to sign in screen.");
        window.location.href = 'index.html';
    } else {
        initializeVisionSystem();
    }
});

// Setup Stream, Load AI Weights and Initialize Loop Configuration
async function initializeVisionSystem() {
    speak("Launching object detection camera scanner.");

    try {
        // Force mobile environment rear camera stream orientation layout tracking
        const mediaStream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: "environment" },
            audio: false
        });
        video.srcObject = mediaStream;

        // Wait for video element attributes initialization before loading tracking hooks
        video.onloadedmetadata = () => {
            adjustCanvasLayoutSize();
            loadTensorflowModel();
        };
    } catch (err) {
        console.error("Camera access runtime exception:", err);
        speak("Camera initialization failed. Please authorize hardware layer access vectors.");
    }
}

// Adjust drawing surfaces to real execution boundaries
function adjustCanvasLayoutSize() {
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
}

// Load Pre-trained COCO-SSD Weights Object Matrix Architecture Framework
async function loadTensorflowModel() {
    try {
        speak("Initializing vision classification layers. Please hold steady.");
        model = await cocoSsd.load(); // Synchronize via dynamically loaded global CDN window objects
        speak("Object camera tracking ready.");
        isScanningActive = true;
        executeFrameDetectionLoop();
    } catch (err) {
        console.error("Model failure: ", err);
        speak("Failed to initialize system core intelligence assets.");
    }
}

// Continuous Frame Evaluation Loop Pipeline Processor
async function executeFrameDetectionLoop() {
    if (!isScanningActive || video.readyState !== 4) {
        requestAnimationFrame(executeFrameDetectionLoop);
        return;
    }

    // Clear previous visual overlays from the canvas surface area
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    try {
        const predictions = await model.detect(video);

        // Render target detections if objects meet confidence filters
        predictions.forEach(prediction => {
            if (prediction.score > 0.65) { // 65% Confidence Minimum Threshold Cutoff
                drawBoundingBox(prediction);
                evaluateObjectVocalAuditing(prediction.class, prediction.score);
            }
        });
    } catch (error) {
        console.error("Inference processing error occurred:", error);
    }

    // Call this function again on the next available browser animation frame step
    requestAnimationFrame(executeFrameDetectionLoop);
}

// Draw Outlines Around Detected Subjects
function drawBoundingBox(prediction) {
    const [x, y, width, height] = prediction.bbox;

    // Draw Box Border Outline
    ctx.strokeStyle = "#22c55e"; // Neon Green Accessibility Tracking Border
    ctx.lineWidth = 4;
    ctx.strokeRect(x, y, width, height);

    // Draw Filled Label Tag Flag Background Box
    ctx.fillStyle = "#22c55e";
    const textWidth = ctx.measureText(prediction.class).width;
    ctx.fillRect(x, y - 35, textWidth + 20, 35);

    // Label Text String Injections
    ctx.fillStyle = "#000000";
    ctx.font = "bold 18px system-ui";
    ctx.fillText(prediction.class, x + 10, y - 10);
}

// Control Speech Output and Firebase Cloud Logging Telemetry Functions
function evaluateObjectVocalAuditing(className, scorePercentage) {
    if (className !== lastSpokenObject) {
        lastSpokenObject = className;

        // Output audio notification alert values
        speak(className);

        // Push detailed visual telemetry metrics to Cloud Firestore
        logAssistantData("OBJECT_DETECTION", {
            label: className,
            accuracyScore: parseFloat(scorePercentage.toFixed(2)),
            timestampDevice: new Date().toISOString()
        });
    }
}

// Route Event Mapping Handlers Back Home safely
function navigateBackHome() {
    isScanningActive = false;
    if (video.srcObject) {
        video.srcObject.getTracks().forEach(track => track.stop()); // Explicitly close hardware camera locks
    }
    window.location.href = 'index.html';
}

// Core Interactivity Bindings
exitBtn.addEventListener('click', navigateBackHome);
window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') navigateBackHome();
});
window.addEventListener('resize', adjustCanvasLayoutSize);
