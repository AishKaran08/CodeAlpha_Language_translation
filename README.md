# 🌍 LingoFlow — Let Language Travel

**A Universal Language Translation Tool**

LingoFlow is a web-based language translation application designed to make communication across languages easier. It provides a simple, elegant and responsive interface with multiple translation options, language selection, translation history and text-to-speech support.

Built with a vintage editorial-inspired design, LingoFlow combines functionality with a unique user experience.

## ✨ Features

- **41 Languages Supported** — Translate between Indian and international languages through a unified language selector.
- **Instant Translation** — Translate text using the integrated translation engine.
- **Multiple Translation Engines** — Uses a fallback mechanism to attempt translation through multiple providers.
- **Text-to-Speech** — Listen to translated text using your browser's speech synthesis support.
- **Copy Translation** — Copy translated text with one click.
- **Language Swap** — Quickly switch source and target languages.
- **Translation History** — Save and revisit previous translations.
- **Favorites** — Save important translations for quick access.
- **Dark & Light Themes** — Switch between two visual themes.
- **Text File Upload** — Upload `.txt` files for translation.
- **Responsive Design** — Accessible across desktop, tablet and mobile devices.

## 🌐 Supported Languages

LingoFlow supports the following 41 languages:

Afrikaans, Arabic, Assamese, Azerbaijani, Bengali, Bodo, Chinese, Czech, Danish, Dogri, Dutch, English, French, German, Greek, Gujarati, Hebrew, Hindi, Indonesian, Japanese, Kannada, Kashmiri, Konkani, Korean, Maithili, Malay, Malayalam, Manipuri (Meitei), Marathi, Nepali, Odia, Punjabi, Russian, Sanskrit, Santali, Sindhi, Spanish, Tamil, Telugu, Thai and Urdu.

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Application structure |
| CSS3 | Styling and responsive design |
| JavaScript | Frontend functionality |
| Node.js | Backend runtime |
| Express.js | Backend server and API routes |
| CORS | Cross-origin request handling |
| dotenv | Environment configuration |
| Web Speech API | Text-to-speech functionality |
| Local Storage | Theme, history and favorites persistence |

## ⚙️ Translation Engine

LingoFlow uses a multi-provider fallback approach:

1. Google Chrome Translation endpoint
2. Google GTX Translation endpoint
3. MyMemory Translation API

If one translation provider fails, the application attempts the next provider.

**Note:** These translation endpoints are not guaranteed official or permanent integrations. Availability, rate limits and supported languages may change. Translation quality and availability can vary.

No API keys or paid subscriptions are required in the current implementation.

## 🚀 Getting Started

Follow these steps to run LingoFlow locally.

### Prerequisites

- [Node.js](https://nodejs.org/)
- npm (included with Node.js)
- Git

### Installation

**1. Clone the repository**

```bash
git clone https://github.com/AishKaran08/Lingoflow.git
```

**2. Navigate to the project directory**

```bash
cd Lingoflow
```

**3. Install dependencies**

```bash
npm install
```

**4. Start the application**

```bash
npm start
```

**5. Open in your browser**

```text
http://localhost:3000
```

## 📁 Project Structure

```text
Lingoflow/
│
├── public/
│   ├── index.html
│   ├── style.css
│   └── app.js
│
├── server.js
├── package.json
├── package-lock.json
├── .gitignore
└── README.md
```

## 🔌 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/languages` | Retrieves the supported languages |
| POST | `/api/translate` | Translates the submitted text |

### Translation Request Example

```json
{
  "text": "Hello, how are you?",
  "targetLang": "ta"
}
```

The translation endpoint returns a JSON response containing the translation result or an error message.

## 🔊 Audio Support

LingoFlow uses the browser's built-in Speech Synthesis API to read translated text aloud.

Available voices depend on the voices installed or provided by the user's operating system and browser.

## 🔒 Privacy

- Translation history and favorites are stored locally in the browser.
- No user account or registration is required.
- No API keys are required in the current implementation.

Please note that text submitted for translation is sent to the configured external translation providers.

## 🎨 Design

LingoFlow features a vintage newspaper-inspired interface with:

- Parchment-inspired backgrounds
- Burgundy and antique gold accents
- Editorial typography
- Light and dark themes
- Responsive layouts

## 👩‍💻 Author

**Aishwarya K**

Designed & Developed by Aishwarya K

© 2026 All Rights Reserved.

---

**LingoFlow — Let Language Travel.** 🌍
