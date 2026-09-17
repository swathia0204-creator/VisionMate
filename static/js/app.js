// js/app.js
import { auth, db, firebaseIsConfigured, logAssistantData } from './firebase-config.js';
import {
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { doc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// Universal Audio Synthesizer Engine
export function speakText(message) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(message);
    window.speechSynthesis.speak(utterance);
}

// DOM Target Element Mappings
const authPanel = document.getElementById('authPanel');
const appPanel = document.getElementById('appPanel');
const authFormTitle = document.getElementById('authFormTitle');
const authFormSubtitle = document.getElementById('authFormSubtitle');
const authStatus = document.getElementById('authStatus');
const setupNotice = document.getElementById('setupNotice');
const submitAuthBtn = document.getElementById('submitAuthBtn');
const switchAuthModeBtn = document.getElementById('switchAuthModeBtn');
const toggleInstructionText = document.getElementById('toggleInstructionText');
const logoutBtn = document.getElementById('logoutBtn');

// Page Operational Configuration Variables: 'login' or 'register'
let currentAuthMode = 'login';

// If the server has no Firebase credentials, surface that clearly instead of
// letting every sign-in/register attempt fail with a vague network error.
if (!firebaseIsConfigured && setupNotice) {
    setupNotice.classList.add('visible');
}

function setStatus(message, isError = true) {
    if (!authStatus) return;
    authStatus.innerText = message || "";
    authStatus.style.color = isError ? "var(--danger)" : "var(--accent-2)";
}

// Form Navigation Toggler Execution Logic Loop
if (switchAuthModeBtn) {
    switchAuthModeBtn.addEventListener('click', () => {
        setStatus("");
        if (currentAuthMode === 'login') {
            currentAuthMode = 'register';
            authFormTitle.innerText = "Create your account";
            if (authFormSubtitle) authFormSubtitle.innerText = "Set a password to get started with VisionMate.";
            submitAuthBtn.innerText = "Create account";
            toggleInstructionText.innerText = "Already registered?";
            switchAuthModeBtn.innerText = "Sign in here";
            speakText("Registration interface active. Enter an email address and choose a password to create your account.");
        } else {
            currentAuthMode = 'login';
            authFormTitle.innerText = "Sign in";
            if (authFormSubtitle) authFormSubtitle.innerText = "Your voice-guided companion for the world around you.";
            submitAuthBtn.innerText = "Sign in";
            toggleInstructionText.innerText = "Don't have an account?";
            switchAuthModeBtn.innerText = "Register here";
            speakText("Sign in interface active. Enter your registered email address and security password.");
        }
    });
}

// Universal Submit Routing Handler Architecture Pipeline
if (submitAuthBtn) {
    submitAuthBtn.addEventListener('click', async () => {
        setStatus("");

        if (!firebaseIsConfigured) {
            const msg = "Firebase isn't configured on the server yet — see the setup notice below.";
            setStatus(msg);
            speakText("This app is not yet connected to Firebase. The site administrator needs to add credentials to the environment file.");
            return;
        }

        const email = document.getElementById('userEmail').value.trim();
        const pass = document.getElementById('userPassword').value;

        if (!email || !pass) {
            setStatus("Enter both an email address and a password.");
            speakText("Form complete error. Please populate both parameters completely.");
            return;
        }

        if (pass.length < 6) {
            setStatus("Passwords must be at least 6 characters.");
            speakText("Password requirement standard error. Passwords must contain at least six alphanumeric entries.");
            return;
        }

        try {
            if (currentAuthMode === 'login') {
                speakText("Authorizing credentials...");
                await signInWithEmailAndPassword(auth, email, pass);
            } else {
                speakText("Processing account configuration structures...");
                const credentialPayload = await createUserWithEmailAndPassword(auth, email, pass);
                const newUser = credentialPayload.user;

                // Provision a dedicated user profile archive layout block inside Firestore.
                // This is wrapped separately so a failure here (e.g. a Firestore rules or
                // data issue) is reported as a profile-save problem, not a sign-in problem —
                // the account itself has already been created successfully by this point.
                try {
                    await setDoc(doc(db, "users_profiles", newUser.uid), {
                        email: newUser.email,
                        accountCreated: serverTimestamp(),
                        preferences: { voiceSpeed: 1.0, voicePitch: 1.0 }
                    });
                } catch (profileError) {
                    console.error("Profile save fault (account WAS created):", profileError.code, profileError.message);
                    const msg = "Your account was created, but saving your profile failed. You can still sign in.";
                    setStatus(msg);
                    speakText(msg);
                    return;
                }

                speakText("Account successfully registered.");
            }
        } catch (error) {
            // Log the real Firebase error code — this is what actually tells you
            // what's wrong (bad config, project mismatch, disabled sign-in method, etc.)
            console.error("Authentication process execution fault:", error.code, error.message);

            // Helpful, code-specific errors — both spoken and shown on screen
            const code = error.code || "";
            let readable;

            if (code === 'auth/email-already-in-use') {
                readable = "That email is already registered. Try signing in instead.";
            } else if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
                readable = "Incorrect email or password.";
            } else if (code === 'auth/invalid-email') {
                readable = "That email address doesn't look valid.";
            } else if (code === 'auth/weak-password') {
                readable = "Choose a stronger password (at least 6 characters).";
            } else if (code === 'auth/configuration-not-found' || code === 'auth/invalid-api-key' || code === 'auth/api-key-not-valid') {
                readable = "Firebase project configuration is invalid. Double-check the values in your .env file against the Firebase Console.";
            } else if (code === 'auth/operation-not-allowed') {
                readable = "Email/Password sign-in isn't enabled for this Firebase project. Enable it in Firebase Console → Authentication → Sign-in method.";
            } else if (code === 'auth/network-request-failed') {
                readable = "Network request failed. Check your internet connection and that Firebase isn't blocked by a firewall or ad blocker.";
            } else if (code === 'auth/too-many-requests') {
                readable = "Too many attempts. Wait a moment and try again.";
            } else {
                readable = `Sign-in failed (${code || 'unknown error'}). Open the browser console for details.`;
            }

            setStatus(readable);
            speakText(readable);
        }
    });
}

// Handle Logout Processes
if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
        try {
            await logAssistantData("SYSTEM", "User signed out", { context: "Explicit exit execution action" });
            await signOut(auth);
        } catch (error) {
            console.error("Signout Failure: ", error);
        }
    });
}

// Observe Global Authentication Ecosystem Status
onAuthStateChanged(auth, (user) => {
    if (user) {
        authPanel.style.display = 'none';
        appPanel.style.display = 'grid';
        speakText("Access authorized. Main command hub matrix active. Cycle blocks using target direction inputs.");
        logAssistantData("SYSTEM", "User signed in", { userUid: user.uid });
    } else {
        appPanel.style.display = 'none';
        authPanel.style.display = 'flex';
        // Only prompt input vocals explicitly if app loads initial parameters cleanly
        if (document.getElementById('userEmail').value === "") {
            speakText("Welcome to VisionMate. Please sign in, or choose the register link to create a new profile.");
        }
    }
});