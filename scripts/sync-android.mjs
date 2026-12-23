import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const cli = fileURLToPath(new URL('../node_modules/@capacitor/cli/bin/capacitor', import.meta.url))
const result = spawnSync(process.execPath, [cli, 'sync', 'android'], {
  stdio: 'inherit',
  env: { ...process.env, CAP_TELEMETRY_DISABLED: '1' },
})
if (result.error) throw result.error
process.exit(result.status ?? 1)
