export const BOOK_LIMIT_MB = 100
export const CONVERSION_LIMIT_MB = 50
const MB = 1024 * 1024

export function fileSizeError(files: readonly File[], limitMB: number, label: string): string | null {
  const total = files.reduce((sum, file) => sum + file.size, 0)
  return total > limitMB * MB ? `${label} must be ${limitMB} MB or smaller${files.length > 1 ? ' in total' : ''}.` : null
}
