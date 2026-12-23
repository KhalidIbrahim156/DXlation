import { Capacitor, registerPlugin } from '@capacitor/core'

type NativeSpeechPlugin = {
  speak(options: { text: string; rate: number; pitch: number; volume: number }): Promise<void>
  stop(): Promise<void>
  recognize(): Promise<{ text: string }>
}

export const isNativeAndroid = Capacitor.getPlatform() === 'android'
export const nativeSpeech = registerPlugin<NativeSpeechPlugin>('NativeSpeech')
