import { useSyncExternalStore } from 'react'
import { CONFIG } from './config'

type VideoStatus = 'idle' | 'loading' | 'ready' | 'error'

type VideoSnapshot = {
  status: VideoStatus
  loaded: number
  total: number
  url: string          // همیشه آدرس مستقیم فایل؛ پخش از همین است
  error: string | null
}

const initialState: VideoSnapshot = {
  status: 'idle',
  loaded: 0,
  total: 0,
  url: CONFIG.video,
  error: null,
}

let snapshot = initialState
let downloadPromise: Promise<string> | null = null

const listeners = new Set<() => void>()

function publish(next: VideoSnapshot) {
  snapshot = next
  listeners.forEach(listener => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

function getSnapshot() {
  return snapshot
}

export function useBirthdayVideo() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}

/**
 * ویدیو را در پس‌زمینه می‌خواند تا در کش مرورگر بنشیند.
 * داده‌ای در حافظه نگه نمی‌دارد و پخش به آن وابسته نیست.
 */
export function startBirthdayVideoDownload(): Promise<string> {
  if (snapshot.status === 'ready') return Promise.resolve(CONFIG.video)
  if (downloadPromise) return downloadPromise

  publish({ ...initialState, status: 'loading' })

  downloadPromise = (async () => {
    // کش عادی مرورگر؛ بدون force-cache تا نسخه‌ی قدیمی گیر نکند
    const response = await fetch(CONFIG.video)

    if (!response.ok) {
      throw new Error(`Video download failed: HTTP ${response.status}`)
    }

    // در حالت dev، Vite برای فایل ناموجود index.html را با کد ۲۰۰ برمی‌گرداند
    if ((response.headers.get('content-type') ?? '').includes('text/html')) {
      throw new Error('Video file not found')
    }

    const total = Number(response.headers.get('content-length')) || 0
    let loaded = 0

    if (!response.body) {
      // مرورگرهای بدون stream: کل را یک‌جا بخوان و دور بریز (فقط برای گرم‌شدن کش)
      loaded = (await response.arrayBuffer()).byteLength
    } else {
      const reader = response.body.getReader()
      let lastPublishedAt = 0

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        if (!value) continue

        loaded += value.byteLength // chunk نگه داشته نمی‌شود

        const now = Date.now()
        if (now - lastPublishedAt >= 200) {
          publish({ status: 'loading', loaded, total, url: CONFIG.video, error: null })
          lastPublishedAt = now
        }
      }
    }

    publish({ status: 'ready', loaded, total: total || loaded, url: CONFIG.video, error: null })
    return CONFIG.video
  })().catch(error => {
    const message = error instanceof Error ? error.message : 'Unknown video download error'
    publish({ status: 'error', loaded: 0, total: 0, url: CONFIG.video, error: message })
    downloadPromise = null
    throw error
  })

  return downloadPromise
}