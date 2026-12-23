import { useRef, useState } from 'react'
import { createBackup, MAX_BACKUP_BYTES, parseBackup, restoreBackup, type Backup } from './backup'
import { isNativeAndroid } from './native-speech.ts'
import { nativeFiles } from './native-files.ts'

export function BackupSettings() {
  const input = useRef<HTMLInputElement>(null)
  const [backup, setBackup] = useState<Backup | null>(null)
  const [settings, setSettings] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  async function exportFile() {
    setBusy(true); setError(''); setMessage('')
    try {
      const blob = await createBackup()
      const filename = 'dxlation-backup-' + new Date().toISOString().slice(0, 10) + '.json'
      if (isNativeAndroid) {
        await nativeFiles.save({ filename, content: await blob.text() })
        setMessage('Backup saved.')
        return
      }
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url; link.download = filename
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      setMessage('Backup prepared for download.')
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not create the backup. Check storage and available memory.') }
    finally { setBusy(false) }
  }
  async function read(file: File) {
    setError(''); setMessage(''); setBackup(null)
    if (file.size > MAX_BACKUP_BYTES) {
      setError('Backup file is too large to import (maximum 200 MB).')
      return
    }
    setBusy(true)
    try {
      setBackup(parseBackup(await file.text()))
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not read backup.') }
    finally { setBusy(false) }
  }
  async function restore() {
    if (!backup) return
    setBusy(true); setError('')
    try {
      await restoreBackup(backup, settings)
      setBackup(null); setMessage(settings ? 'Backup merged. Reload to apply restored settings.' : 'Backup merged successfully.')
    } catch (err) { setError(err instanceof Error ? err.message : 'Restore failed. Some records may already have been merged.') }
    finally { setBusy(false) }
  }
  return <section className="settings-section">
    <h2>Backup and restore</h2><p>Export books, progress, vocabulary, reviews, notes, activity and preferences. API keys and translation cache are excluded.</p>
    <div className="book-actions">
      <button className="translation-button" disabled={busy} onClick={() => void exportFile()}>Export backup</button>
      <button className="translation-button" disabled={busy} onClick={() => input.current?.click()}>Choose backup</button>
      <input ref={input} hidden type="file" accept=".json,application/json" onChange={e => {
        const file = e.target.files?.[0]; e.target.value = ''; if (file) void read(file)
      }}/>
    </div>
    {backup && <div className="backup-confirm">
      <p>Merge {backup.books.length} books and {backup.vocabulary.words.length} vocabulary entries. Existing records are kept.</p>
      <label><input type="checkbox" checked={settings} onChange={e => setSettings(e.target.checked)}/> Also restore preferences</label>
      <div className="book-actions"><button className="translation-button primary" disabled={busy} onClick={() => void restore()}>Merge backup</button>
        <button className="translation-button" disabled={busy} onClick={() => setBackup(null)}>Cancel</button></div>
    </div>}
    {message && <p role="status">{message} {message.includes('Reload') && <button className="translation-button" onClick={() => location.reload()}>Reload</button>}</p>}
    {error && <div className="error" role="alert">{error}</div>}
  </section>
}
