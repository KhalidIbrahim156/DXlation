import { providers, providerNames, defaultModels, type Provider, type CloudProvider } from './providers'
import { offlineAvailable } from './offline-model.ts'
import { OfflineModelSettings } from './OfflineModelSettings'
import { NativeModelSettings } from './NativeModelSettings'

type Props = {
  provider: Provider
  onProvider: (provider: Provider) => void
  sessionKeys: Partial<Record<CloudProvider, string>>
  configured: Partial<Record<CloudProvider, boolean>>
  onKey: (provider: CloudProvider, key: string) => void
  ollamaModel: string
  onOllamaModel: (model: string) => void
  defaultOpen?: boolean
}

export function ProviderSettings(props: Props) {
  const { provider } = props
  return <section className="provider-panel" aria-label="Translation provider">
    <div className="provider-row">
      <label htmlFor="provider">Translation provider</label>
      <select id="provider" value={provider} onChange={e => props.onProvider(e.target.value as Provider)}>
        {providers.filter(p => (p !== 'offline' && p !== 'opus') || offlineAvailable).map(p => <option key={p} value={p}>{providerNames[p]}</option>)}
      </select>
    </div>
    <p className="word-meta">Choose the service used for translations and word lookups.</p>
    <details className="provider-details" key={provider} open={props.defaultOpen}>
      <summary>Provider settings</summary>
      {provider === 'offline' ? <NativeModelSettings/> : provider === 'opus' ? <OfflineModelSettings/> : provider === 'ollama'
        ? <div className="provider-fields">
            <label htmlFor="ollama-model">Local model</label>
            <input id="ollama-model" value={props.ollamaModel} placeholder={defaultModels.ollama}
              onChange={e => props.onOllamaModel(e.target.value)} />
            <small>Requires Ollama running on this device at 127.0.0.1:11434.</small>
          </div>
        : <div className="provider-fields">
            <label htmlFor="session-key">{providerNames[provider]} API key</label>
            <input id="session-key" type="password" autoComplete="off" spellCheck={false}
              value={props.sessionKeys[provider] ?? ''} onChange={e => props.onKey(provider, e.target.value)}
              placeholder={props.sessionKeys[provider] ? 'Saved on this device' : props.configured[provider] ? 'Configured in .env.local' : 'Enter API key'} />
            <small>Saved on this device between app launches. API keys are excluded from backups. You can also configure a key in .env.local.</small>
          </div>}
    </details>
  </section>
}
