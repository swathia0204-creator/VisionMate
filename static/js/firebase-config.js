// static/js/firebase-config.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore, collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// Reads the configurations injected safely into the global window space by Flask
const firebaseConfig = window.flaskFirebaseEnv;

// True only when the server actually had a Firebase API key in its .env file.
// Templates use this to show a real "setup needed" message instead of a
// generic network error when credentials are missing.
export const firebaseIsConfigured = !!(firebaseConfig && firebaseConfig.apiKey && firebaseConfig.apiKey !== "None");

if (!firebaseIsConfigured) {
    console.error(
        "VisionMate: Firebase environment variables are missing or incomplete. " +
        "Copy .env.example to .env in the project root and fill in your Firebase Web App config, then restart the Flask server."
    );
}

// initializeApp requires *some* object even when misconfigured — this keeps the
// rest of the app from throwing a hard exception on load so the UI can still
// render the setup notice instead of a blank page.
const app = initializeApp(firebaseConfig || { apiKey: "missing", projectId: "missing" });
export const auth = getAuth(app);
export const db = getFirestore(app);

/**
 * Universal telemetry data logger to push scanner entries to Cloud Firestore.
 * Everything writes to the single "activity-logs" collection so the
 * Activity Logs page (which reads from this same collection) actually
 * shows every event — sign-ins, scans, SOS alerts, all of it.
 */
export async function logAssistantData(moduleType, summary, extra = {}) {
    if (!firebaseIsConfigured || !auth.currentUser) return;
    try {
        await addDoc(collection(db, "activity-logs"), {
            userId: auth.currentUser.uid,
            userEmail: auth.currentUser.email,
            type: moduleType,
            summary: summary,
            data: extra,
            timestamp: serverTimestamp()
        });
    } catch (error) {
        console.error("Firestore submission error:", error);
    }
}