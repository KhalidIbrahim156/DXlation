<div align="center">
  <img src="./public/dxlation-wordmark.png" alt="DXlation logo" width="360" />
  <p><strong>Read English books with Arabic, one sentence at a time.</strong></p>
  <p>
    <a href="https://khalidibrahim156.github.io/DXlation/"><strong>Open the app</strong></a>
    ·
    <a href="https://github.com/KhalidIbrahim156/DXlation/actions/workflows/deploy.yml"><strong>Deployment status</strong></a>
  </p>
  <p>
    <img alt="React" src="https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white" />
    <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white" />
    <img alt="Vite" src="https://img.shields.io/badge/Vite-7-646cff?logo=vite&logoColor=white" />
    <img alt="PWA" src="https://img.shields.io/badge/Installable-PWA-6b45a1?logo=pwa&logoColor=white" />
    <img alt="GitHub Pages" src="https://img.shields.io/badge/Hosted-GitHub%20Pages-222?logo=github&logoColor=white" />
  </p>
</div>

> [!NOTE]
> **AI-assisted project:** AI tools assisted with implementation and documentation. DXlation is a personal, owner-directed project.

DXlation is a local-first PDF reading workspace. It extracts book text in the browser and displays English sentences with Arabic translations beneath them.

## 🧭 Contents

- [Highlights](#-highlights)
- [Run locally](#-run-locally)
- [Translation providers](#-translation-providers)
- [Books and reading](#-books-and-reading)
- [Study and accessibility tools](#-study-and-accessibility-tools)
- [Privacy, API keys, and costs](#-privacy-api-keys-and-costs)
- [Install on a phone](#-install-on-a-phone)
- [Production build](#-production-build)
- [Scope and limitations](#-scope-and-limitations)

## ✨ Highlights

| Area | What it does |
| --- | --- |
| PDF reading | Extracts text page by page, cleans common headers and hyphenation, and supports scanned pages with local English OCR. |
| English + Arabic | Shows sentence-by-sentence translations, with Modern Standard or Egyptian Arabic styles. |
| Personal library | Stores books, covers, notes, vocabulary, and reading progress in browser storage. |
| AI study | Translates pages, explains selected passages, summarizes pages, and answers reading questions using your chosen provider. |
| Learning tools | Includes word lookup, flashcards, quizzes, daily challenges, chapter navigation, speaking practice, and read aloud. |
| Installable PWA | Can be added to a phone’s Home Screen and keeps the app shell available offline after first load. |

## 🧰 Run locally

Use Node.js 22.18 or newer, or Node.js 24.

```sh
npm install
npm run dev
```

Open the URL printed by Vite. Choose **Browse files** or drop a PDF onto the upload area. Use **Previous** and **Next**, the left and right arrow keys, or enter a page number in the footer and press Enter.

## 🌐 Translation providers

Choose a **Translation provider** in the reader or under **Settings → AI translation provider**. Enter your own API key in the password field; it stays in memory for the current browser session and clears when you refresh. Select **Translate page** to start automatic translation. The current page and the next two pages are translated using the selected provider. **Stop auto-translation** cancels pending requests. **Translate again** requests a fresh translation. **English only** and **Show Arabic** switch the display. The sample document includes offline translations.

AI-generated Arabic is shown in ordinary unvocalized spelling, without tashkeel. Older cached page translations are refreshed once under the updated translation prompt.

Translations are saved in IndexedDB and reused when the same page text, provider and model are selected again. Keys are excluded from cache identifiers. Changing provider or model stops automatic requests until translation is started again. If IndexedDB is unavailable, the reader falls back to memory.

## 📚 Books and reading

Uploaded PDFs, extracted text and reading positions are saved locally in IndexedDB. Open **Book library** to resume or remove a book. The last opened book and page are restored on refresh. Identical PDFs are deduplicated by their contents. Removing a book leaves its shared translation cache entries intact.

Browser storage is specific to the browser and origin. Clearing site data also removes the library. If storage is blocked or full, the reader reports the failure and can still open the PDF for the current session.

### 🔊 Read aloud, explanations and notes

Use **Play page** to listen to the current page, or the speaker beside a sentence to hear it individually. Pause, resume, stop and adjust the speed in the reader. Playback uses the browser's available speech voices.

Select English text and choose **Explain context** to request an Arabic explanation of its meaning, expressions and grammar. The selected provider receives the passage and its surrounding context when available.

In the reader, select a passage and choose **Highlight / note**. Pick a color and optionally add a note. Open **Highlights & notes** to edit, remove or return to saved passages. Highlights and notes are stored in IndexedDB.

### 🔎 Search, practice and scanned books

Use **Search this book** to find passages and jump to their pages. Open a word and choose **Dictionary details** for an AI-generated contextual entry. **Vocabulary quiz** uses saved translations, and **Statistics** shows page visits, visible reading time, new words and completed quiz scores.

For scanned PDFs, choose **Run English OCR** after upload. For a saved book with empty text pages, choose **Recognize empty pages**. OCR runs locally with the bundled English model. Pages with low confidence are flagged for review.

### 🎙️ Speaking practice and chapters

Use the microphone beside a sentence to practice it, or open **Speaking practice** and enter your own text. Start the microphone explicitly and compare the recognized words with the target. Browser recognition may use an online service. DXlation does not save recordings, and the text-match score does not assess accent quality.

Open **Chapter navigation** in the reader to browse the PDF outline. When a PDF has no outline, DXlation looks for chapter headings in the extracted text. You can also jump directly to a page.

### 🧠 Study tools

**Listening mode** lets you listen to a translated page and reveal each English sentence when ready. **AI study assistant** can summarize the current page in Arabic or answer a question about its text. Requests go directly from this browser to the selected translation provider. **Daily vocabulary challenge** quizzes up to five saved words and records completion locally. The word dictionary also checks the surrounding sentence for phrasal verbs and expressions.

### 🗣️ Voice and backups

Settings includes English voice selection, speed, pitch, volume and a preview. Voices depend on the device and browser; some may use a network service.

Use **Export backup** in Settings to download books, progress, vocabulary, reviews, notes, activity and preferences. Restore merges missing records and keeps existing records. Preferences are optional on restore. API keys and translation cache are excluded. Large backups may require substantial browser memory.

### 🎨 Reader settings

Open **Settings** to adjust text size, enable dark mode, or choose Modern Standard Arabic or Egyptian Arabic. Preferences are saved in the browser. Each Arabic style uses its own translation cache. Changing style stops automatic translation until it is started again.

Choose a color preset in Settings to preview it across the app. Forest, Ocean, Lavender, Amber, Crimson, Sakura, Mint, Slate, Cocoa, Sky and Grape are available in both light and dark mode. The selected preset is saved locally.

### 📖 Vocabulary

Select an English word in the reader to open its lookup dialog. Choose **Translate word** to send the word and its sentence to the selected provider, or enter a translation manually. **Add to vocabulary** saves the word, translation, sentence and book location in IndexedDB. Open **Vocabulary** to search or remove saved words. Entries are kept separately for each Arabic style.

For local development, you can copy `.env.example` to `.env.local` and set `VITE_GEMINI_API_KEY`, `VITE_ANTHROPIC_API_KEY`, or `VITE_GROQ_API_KEY`. Restart Vite after editing. Vite embeds `VITE_` variables in browser builds, so the in-app password field is safer for a public deployment: it keeps your key in memory for that session and clears it on refresh. Never put a key in source, a public deployment, or a committed environment file. Calls go straight from the browser to the chosen provider. Claude may reject browser requests for some workspaces.

#### Available providers

| Provider | Default model |
| --- | --- |
| Gemini | `gemini-3.5-flash-lite` |
| Claude | `claude-haiku-5-5` |
| Groq | `qwen/qwen3.8-27b` |
| Ollama | `qwen3:8b` |

Ollama requires a local installation and a downloaded model. Install [Ollama](https://ollama.com/) and run `ollama pull qwen3:8b`. Keep Ollama running, select **Ollama (local)**, and translate. The model name can be changed in Provider settings. The app connects to `http://127.0.0.1:11434`. If the browser blocks the origin, configure Ollama's `OLLAMA_ORIGINS` for the exact local app origin and restart Ollama. Local browser access may be restricted for remotely hosted PWA installations.

## 🔐 Privacy, API keys, and costs

DXlation has no backend and does not charge for app features. Books and personal data stay in the browser’s IndexedDB on that device. Cloud AI requests send the text you choose to the selected provider, which may charge according to your provider account and plan. Each user supplies their own API key in Settings; the key is held in memory for that browser session and is not included in this public repository. Ollama can run locally without a cloud API key.

## 🚀 Publish with GitHub Pages

The repository includes a GitHub Actions workflow that builds and deploys the app from the `main` branch. In GitHub, open **Settings → Pages** and select **GitHub Actions** as the deployment source. Push to `main`; when the workflow finishes, the app will be available at `https://<your-github-name>.github.io/<repository-name>/`. The current DXlation app is at [khalidibrahim156.github.io/DXlation](https://khalidibrahim156.github.io/DXlation/). The workflow publishes only the static app and does not receive API keys.

## 📱 Android APK

Android offers **Offline translation (Google ML Kit)** and **Offline translation (OPUS-MT)**. For Google ML Kit, open **Settings → Translation provider → Provider settings** and download the Google model once. Translation then runs on the device without an API key. Arabic dialect selection is unavailable for both offline engines. Actual speed and quality depend on the device and text.

Google ML Kit translations are powered by [Google Translate](https://translate.google.com/). Automatic translations may contain errors and carry no warranty of accuracy. See the [ML Kit translation usage guidelines](https://developers.google.com/ml-kit/language/translation/translation-terms).

Open **Actions → Build Android APK** in the repository, select a successful run, and download the **DXlation-Android-APK** artifact. Extract the ZIP to get `app-debug.apk`, then open it on your Android device to install it. Android may ask you to allow installations from the app used to open the file.

The APK bundles the reader and its assets. Books and progress are stored in the Android app's local storage. Use **Settings → Export backup** to move them between the web version and Android. API keys remain session only.

For a local build, install Android Studio with Android SDK 36 and Java 21, then run `npm ci` and `npm run android:sync`. In the `android` directory run `./gradlew assembleDebug` on macOS or Linux, or `./gradlew.bat assembleDebug` on Windows. The APK is in `android/app/build/outputs/apk/debug/`.

GitHub builds a debug APK. Separate runs can use different debug signing keys, so Android may require uninstalling an older build before installing a newer one. Export a backup before uninstalling to keep your books and progress.

### 📲 Install on a phone

Open the hosted URL on the phone. On Android, open Chrome’s menu and choose **Install app** or **Add to Home screen**. On iPhone, open the URL in Safari, tap **Share**, then **Add to Home Screen**. Open the app once while online so its interface can be cached for offline use. Cloud AI features still need internet and a provider key. Your books and settings are stored in that browser on that device; transfer them with **Settings → Export backup** on the computer and restore the file on the phone.

## 🏗️ Production build

```sh
npm run build
npm run preview
```

The production build includes an installable web app manifest and a service worker that caches the application for offline use after the first successful load. Service workers require HTTPS or localhost.

## ℹ️ Scope and limitations

- PDF files are processed in the browser. Cloud translation sends extracted page text to the selected provider. Local Ollama runs on the device.
- Running headers and footers are removed heuristically when repeated across at least three pages. Numbered edge footers and line-end hyphenation are also cleaned.
- Scanned PDFs can use the local English OCR tool. Password-protected PDFs must be unlocked first. Complex multi-column layouts may extract in an imperfect reading order.
