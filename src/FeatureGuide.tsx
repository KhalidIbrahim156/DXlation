const features = [
  { title: 'PDF reader', ready: true, description: 'Open a PDF to extract its text. Move between pages and return to your saved reading position.' },
  { title: 'Page translation', ready: true, description: 'Translate a page into Arabic and read each English sentence beside its translation. The next two pages are prepared automatically when translation is enabled.' },
  { title: 'Selection translation', ready: true, description: 'Select English text with your mouse and choose Translate selection. Add the translated text to vocabulary for later review.' },
  { title: 'Book library and covers', ready: true, description: 'Keep PDFs and reading progress on this device. Use the first PDF page as a cover or choose an image from your device.' },
  { title: 'Vocabulary', ready: true, description: 'Click an English word to look it up, hear its pronunciation and save its Arabic meaning with the original sentence.' },
  { title: 'Flashcards', ready: true, description: 'Reveal each saved meaning and rate your recall. The next review is scheduled according to your rating.' },
  { title: 'Translation providers', ready: true, description: 'Choose a cloud provider or local Ollama in the reader. Cloud translation sends the selected text or page to the provider.' },
  { title: 'Reader settings', ready: true, description: 'Adjust text size, choose a color theme and switch between light and dark mode. Choose the Arabic translation style in Settings.' },
  { title: 'Read aloud', ready: true, description: 'Play a page or use the speaker beside a sentence. Pause, resume, change speed and follow the highlighted sentence.' },
  { title: 'Context explanation', ready: true, description: 'Select English text and choose Explain context to get an Arabic explanation of its meaning, expressions and grammar.' },
  { title: 'Highlights and notes', ready: true, description: 'Select a passage in the reader and choose Highlight / note. Review, edit or remove saved passages in Highlights and notes.' },
  { title: 'Book search', ready: true, description: 'Search the current book for a word or phrase. Select a result to jump to its page.' },
  { title: 'Dictionary', ready: true, description: 'Open a word and choose Dictionary details for its meaning, word type and an example in context.' },
  { title: 'Vocabulary quiz', ready: true, description: 'Practice saved words with a multiple-choice quiz. Your completed scores appear in Statistics.' },
  { title: 'Reading statistics', ready: true, description: 'View locally recorded reading time, page visits, saved words and quiz scores.' },
  { title: 'OCR', ready: true, description: 'Recognize English text on scanned PDF pages locally. Review pages flagged for low confidence.' },
  { title: 'Backup and restore', ready: true, description: 'Export a backup in Settings. Restore it by merging missing records into this device.' },
  { title: 'Speaking practice', ready: true, description: 'Practice a sentence using the microphone and compare the recognized words with the target text.' },
  { title: 'Chapter navigation', ready: true, description: 'Open Chapter navigation in the reader to jump through the PDF table of contents or detected chapter headings.' },
  { title: 'Listening mode', ready: true, description: 'Hide each translated sentence until you have listened and tried to understand it, then reveal it for a quick comprehension check.' },
  { title: 'AI study assistant', ready: true, description: 'Ask the selected AI provider to summarize the current page or explain a question about its text in your chosen Arabic style.' },
  { title: 'Daily vocabulary challenge', ready: true, description: 'Answer a short daily quiz built from your saved words. Completion is remembered in this browser.' },
]

export function FeatureGuide() {
  return <div className="content feature-guide">
    <div className="intro"><div className="eyebrow"><span/> DXlation GUIDE</div><h1>Feature guide</h1>
      <p>Explore the features below. Select any English description to translate it or add it to vocabulary.</p></div>
    <div className="guide-grid">{features.map(feature => <article className="guide-card" key={feature.title}>
      <div className="guide-heading"><h2>{feature.title}</h2><span className="type-badge">{feature.ready ? 'Available' : 'Planned'}</span></div>
      <p>{feature.description}</p>
    </article>)}</div>
  </div>
}
