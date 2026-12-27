import type { CSSProperties } from 'react'
import type { ReaderSettings as Settings, ArabicStyle } from './settings'
import { defaultSettings } from './settings'
import { palettes } from './palettes'
import { SpeechSettings } from './SpeechSettings'
import { BackupSettings } from './BackupSettings'
import { ProviderSettings } from './ProviderSettings'
import { Icon } from './icons'
import type { CloudProvider, Provider } from './providers'

type Props = {
  settings: Settings; onChange: (settings: Settings) => void
  provider: Provider; onProvider: (provider: Provider) => void
  sessionKeys: Partial<Record<CloudProvider, string>>; configured: Partial<Record<CloudProvider, boolean>>
  onKey: (provider: CloudProvider, key: string) => void
  ollamaModel: string; onOllamaModel: (model: string) => void
}

export function ReaderSettings({ settings, onChange, ...providerProps }: Props) {
  function update<K extends keyof Settings>(key: K, value: Settings[K]) {
    onChange({ ...settings, [key]: value })
  }
  const styles: { value: ArabicStyle; label: string; description: string }[] = [
    { value: 'msa', label: 'Modern Standard Arabic', description: 'Clear, formal Arabic' },
    { value: 'egyptian', label: 'Egyptian Arabic', description: 'Natural Egyptian speech' },
  ]
  return <div className="content settings-content">
    <div className="intro"><div className="eyebrow"><span/> READING WORKSPACE</div><h1>Reader settings</h1><p>Adjust the reading experience on this device.</p></div>
    <section className="settings-card settings-groups">
      <details className="settings-group" open>
        <summary><span className="settings-group-icon"><Icon name="sun" size={20}/></span><span><strong>Appearance</strong><small>Dark mode and color palette</small></span><Icon name="chevron" size={18}/></summary>
        <div className="settings-group-content">
          <fieldset className="settings-section appearance-section">
            <legend>Theme mode</legend><p>Choose a light or dark appearance for the whole workspace.</p>
            <div className="appearance-modes">
              {([false, true] as const).map(dark => <label key={String(dark)}>
                <input type="radio" name="appearance-mode" checked={settings.darkMode === dark} onChange={() => update('darkMode', dark)}/>
                <Icon name={dark ? 'moon' : 'sun'} size={19}/>{dark ? 'Dark' : 'Light'}
              </label>)}
            </div>
          </fieldset>
          <fieldset className="settings-section">
            <legend>Color palette</legend><p>Choose a palette for the workspace. Each palette works in light and dark mode.</p>
            <div className="palette-options">{palettes.map(palette => <label className="palette-option" key={palette.id}
              style={{ '--preview-deep': palette.deep, '--preview-accent': palette.accent, '--preview-bright': palette.bright } as CSSProperties}>
              <input type="radio" name="color-theme" value={palette.id} checked={settings.palette === palette.id} onChange={() => update('palette', palette.id)}/>
              <span className="palette-preview" aria-hidden="true"><i className="preview-title"/><i className="preview-card"><b/></i><i className="preview-nav"><b/><b/></i></span>
              <span className="palette-swatches" aria-hidden="true"><i style={{ background: palette.deep }}/><i style={{ background: palette.accent }}/><i style={{ background: palette.bright }}/></span>
              <strong>{palette.name}</strong>
            </label>)}</div>
          </fieldset>
        </div>
      </details>
      <details className="settings-group">
        <summary><span className="settings-group-icon"><Icon name="vocabulary" size={20}/></span><span><strong>Translation and API</strong><small>Provider, API key and Arabic style</small></span><Icon name="chevron" size={18}/></summary>
        <div className="settings-group-content">
          <div className="settings-section"><h2>Translation provider</h2><p>Cloud API keys are kept on this device between app launches. Android also offers offline translation.</p><ProviderSettings {...providerProps} defaultOpen/></div>
          <fieldset className="settings-section">
            <legend>Arabic translation style</legend><p>Each style has its own saved translations. The offline model supports Modern Standard Arabic only.</p>
            <div className="style-options">{styles.map(style => <label className="style-option" key={style.value}>
              <input type="radio" name="arabic-style" value={style.value} checked={settings.arabicStyle === style.value} onChange={() => update('arabicStyle', style.value)}/>
              <span><strong>{style.label}</strong><small>{style.description}</small></span>
            </label>)}</div>
          </fieldset>
        </div>
      </details>
      <details className="settings-group">
        <summary><span className="settings-group-icon"><Icon name="reader" size={20}/></span><span><strong>Reading</strong><small>Text size and voice</small></span><Icon name="chevron" size={18}/></summary>
        <div className="settings-group-content">
          <div className="settings-section">
            <div className="settings-heading"><h2>Text size</h2><span className="size-value">{settings.fontSize}px</span></div><p>Adjust English and Arabic text in the reader.</p>
            <div className="size-control"><span aria-hidden="true">A</span><input type="range" min="14" max="32" step="1" aria-label="Reader font size" value={settings.fontSize} onChange={e => update('fontSize', Number(e.target.value))}/><span aria-hidden="true">A</span></div>
          </div>
          <SpeechSettings/>
          <div className="settings-section settings-preview">
            <div className="settings-heading"><h2>Reader preview</h2><button className="translation-button" onClick={() => onChange({ ...defaultSettings })}>Reset defaults</button></div>
            <div className="sentence-pair"><p className="english-sentence" lang="en" dir="ltr">The morning light filled the room.</p><p className="arabic-sentence" lang="ar" dir="rtl">{settings.arabicStyle === 'egyptian' ? 'نور الصبح ملأ الأوضة.' : 'ملأ ضوء الصباح الغرفة.'}</p></div>
          </div>
        </div>
      </details>
      <details className="settings-group">
        <summary><span className="settings-group-icon"><Icon name="layers" size={20}/></span><span><strong>Workspace</strong><small>Guide and text selection translation</small></span><Icon name="chevron" size={18}/></summary>
        <div className="settings-group-content"><div className="settings-section">
          <div className="settings-heading"><div><h2>Workspace guide and translation</h2><p>Show the feature guide and allow text selection translation throughout the interface. Reader selection remains available when this is off.</p></div>
            <label className="toggle-control"><input type="checkbox" checked={settings.workspaceGuide} onChange={e => update('workspaceGuide', e.target.checked)} aria-label="Workspace guide and translation"/><span aria-hidden="true"/></label>
          </div>
        </div></div>
      </details>
      <details className="settings-group">
        <summary><span className="settings-group-icon"><Icon name="file" size={20}/></span><span><strong>Data and backup</strong><small>Export and restore local data</small></span><Icon name="chevron" size={18}/></summary>
        <div className="settings-group-content"><BackupSettings/></div>
      </details>
    </section>
  </div>
}
