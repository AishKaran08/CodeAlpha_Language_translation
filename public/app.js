(() => {
  "use strict";

  const STORAGE = {
    theme: "lingoflow-theme",
    history: "lingoflow-history",
    favorites: "lingoflow-favorites"
  };
  const MAX_HISTORY = 50;
  const FALLBACK_LANGUAGES = [{ code: "auto", name: "Auto-detect" }];
  const SPEECH_LOCALES = {
    en: "en-US", hi: "hi-IN", ta: "ta-IN", te: "te-IN", ml: "ml-IN",
    kn: "kn-IN", bn: "bn-IN", mr: "mr-IN", gu: "gu-IN", pa: "pa-IN",
    ur: "ur-PK", ar: "ar-SA", fr: "fr-FR", de: "de-DE", es: "es-ES",
    ja: "ja-JP", zh: "zh-CN", ko: "ko-KR", ru: "ru-RU"
  };

  const elements = {
    source: document.querySelector("#source-text"),
    output: document.querySelector("#translated-text"),
    translate: document.querySelector("#translate-button"),
    clear: document.querySelector("#clear-button"),
    swap: document.querySelector("#swap-button"),
    copy: document.querySelector("#copy-button"),
    favorite: document.querySelector("#favorite-button"),
    sourceSpeak: document.querySelector("#source-speak"),
    targetSpeak: document.querySelector("#target-speak"),
    sourceCount: document.querySelector("#source-count"),
    targetCount: document.querySelector("#target-count"),
    status: document.querySelector("#status-message"),
    theme: document.querySelector("#theme-toggle"),
    fileInput: document.querySelector("#file-input"),
    upload: document.querySelector("#upload-button"),
    history: document.querySelector("#history-list"),
    favorites: document.querySelector("#favorites-list"),
    historyTotal: document.querySelector("#history-total"),
    favoritesTotal: document.querySelector("#favorites-total"),
    archiveEmpty: document.querySelector("#archive-empty"),
    glossarySearch: document.querySelector("#glossary-search"),
    glossaryEmpty: document.querySelector("#glossary-empty"),
    toastRegion: document.querySelector("#toast-region")
  };

  const languagePickers = {
    source: { root: document.querySelector('[data-picker="source"]'), code: "auto" },
    target: { root: document.querySelector('[data-picker="target"]'), code: "fr" }
  };
  let languages = [];
  let historyEntries = readStorage(STORAGE.history, []);
  let favorites = readStorage(STORAGE.favorites, []);
  let currentTranslation = null;
  let toastTimer;

  function readStorage(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      if (value === null) return fallback;
      const parsed = JSON.parse(value);
      return Array.isArray(fallback) && !Array.isArray(parsed) ? fallback : parsed;
    } catch (error) {
      console.warn(`Could not read ${key} from local storage.`, error);
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error(`Could not save ${key} to local storage.`, error);
      showToast("Your browser could not save this item locally.", true);
      return false;
    }
  }

  function showToast(message, isError = false) {
    const toast = document.createElement("div");
    toast.className = `toast${isError ? " is-error" : ""}`;
    toast.textContent = message;
    elements.toastRegion.append(toast);
    window.setTimeout(() => toast.remove(), 3600);
  }

  function showStatus(message, kind = "success") {
    elements.status.textContent = message;
    elements.status.className = `status-message is-${kind}`;
    elements.status.hidden = false;
  }

  function clearStatus() {
    elements.status.hidden = true;
    elements.status.textContent = "";
    elements.status.className = "status-message";
  }

  function languageName(code) {
    if (code === "auto") return "Auto-detect";
    return languages.find(language => language.code === code)?.name || code;
  }

  function createLanguageOptions() {
    for (const [kind, picker] of Object.entries(languagePickers)) {
      const optionsContainer = picker.root.querySelector(".language-options");
      const availableLanguages = kind === "source"
        ? [FALLBACK_LANGUAGES[0], ...languages.filter(language => language.code !== "auto")]
        : languages.filter(language => language.code !== "auto");
      optionsContainer.replaceChildren();

      availableLanguages.forEach(language => {
        const option = document.createElement("button");
        option.type = "button";
        option.className = "language-option";
        option.dataset.code = language.code;
        option.setAttribute("role", "option");
        option.setAttribute("aria-selected", String(language.code === picker.code));
        option.textContent = language.name;
        option.addEventListener("click", () => selectLanguage(kind, language.code));
        optionsContainer.append(option);
      });
      updateLanguageLabel(kind);
    }
  }

  function updateLanguageLabel(kind) {
    const picker = languagePickers[kind];
    picker.root.querySelector(".selected-language").textContent = languageName(picker.code);
    picker.root.querySelectorAll(".language-option").forEach(option => {
      option.setAttribute("aria-selected", String(option.dataset.code === picker.code));
    });
  }

  function selectLanguage(kind, code) {
    languagePickers[kind].code = code;
    updateLanguageLabel(kind);
    closeLanguagePickers();
    clearStatus();
  }

  function closeLanguagePickers(except) {
    Object.values(languagePickers).forEach(({ root }) => {
      if (root === except) return;
      root.querySelector(".language-trigger").setAttribute("aria-expanded", "false");
      root.querySelector(".language-menu").hidden = true;
    });
  }

  async function loadLanguages() {
    try {
      const response = await fetch("/api/languages");
      if (!response.ok) throw new Error(`Language list request failed (${response.status}).`);
      const data = await response.json();
      if (!data.success || !Array.isArray(data.languages) || data.languages.length === 0) {
        throw new Error("The language list was not available.");
      }
      languages = data.languages.filter(item => item && typeof item.code === "string" && typeof item.name === "string");
      if (!languages.some(language => language.code === languagePickers.target.code)) {
        languagePickers.target.code = languages[0]?.code || "";
      }
      createLanguageOptions();
    } catch (error) {
      console.error("Could not load supported languages.", error);
      Object.values(languagePickers).forEach(({ root }) => {
        root.querySelector(".selected-language").textContent = "Languages unavailable";
      });
      showStatus("The language list could not be loaded. Check your connection and refresh to try again.", "error");
    }
  }

  function updateCounters() {
    elements.sourceCount.textContent = `${elements.source.value.length} / 5000`;
    const outputLength = elements.output.classList.contains("has-translation")
      ? elements.output.textContent.length
      : 0;
    elements.targetCount.textContent = `${outputLength} characters`;
  }

  function setOutput(text, hasTranslation = Boolean(text)) {
    elements.output.textContent = text || "Your translation will appear here, ready for its next journey.";
    elements.output.classList.toggle("has-translation", hasTranslation);
    updateCounters();
  }

  function updateFavoriteButton() {
    const isSaved = Boolean(currentTranslation && favorites.some(entry => entry.id === currentTranslation.id));
    elements.favorite.classList.toggle("is-saved", isSaved);
    elements.favorite.setAttribute("aria-pressed", String(isSaved));
    elements.favorite.querySelector("span").textContent = isSaved ? "Saved" : "Save";
    elements.favorite.title = isSaved ? "Remove from favourites" : "Save to favourites";
  }

  function setBusy(isBusy) {
    elements.translate.disabled = isBusy;
    elements.translate.classList.toggle("is-loading", isBusy);
    elements.translate.querySelector(".button-label").textContent = isBusy ? "Finding the right words…" : "Translate this passage";
    elements.translate.setAttribute("aria-busy", String(isBusy));
  }

  async function translate() {
    const text = elements.source.value.trim();
    clearStatus();
    if (!text) {
      showStatus("Add a word or passage to the source column first.", "error");
      elements.source.focus();
      return;
    }
    if (text.length > 5000) {
      showStatus("This press can carry up to 5,000 characters at a time.", "error");
      return;
    }
    if (!languagePickers.target.code) {
      showStatus("Choose a destination language before translating.", "error");
      return;
    }
    if (!navigator.onLine) {
      showStatus("You appear to be offline. Reconnect to send this passage for translation.", "error");
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          sourceLang: languagePickers.source.code,
          targetLang: languagePickers.target.code
        })
      });
      const result = await response.json();
      if (!response.ok || !result.success || typeof result.translatedText !== "string") {
        throw new Error(result.error || `The translation could not be completed (${response.status}).`);
      }

      setOutput(result.translatedText, true);
      const entry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        sourceText: text,
        translatedText: result.translatedText,
        sourceLang: languagePickers.source.code,
        targetLang: languagePickers.target.code,
        detectedSource: result.detectedSource || languagePickers.source.code,
        provider: result.provider || "Translation service",
        createdAt: new Date().toISOString()
      };
      currentTranslation = entry;
      historyEntries = [entry, ...historyEntries].slice(0, MAX_HISTORY);
      writeStorage(STORAGE.history, historyEntries);
      updateFavoriteButton();
      renderArchives();
    } catch (error) {
      console.error("Translation request failed.", error);
      if (!navigator.onLine || error instanceof TypeError) {
        showStatus("The translation service could not be reached. Check your connection and try again.", "error");
      } else {
        showStatus(error.message || "The translation could not be completed. Please try again.", "error");
      }
    } finally {
      setBusy(false);
    }
  }

  function clearTranslation() {
    elements.source.value = "";
    setOutput("", false);
    currentTranslation = null;
    updateFavoriteButton();
    clearStatus();
    updateCounters();
    elements.source.focus();
  }

  function swapLanguages() {
    const sourceCode = languagePickers.source.code;
    const targetCode = languagePickers.target.code;
    if (sourceCode === "auto") {
      showToast("Translate first to detect the source language, or choose it from the list.", true);
      return;
    }
    selectLanguage("source", targetCode);
    selectLanguage("target", sourceCode);
    const sourceText = elements.source.value;
    const targetText = elements.output.classList.contains("has-translation") ? elements.output.textContent : "";
    if (targetText) {
      elements.source.value = targetText;
      setOutput(sourceText, true);
      currentTranslation = null;
      updateFavoriteButton();
    }
    updateCounters();
  }

  async function copyTranslation() {
    if (!elements.output.classList.contains("has-translation")) {
      showToast("There is no translated passage to copy yet.", true);
      return;
    }
    try {
      await navigator.clipboard.writeText(elements.output.textContent);
      showToast("Copied to your clipboard.");
    } catch (error) {
      console.error("Clipboard access failed.", error);
      showToast("Clipboard access is unavailable here. Select the translation and copy it manually.", true);
    }
  }

  function toggleFavorite() {
    if (!currentTranslation) {
      showToast("Translate a passage before saving it to your favourites.", true);
      return;
    }
    const existingIndex = favorites.findIndex(entry => entry.id === currentTranslation.id);
    if (existingIndex >= 0) {
      favorites = favorites.filter(entry => entry.id !== currentTranslation.id);
      showToast("Removed from your favourites.");
    } else {
      favorites = [currentTranslation, ...favorites];
      showToast("Saved to your favourites.");
    }
    writeStorage(STORAGE.favorites, favorites);
    updateFavoriteButton();
    renderArchives();
  }

  function speak(text, languageCode) {
    if (!text.trim()) {
      showToast("There is no text here to listen to yet.", true);
      return;
    }
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
      showToast("Speech playback is not supported by this browser.", true);
      return;
    }
    const locale = SPEECH_LOCALES[languageCode] || languageCode;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = locale;
    const voices = window.speechSynthesis.getVoices();
    const matchingVoice = voices.find(voice => voice.lang.toLowerCase() === locale.toLowerCase())
      || voices.find(voice => voice.lang.toLowerCase().startsWith(`${languageCode.toLowerCase()}-`));
    if (matchingVoice) {
      utterance.voice = matchingVoice;
    } else if (voices.length > 0) {
      showToast(`No ${languageName(languageCode)} voice is installed; your browser's default voice will be used.`);
    }
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }

  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    elements.theme.setAttribute("aria-label", theme === "dark" ? "Switch to light theme" : "Switch to dark theme");
    elements.theme.querySelector(".theme-label").textContent = theme === "dark" ? "Daylight" : "Night ink";
    document.querySelector('meta[name="theme-color"]').content = theme === "dark" ? "#211f1b" : "#f3eddf";
  }

  function setThemeFromStorage() {
    const savedTheme = readStorage(STORAGE.theme, "");
    setTheme(savedTheme === "dark" ? "dark" : "light");
  }

  function formatDate(value) {
    return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
  }

  function createArchiveEntry(entry, isFavorite) {
    const article = document.createElement("article");
    article.className = "archive-entry";

    const metadata = document.createElement("div");
    metadata.className = "archive-entry-top";
    const date = document.createElement("span");
    date.textContent = formatDate(entry.createdAt);
    const arrow = document.createElement("span");
    arrow.className = "archive-arrow";
    arrow.textContent = "→";
    const route = document.createElement("span");
    route.textContent = `${languageName(entry.sourceLang)} → ${languageName(entry.targetLang)}`;
    metadata.append(date, arrow, route);

    const source = document.createElement("p");
    source.textContent = entry.sourceText;
    const output = document.createElement("p");
    output.className = "archive-output";
    output.textContent = entry.translatedText;

    const actions = document.createElement("div");
    actions.className = "archive-entry-actions";
    const reuse = document.createElement("button");
    reuse.type = "button";
    reuse.textContent = "Reuse this passage";
    reuse.addEventListener("click", () => reuseEntry(entry));
    actions.append(reuse);
    if (isFavorite) {
      const removeFavorite = document.createElement("button");
      removeFavorite.type = "button";
      removeFavorite.textContent = "Remove favourite";
      removeFavorite.addEventListener("click", () => removeFavoriteEntry(entry.id));
      actions.append(removeFavorite);
    }

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "archive-delete";
    remove.setAttribute("aria-label", "Remove this translation from the archive");
    remove.title = "Remove from archive";
    remove.textContent = "×";
    remove.addEventListener("click", () => removeHistoryEntry(entry.id));
    article.append(metadata, source, output, actions, remove);
    return article;
  }

  function renderArchives() {
    elements.history.replaceChildren();
    elements.favorites.replaceChildren();
    historyEntries.forEach(entry => elements.history.append(createArchiveEntry(entry, false)));
    favorites.forEach(entry => elements.favorites.append(createArchiveEntry(entry, true)));
    elements.historyTotal.textContent = String(historyEntries.length);
    elements.favoritesTotal.textContent = String(favorites.length);
    const activeList = elements.history.hidden ? elements.favorites : elements.history;
    elements.archiveEmpty.hidden = activeList.children.length > 0;
    elements.archiveEmpty.textContent = activeList === elements.history
      ? "Your archive is waiting for its first entry. Translate something, then return to find it here."
      : "No favourites yet. Save a translation you would like to keep close.";
    updateFavoriteButton();
  }

  function reuseEntry(entry) {
    elements.source.value = entry.sourceText;
    selectLanguage("source", entry.sourceLang);
    selectLanguage("target", entry.targetLang);
    setOutput(entry.translatedText, true);
    currentTranslation = entry;
    updateCounters();
    updateFavoriteButton();
    clearStatus();
    document.querySelector("#translate").scrollIntoView({ behavior: "smooth" });
    elements.source.focus({ preventScroll: true });
    showToast("Passage returned to the translation desk.");
  }

  function removeHistoryEntry(id) {
    historyEntries = historyEntries.filter(entry => entry.id !== id);
    writeStorage(STORAGE.history, historyEntries);
    renderArchives();
    showToast("Removed from your archive.");
  }

  function removeFavoriteEntry(id) {
    favorites = favorites.filter(entry => entry.id !== id);
    writeStorage(STORAGE.favorites, favorites);
    renderArchives();
    showToast("Removed from your favourites.");
  }

  function setupArchiveTabs() {
    const tabs = [
      { button: document.querySelector("#history-tab"), panel: elements.history },
      { button: document.querySelector("#favorites-tab"), panel: elements.favorites }
    ];
    tabs.forEach(({ button }) => {
      button.addEventListener("click", () => {
        tabs.forEach(tab => {
          const active = tab.button === button;
          tab.button.classList.toggle("is-active", active);
          tab.button.setAttribute("aria-selected", String(active));
          tab.panel.hidden = !active;
        });
        renderArchives();
      });
    });
  }

  function setupGlossarySearch() {
    const entries = [...document.querySelectorAll(".glossary-entry")];
    elements.glossarySearch.addEventListener("input", () => {
      const query = elements.glossarySearch.value.trim().toLocaleLowerCase();
      let visible = 0;
      entries.forEach(entry => {
        const matches = !query || `${entry.dataset.search} ${entry.textContent}`.toLocaleLowerCase().includes(query);
        entry.hidden = !matches;
        if (matches) visible += 1;
      });
      elements.glossaryEmpty.hidden = visible > 0;
    });
  }

  function setupScrollEffects() {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    document.querySelectorAll(".reveal").forEach(section => revealObserver.observe(section));

    const navLinks = [...document.querySelectorAll(".site-nav a")];
    const sectionObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        navLinks.forEach(link => link.classList.toggle("nav-active", link.hash === `#${entry.target.id}`));
      });
    }, { rootMargin: "-25% 0px -65% 0px" });
    navLinks.forEach(link => {
      const section = document.querySelector(link.hash);
      if (section) sectionObserver.observe(section);
    });
  }

  function setupEvents() {
    Object.values(languagePickers).forEach(({ root }) => {
      const trigger = root.querySelector(".language-trigger");
      const menu = root.querySelector(".language-menu");
      const search = root.querySelector(".language-search");
      trigger.addEventListener("click", () => {
        const isOpen = trigger.getAttribute("aria-expanded") === "true";
        closeLanguagePickers(root);
        trigger.setAttribute("aria-expanded", String(!isOpen));
        menu.hidden = isOpen;
        if (!isOpen) {
          search.value = "";
          root.querySelectorAll(".language-option").forEach(option => { option.hidden = false; });
          window.setTimeout(() => search.focus(), 0);
        }
      });
      search.addEventListener("input", () => {
        const query = search.value.trim().toLocaleLowerCase();
        root.querySelectorAll(".language-option").forEach(option => {
          option.hidden = !option.textContent.toLocaleLowerCase().includes(query);
        });
      });
      search.addEventListener("keydown", event => {
        if (event.key === "Escape") {
          closeLanguagePickers();
          trigger.focus();
        }
      });
    });

    document.addEventListener("click", event => {
      if (!event.target.closest(".language-picker")) closeLanguagePickers();
    });
    elements.source.addEventListener("input", updateCounters);
    elements.translate.addEventListener("click", translate);
    elements.clear.addEventListener("click", clearTranslation);
    elements.swap.addEventListener("click", swapLanguages);
    elements.copy.addEventListener("click", copyTranslation);
    elements.favorite.addEventListener("click", toggleFavorite);
    elements.sourceSpeak.addEventListener("click", () => speak(elements.source.value, languagePickers.source.code));
    elements.targetSpeak.addEventListener("click", () => speak(
      elements.output.classList.contains("has-translation") ? elements.output.textContent : "",
      languagePickers.target.code
    ));
    elements.theme.addEventListener("click", () => {
      const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      setTheme(theme);
      writeStorage(STORAGE.theme, theme);
    });
    elements.upload.addEventListener("click", () => elements.fileInput.click());
    elements.fileInput.addEventListener("change", async () => {
      const file = elements.fileInput.files?.[0];
      if (!file) return;
      if (!file.name.toLocaleLowerCase().endsWith(".txt") && file.type !== "text/plain") {
        showToast("Please choose a plain-text .txt document.", true);
        elements.fileInput.value = "";
        return;
      }
      try {
        const contents = await file.text();
        if (contents.length > 5000) {
          showToast("This document is longer than the 5,000-character limit.", true);
          return;
        }
        elements.source.value = contents;
        setOutput("", false);
        currentTranslation = null;
        updateFavoriteButton();
        updateCounters();
        clearStatus();
        showToast(`${file.name} opened at the translation desk.`);
      } catch (error) {
        console.error("Could not read the selected text file.", error);
        showToast("This text file could not be opened.", true);
      } finally {
        elements.fileInput.value = "";
      }
    });
    document.addEventListener("keydown", event => {
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        event.preventDefault();
        translate();
      }
    });
    window.addEventListener("offline", () => showStatus("You are offline. Translation requires a connection, but your local archive remains available.", "error"));
    window.addEventListener("online", () => {
      if (!elements.status.hidden && elements.status.classList.contains("is-error")) clearStatus();
      showToast("Connection restored.");
    });
  }

  function setEditionDate() {
    const formatted = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(new Date());
    document.querySelector("#edition-date").textContent = formatted.toUpperCase();
  }

  setThemeFromStorage();
  setEditionDate();
  updateCounters();
  setupEvents();
  setupArchiveTabs();
  setupGlossarySearch();
  setupScrollEffects();
  renderArchives();
  loadLanguages();
})();
