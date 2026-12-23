import { registerPlugin } from '@capacitor/core'

export const nativeFiles = registerPlugin<{ save(options: { filename: string; content: string }): Promise<void> }>('NativeFiles')
