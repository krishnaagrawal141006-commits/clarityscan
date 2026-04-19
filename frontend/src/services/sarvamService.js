/**
 * Sarvam AI Indian Language Service
 * Supports all 22 scheduled Indian languages via Sarvam AI's translate API
 * API Key: sk_csuvdvjh_AajzqkSula4EvCHxVEcQteKs
 */

const SARVAM_API_KEY = 'sk_csuvdvjh_AajzqkSula4EvCHxVEcQteKs'
const SARVAM_BASE_URL = 'https://api.sarvam.ai'

// All Indian languages supported by Sarvam AI (14 total)
export const INDIAN_LANGUAGES = [
  { code: 'en-IN', name: 'English', nativeName: 'English', flag: '🇮🇳' },
  { code: 'hi-IN', name: 'Hindi', nativeName: 'हिन्दी', flag: '🇮🇳' },
  { code: 'bn-IN', name: 'Bengali', nativeName: 'বাংলা', flag: '🇮🇳' },
  { code: 'gu-IN', name: 'Gujarati', nativeName: 'ગુજરાતી', flag: '🇮🇳' },
  { code: 'kn-IN', name: 'Kannada', nativeName: 'ಕನ್ನಡ', flag: '🇮🇳' },
  { code: 'ml-IN', name: 'Malayalam', nativeName: 'മലയാളം', flag: '🇮🇳' },
  { code: 'mr-IN', name: 'Marathi', nativeName: 'मराठी', flag: '🇮🇳' },
  { code: 'od-IN', name: 'Odia', nativeName: 'ଓଡ଼ିଆ', flag: '🇮🇳' },
  { code: 'pa-IN', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', flag: '🇮🇳' },
  { code: 'ta-IN', name: 'Tamil', nativeName: 'தமிழ்', flag: '🇮🇳' },
  { code: 'te-IN', name: 'Telugu', nativeName: 'తెలుగు', flag: '🇮🇳' },
  { code: 'ur-IN', name: 'Urdu', nativeName: 'اردو', flag: '🇮🇳' },
  { code: 'as-IN', name: 'Assamese', nativeName: 'অসমীয়া', flag: '🇮🇳' },
  { code: 'mai-IN', name: 'Maithili', nativeName: 'मैथिली', flag: '🇮🇳' },
]

/**
 * Translate a single text string using Sarvam AI
 * @param {string} text - Source text (English)
 * @param {string} targetLang - Target language code (e.g., 'hi-IN')
 * @returns {Promise<string>} - Translated text
 */
export async function translateText(text, targetLang) {
  if (!text || !text.trim()) return text
  if (targetLang === 'en-IN') return text

  try {
    const response = await fetch(`${SARVAM_BASE_URL}/translate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-subscription-key': SARVAM_API_KEY,
      },
      body: JSON.stringify({
        input: text,
        source_language_code: 'en-IN',
        target_language_code: targetLang,
        speaker_gender: 'Male',
        mode: 'formal',
        model: 'mayura:v1',
        enable_preprocessing: false,
      }),
    })

    if (!response.ok) {
      console.error('[Sarvam] Translation failed:', response.status, response.statusText)
      return text // fallback to original
    }

    const data = await response.json()
    return data.translated_text || text
  } catch (err) {
    console.error('[Sarvam] Translation error:', err)
    return text // fallback gracefully
  }
}

/**
 * Translate multiple strings in parallel (batched)
 * @param {string[]} texts - Array of English texts
 * @param {string} targetLang - Target language code
 * @returns {Promise<string[]>} - Array of translated texts
 */
export async function translateBatch(texts, targetLang) {
  if (targetLang === 'en-IN') return texts
  const results = await Promise.all(texts.map((t) => translateText(t, targetLang)))
  return results
}

/**
 * Get language info by code
 * @param {string} code
 * @returns {object}
 */
export function getLanguageByCode(code) {
  return INDIAN_LANGUAGES.find((l) => l.code === code) || INDIAN_LANGUAGES[0]
}
