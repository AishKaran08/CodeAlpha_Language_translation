
const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

// Supported languages
const languages = [
  { code: "af", name: "Afrikaans" },
  { code: "ar", name: "Arabic" },
  { code: "as", name: "Assamese" },
  { code: "az", name: "Azerbaijani" },
  { code: "bn", name: "Bengali" },
  { code: "brx", name: "Bodo" },
  { code: "zh", name: "Chinese" },
  { code: "cs", name: "Czech" },
  { code: "da", name: "Danish" },
  { code: "doi", name: "Dogri" },
  { code: "nl", name: "Dutch" },
  { code: "en", name: "English" },
  { code: "fr", name: "French" },
  { code: "de", name: "German" },
  { code: "el", name: "Greek" },
  { code: "gu", name: "Gujarati" },
  { code: "he", name: "Hebrew" },
  { code: "hi", name: "Hindi" },
  { code: "id", name: "Indonesian" },
  { code: "ja", name: "Japanese" },
  { code: "kn", name: "Kannada" },
  { code: "ks", name: "Kashmiri" },
  { code: "kok", name: "Konkani" },
  { code: "ko", name: "Korean" },
  { code: "mai", name: "Maithili" },
  { code: "ms", name: "Malay" },
  { code: "ml", name: "Malayalam" },
  { code: "mni", name: "Manipuri (Meitei)" },
  { code: "mr", name: "Marathi" },
  { code: "ne", name: "Nepali" },
  { code: "or", name: "Odia" },
  { code: "pa", name: "Punjabi" },
  { code: "ru", name: "Russian" },
  { code: "sa", name: "Sanskrit" },
  { code: "sat", name: "Santali" },
  { code: "sd", name: "Sindhi" },
  { code: "es", name: "Spanish" },
  { code: "ta", name: "Tamil" },
  { code: "te", name: "Telugu" },
  { code: "th", name: "Thai" },
  { code: "ur", name: "Urdu" }
];

// Get supported languages
app.get("/api/languages", (req, res) => {
  res.json({ success: true, languages });
});

// Google Chrome translation
async function googleChrome(text, source, target) {
  const url =
    `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=${source}&tl=${target}&q=${encodeURIComponent(text)}`;

  const response = await fetch(url);

  if (!response.ok) throw new Error("Chrome translation failed");

  const data = await response.json();
  const translatedText = Array.isArray(data[0])
    ? data[0][0]
    : data[0];

  if (!translatedText) throw new Error("Empty translation");

  return {
    translatedText,
    detectedSource: source === "auto" ? "unknown" : source,
    provider: "Google Chrome"
  };
}

// Google GTX translation
async function googleGTX(text, source, target) {
  const url =
    `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${source}&tl=${target}&dt=t&q=${encodeURIComponent(text)}`;

  const response = await fetch(url);

  if (!response.ok) throw new Error("GTX translation failed");

  const data = await response.json();

  if (!Array.isArray(data[0])) {
    throw new Error("Invalid GTX response");
  }

  const translatedText = data[0]
    .map(part => part[0] || "")
    .join("");

  if (!translatedText) throw new Error("Empty translation");

  return {
    translatedText,
    detectedSource: data[2] || (source === "auto" ? "unknown" : source),
    provider: "Google GTX"
  };
}

// MyMemory translation
async function myMemory(text, source, target) {
  const lang = source === "auto" ? "autodetect" : source;

  const url =
    `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${lang}|${target}`;

  const response = await fetch(url);

  if (!response.ok) throw new Error("MyMemory request failed");

  const data = await response.json();

  if (Number(data.responseStatus) !== 200) {
    throw new Error(data.responseDetails || "MyMemory failed");
  }

  const translatedText = data.responseData?.translatedText;

  if (!translatedText) throw new Error("Empty MyMemory translation");

  return {
    translatedText,
    detectedSource: data.responseData?.detectedLanguage || source,
    provider: "MyMemory"
  };
}

// Translation manager with automatic fallback
async function translateText(text, source, target) {
  const engines = [googleChrome, googleGTX, myMemory];
  const errors = [];

  for (const engine of engines) {
    try {
      return await engine(text, source, target);
    } catch (error) {
      console.warn(`${engine.name} failed:`, error.message);
      errors.push(error.message);
    }
  }

  throw new Error("All translation services are currently unavailable.");
}

// Translation API
app.post("/api/translate", async (req, res) => {
  try {
    const { text, sourceLang = "auto", targetLang } = req.body;

    if (typeof text !== "string" || !text.trim()) {
      return res.status(400).json({
        success: false,
        error: "Please enter text to translate."
      });
    }

    if (!targetLang || typeof targetLang !== "string") {
      return res.status(400).json({
        success: false,
        error: "Please select a target language."
      });
    }

    if (text.length > 5000) {
      return res.status(400).json({
        success: false,
        error: "Maximum text length is 5000 characters."
      });
    }

    const result = await translateText(
      text.trim(),
      sourceLang,
      targetLang
    );

    res.json({
      success: true,
      ...result
    });

  } catch (error) {
    console.error("Translation error:", error.message);

    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Start server
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`LingoFlow running at http://localhost:${PORT}`);
  });
}

module.exports = app;
