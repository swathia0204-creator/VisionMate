# VisionMate

VisionMate is an assistive web application designed to help visually impaired users interact with their surroundings through features like object detection, color recognition, currency identification, text reading, and emergency assistance.

## Features

- **Object Detection** — Identify objects in real time via camera input
- **Color Recognition** — Detect and announce colors
- **Currency Detection** — Recognize currency notes/coins
- **Text Reader** — Read out text captured from images (OCR)
- **Voice Assistant** — Hands-free voice-guided interaction
- **Emergency Alerts** — Quick access to emergency contacts/alerts
- **Settings & Logs** — User preferences and activity history

## Tech Stack

- **Backend:** Python (Flask)
- **Frontend:** HTML, CSS, JavaScript
- **Auth/Database:** Firebase
- **Environment Management:** python-dotenv

## Project Structure

```
vsmt/
├── static/
│   ├── css/
│   └── js/
│       ├── app.js
│       ├── firebase-config.js
│       └── object-vision.js
├── templates/
│   ├── assistant.html
│   ├── colors.html
│   ├── currency.html
│   ├── emergency.html
│   ├── index.html
│   ├── logs.html
│   ├── object.html
│   ├── reader.html
│   └── settings.html
├── venv/
├── .env                # not committed
├── .env.example        # committed template
├── .gitignore
├── app.py
└── requirements.txt
```

## Getting Started

### Prerequisites

- Python 3.x installed
- A Firebase project set up (for auth/config)

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/swathia0204-creator/visionmate.git
   cd visionmate
   ```

2. Create and activate a virtual environment:
   ```bash
   python -m venv venv
   venv\Scripts\activate      # Windows
   source venv/bin/activate   # macOS/Linux
   ```

3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

4. Set up environment variables:
   ```bash
   cp .env.example .env
   ```
   Then open `.env` and fill in your actual Firebase credentials and API keys.

5. Run the application:
   ```bash
   python app.py
   ```

6. Open your browser at `http://localhost:5000`

## Environment Variables

See [`.env.example`](.env.example) for the full list of required variables. Key ones include:

| Variable | Description |
|---|---|
| `SECRET_KEY` | Flask session secret |
| `FIREBASE_API_KEY` | Firebase project API key |
| `FIREBASE_PROJECT_ID` | Firebase project ID |
| `OBJECT_DETECTION_API_KEY` | API key for object detection service |
| `EMERGENCY_CONTACT_NUMBER` | Default emergency contact |

⚠️ **Never commit your `.env` file.** It's already listed in `.gitignore` — only `.env.example` (with placeholder values) should be tracked in git.

## Contributing

1. Fork the repo
2. Create a feature branch (`git checkout -b feature/your-feature`)
3. Commit your changes
4. Push and open a pull request

## License

Add your chosen license here (e.g., MIT).
