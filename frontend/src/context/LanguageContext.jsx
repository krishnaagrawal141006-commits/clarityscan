import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { translateText, getLanguageByCode, INDIAN_LANGUAGES } from '../services/sarvamService'

const LanguageContext = createContext(null)

const STORAGE_KEY = 'clarityscan_language'

// Simple in-memory translation cache to avoid redundant API calls
const cache = new Map()
function makeCacheKey(text, lang) {
  return `${lang}::${text}`
}

export function LanguageProvider({ children }) {
  const [currentLang, setCurrentLang] = useState(() => {
    return localStorage.getItem(STORAGE_KEY) || 'en-IN'
  })
  const [isTranslating, setIsTranslating] = useState(false)

  const languageInfo = getLanguageByCode(currentLang)

  const changeLanguage = useCallback((code) => {
    setCurrentLang(code)
    localStorage.setItem(STORAGE_KEY, code)
  }, [])

  /**
   * Translate a text string with caching
   */
  const t = useCallback(async (text) => {
    if (!text || currentLang === 'en-IN') return text
    const key = makeCacheKey(text, currentLang)
    if (cache.has(key)) return cache.get(key)
    const result = await translateText(text, currentLang)
    cache.set(key, result)
    return result
  }, [currentLang])

  return (
    <LanguageContext.Provider value={{
      currentLang,
      languageInfo,
      languages: INDIAN_LANGUAGES,
      changeLanguage,
      isTranslating,
      setIsTranslating,
      t,
    }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider')
  return ctx
}

/**
 * Hook: translate a static set of strings when language changes
 * Returns { translated: {key: value}, loading }
 *
 * Usage:
 *   const { translated, loading } = useTranslations({ title: 'Dashboard', sub: 'Overview' })
 */
export function useTranslations(strings) {
  const { currentLang, t } = useLanguage()
  const [translated, setTranslated] = useState(strings)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (currentLang === 'en-IN') {
      setTranslated(strings)
      return
    }

    let cancelled = false
    setLoading(true)

    const entries = Object.entries(strings)
    Promise.all(entries.map(([k, v]) => t(v).then((r) => [k, r])))
      .then((pairs) => {
        if (!cancelled) {
          setTranslated(Object.fromEntries(pairs))
          setLoading(false)
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false)
      })

    return () => { cancelled = true }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentLang])

  return { translated, loading }
}
