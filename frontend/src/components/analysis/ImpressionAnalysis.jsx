/**
 * ImpressionAnalysis.jsx
 * ──────────────────────
 * Appears below the Impression block in the Technical Findings tab.
 * - Calls NVIDIA NIM (/chat/analyze-impression) to get a plain-language
 *   explanation of the Impression + Findings.
 * - Language selector (10 Indian languages + English) via Sarvam translation.
 * - Voice (speaker) selector per language.
 * - Sarvam Text-to-Speech playback with Play / Stop controls.
 */

import { useState, useRef, useEffect } from 'react'
import {
  Brain, Globe, Volume2, VolumeX, Loader, RefreshCw,
  ChevronDown, Mic, CheckCircle, AlertCircle, Sparkles,
} from 'lucide-react'
import { analyzeImpression, sarvamTTS } from '../../services/api'
import { translateText } from '../../services/sarvamService'

// ── Language catalogue ────────────────────────────────────────
const LANGUAGES = [
  { code: 'en-IN', name: 'English',   native: 'English',    flag: '🇬🇧' },
  { code: 'hi-IN', name: 'Hindi',     native: 'हिन्दी',      flag: '🇮🇳' },
  { code: 'bn-IN', name: 'Bengali',   native: 'বাংলা',       flag: '🇮🇳' },
  { code: 'gu-IN', name: 'Gujarati',  native: 'ગુજરાતી',    flag: '🇮🇳' },
  { code: 'kn-IN', name: 'Kannada',   native: 'ಕನ್ನಡ',      flag: '🇮🇳' },
  { code: 'ml-IN', name: 'Malayalam', native: 'മലയാളം',     flag: '🇮🇳' },
  { code: 'mr-IN', name: 'Marathi',   native: 'मराठी',      flag: '🇮🇳' },
  { code: 'od-IN', name: 'Odia',      native: 'ଓଡ଼ିଆ',      flag: '🇮🇳' },
  { code: 'pa-IN', name: 'Punjabi',   native: 'ਪੰਜਾਬੀ',     flag: '🇮🇳' },
  { code: 'ta-IN', name: 'Tamil',     native: 'தமிழ்',      flag: '🇮🇳' },
  { code: 'te-IN', name: 'Telugu',    native: 'తెలుగు',     flag: '🇮🇳' },
]

// ── Voice catalogue (Sarvam bulbul voices) ────────────────────
const VOICES = {
  'en-IN': [
    { id: 'meera',   label: 'Meera',   gender: '👩', desc: 'Warm female' },
    { id: 'pavithra', label: 'Pavithra', gender: '👩', desc: 'Clear female' },
    { id: 'maitreyi', label: 'Maitreyi', gender: '👩', desc: 'Soft female' },
    { id: 'arvind',  label: 'Arvind',  gender: '👨', desc: 'Calm male' },
    { id: 'amol',    label: 'Amol',    gender: '👨', desc: 'Friendly male' },
  ],
  'hi-IN': [
    { id: 'meera',   label: 'Meera',   gender: '👩', desc: 'Warm female' },
    { id: 'pavithra', label: 'Pavithra', gender: '👩', desc: 'Clear female' },
    { id: 'maitreyi', label: 'Maitreyi', gender: '👩', desc: 'Soft female' },
    { id: 'arvind',  label: 'Arvind',  gender: '👨', desc: 'Calm male' },
    { id: 'amol',    label: 'Amol',    gender: '👨', desc: 'Friendly male' },
  ],
  'ta-IN': [
    { id: 'meera',   label: 'Meera',   gender: '👩', desc: 'Warm female' },
    { id: 'pavithra', label: 'Pavithra', gender: '👩', desc: 'Clear female' },
    { id: 'arvind',  label: 'Arvind',  gender: '👨', desc: 'Calm male' },
  ],
  'te-IN': [
    { id: 'meera',   label: 'Meera',   gender: '👩', desc: 'Warm female' },
    { id: 'arvind',  label: 'Arvind',  gender: '👨', desc: 'Calm male' },
  ],
  'bn-IN': [
    { id: 'meera',   label: 'Meera',   gender: '👩', desc: 'Warm female' },
    { id: 'arvind',  label: 'Arvind',  gender: '👨', desc: 'Calm male' },
  ],
  'gu-IN': [
    { id: 'meera',   label: 'Meera',   gender: '👩', desc: 'Warm female' },
    { id: 'arvind',  label: 'Arvind',  gender: '👨', desc: 'Calm male' },
  ],
  'kn-IN': [
    { id: 'meera',   label: 'Meera',   gender: '👩', desc: 'Warm female' },
    { id: 'arvind',  label: 'Arvind',  gender: '👨', desc: 'Calm male' },
  ],
  'ml-IN': [
    { id: 'meera',   label: 'Meera',   gender: '👩', desc: 'Warm female' },
    { id: 'arvind',  label: 'Arvind',  gender: '👨', desc: 'Calm male' },
  ],
  'mr-IN': [
    { id: 'meera',   label: 'Meera',   gender: '👩', desc: 'Warm female' },
    { id: 'arvind',  label: 'Arvind',  gender: '👨', desc: 'Calm male' },
  ],
  'od-IN': [
    { id: 'meera',   label: 'Meera',   gender: '👩', desc: 'Warm female' },
    { id: 'arvind',  label: 'Arvind',  gender: '👨', desc: 'Calm male' },
  ],
  'pa-IN': [
    { id: 'meera',   label: 'Meera',   gender: '👩', desc: 'Warm female' },
    { id: 'arvind',  label: 'Arvind',  gender: '👨', desc: 'Calm male' },
  ],
}
const DEFAULT_VOICES = [
  { id: 'meera', label: 'Meera', gender: '👩', desc: 'Warm female' },
  { id: 'arvind', label: 'Arvind', gender: '👨', desc: 'Calm male' },
]
function getVoicesForLang(code) { return VOICES[code] || DEFAULT_VOICES }

// ── Helper: detect if analysed text is English-only ──────────
function needsTranslation(langCode) { return langCode !== 'en-IN' }

// ── Main Component ────────────────────────────────────────────
export default function ImpressionAnalysis({ impression, findings = [], scanType = 'spine' }) {
  const [language, setLanguage]         = useState('en-IN')
  const [voice, setVoice]               = useState('meera')
  const [analysis, setAnalysis]         = useState(null)
  const [displayText, setDisplayText]   = useState(null)  // translated for display
  const [loading, setLoading]           = useState(false)
  const [translating, setTranslating]   = useState(false)
  const [ttsLoading, setTtsLoading]     = useState(false)
  const [playing, setPlaying]           = useState(false)
  const [error, setError]               = useState(null)
  const [modelUsed, setModelUsed]       = useState(null)
  const [showLangMenu, setShowLangMenu] = useState(false)
  const [showVoiceMenu, setShowVoiceMenu] = useState(false)

  const audioRef  = useRef(null)
  const audioUrl  = useRef(null)
  const langRef   = useRef(null)
  const voiceRef  = useRef(null)

  // Close dropdowns on outside click
  useEffect(() => {
    function handler(e) {
      if (langRef.current && !langRef.current.contains(e.target)) setShowLangMenu(false)
      if (voiceRef.current && !voiceRef.current.contains(e.target)) setShowVoiceMenu(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  // Reset voice when language changes
  useEffect(() => {
    const voices = getVoicesForLang(language)
    if (!voices.find(v => v.id === voice)) setVoice(voices[0].id)
    stopAudio()
    // Re-translate existing analysis if language changed
    if (analysis && language !== 'en-IN') {
      translateDisplay(analysis, language)
    } else if (analysis) {
      setDisplayText(analysis)
    }
  }, [language])

  // ── Fetch AI analysis ──────────────────────────────────────
  const generate = async () => {
    if (!impression && !findings.length) return
    setLoading(true)
    setError(null)
    setAnalysis(null)
    setDisplayText(null)
    stopAudio()
    try {
      const result = await analyzeImpression(impression, findings, scanType, 'en-IN')
      const eng = result.analysis
      setAnalysis(eng)
      setModelUsed(result.model_used)
      if (needsTranslation(language)) {
        await translateDisplay(eng, language)
      } else {
        setDisplayText(eng)
      }
    } catch (err) {
      setError(err.message || 'Analysis failed')
    } finally {
      setLoading(false)
    }
  }

  // ── Translate for display ──────────────────────────────────
  const translateDisplay = async (text, lang) => {
    if (!text || lang === 'en-IN') { setDisplayText(text); return }
    setTranslating(true)
    try {
      const translated = await translateText(text, lang)
      setDisplayText(translated)
    } catch {
      setDisplayText(text) // fallback to English
    } finally {
      setTranslating(false)
    }
  }

  // ── TTS playback ───────────────────────────────────────────
  const handleSpeak = async () => {
    if (playing) { stopAudio(); return }
    const text = displayText || analysis
    if (!text) return
    setTtsLoading(true)
    setError(null)
    try {
      const blob = await sarvamTTS(text, language, voice)
      const url  = URL.createObjectURL(blob)
      if (audioUrl.current) URL.revokeObjectURL(audioUrl.current)
      audioUrl.current = url
      const audio = new Audio(url)
      audioRef.current = audio
      audio.onended  = () => setPlaying(false)
      audio.onerror  = () => { setPlaying(false); setError('Audio playback failed') }
      await audio.play()
      setPlaying(true)
    } catch (err) {
      setError(err.message || 'TTS failed')
    } finally {
      setTtsLoading(false)
    }
  }

  const stopAudio = () => {
    if (audioRef.current) { audioRef.current.pause(); audioRef.current = null }
    if (audioUrl.current) { URL.revokeObjectURL(audioUrl.current); audioUrl.current = null }
    setPlaying(false)
  }

  const currentLang  = LANGUAGES.find(l => l.code === language) || LANGUAGES[0]
  const currentVoice = getVoicesForLang(language).find(v => v.id === voice) || getVoicesForLang(language)[0]
  const hasText      = !!(displayText || analysis)

  return (
    <div style={{
      marginTop: 16,
      border: '1px solid rgba(139,92,246,0.25)',
      borderRadius: 12,
      overflow: 'hidden',
      background: 'linear-gradient(135deg, rgba(139,92,246,0.04) 0%, rgba(59,130,246,0.03) 100%)',
    }}>

      {/* ── Header bar ─────────────────────────────────────── */}
      <div style={{
        padding: '10px 14px',
        borderBottom: '1px solid rgba(139,92,246,0.15)',
        background: 'linear-gradient(90deg, rgba(139,92,246,0.08) 0%, rgba(59,130,246,0.06) 100%)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8,
        flexWrap: 'wrap',
      }}>
        {/* Title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{
            width: 26, height: 26, borderRadius: 7,
            background: 'linear-gradient(135deg, #8b5cf6, #3b82f6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 0 10px rgba(139,92,246,0.35)',
          }}>
            <Sparkles size={13} color="white" />
          </div>
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>
              AI Plain-Language Analysis
            </div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 1 }}>
              NVIDIA NIM · Simple explanation · Multi-language TTS
            </div>
          </div>
        </div>

        {/* Controls row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>

          {/* Language selector */}
          <div ref={langRef} style={{ position: 'relative' }}>
            <button
              id="lang-selector-btn"
              onClick={() => { setShowLangMenu(p => !p); setShowVoiceMenu(false) }}
              style={{
                display: 'flex', alignItems: 'center', gap: 5,
                padding: '5px 9px',
                background: showLangMenu ? 'rgba(139,92,246,0.15)' : 'rgba(139,92,246,0.08)',
                border: '1px solid rgba(139,92,246,0.3)',
                borderRadius: 7, cursor: 'pointer',
                fontSize: 11, fontWeight: 600, color: '#a78bfa',
                fontFamily: 'var(--font-sans)',
                transition: 'background 0.15s',
              }}
            >
              <Globe size={11} />
              {currentLang.flag} {currentLang.native}
              <ChevronDown size={10} style={{ transform: showLangMenu ? 'rotate(180deg)' : 'none', transition: '0.2s' }} />
            </button>
            {showLangMenu && (
              <div style={{
                position: 'absolute', right: 0, top: 'calc(100% + 4px)',
                background: 'var(--bg-panel)', border: '1px solid var(--border-subtle)',
                borderRadius: 10, zIndex: 200, minWidth: 170,
                boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
                overflow: 'hidden',
              }}>
                {LANGUAGES.map(lang => (
                  <button
                    key={lang.code}
                    id={`lang-opt-${lang.code}`}
                    onClick={() => {
                      setLanguage(lang.code)
                      setShowLangMenu(false)
                    }}
                    style={{
                      width: '100%', padding: '8px 12px',
                      background: language === lang.code ? 'rgba(139,92,246,0.12)' : 'transparent',
                      border: 'none', cursor: 'pointer',
                      display: 'flex', alignItems: 'center', gap: 8,
                      textAlign: 'left', fontFamily: 'var(--font-sans)',
                      transition: 'background 0.12s',
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(139,92,246,0.08)'}
                    onMouseLeave={e => e.currentTarget.style.background = language === lang.code ? 'rgba(139,92,246,0.12)' : 'transparent'}
                  >
                    <span style={{ fontSize: 16 }}>{lang.flag}</span>
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>{lang.native}</div>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{lang.name}</div>
                    </div>
                    {language === lang.code && <CheckCircle size={11} color="#a78bfa" style={{ marginLeft: 'auto' }} />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Voice selector */}
          <div ref={voiceRef} style={{ position: 'relative' }}>
            <button
              id="voice-selector-btn"
              onClick={() => { setShowVoiceMenu(p => !p); setShowLangMenu(false) }}
              style={{
                display: 'flex', alignItems: 'center', gap: 5,
                padding: '5px 9px',
                background: showVoiceMenu ? 'rgba(59,130,246,0.15)' : 'rgba(59,130,246,0.08)',
                border: '1px solid rgba(59,130,246,0.3)',
                borderRadius: 7, cursor: 'pointer',
                fontSize: 11, fontWeight: 600, color: 'var(--blue)',
                fontFamily: 'var(--font-sans)',
                transition: 'background 0.15s',
              }}
            >
              <Mic size={11} />
              {currentVoice.gender} {currentVoice.label}
              <ChevronDown size={10} style={{ transform: showVoiceMenu ? 'rotate(180deg)' : 'none', transition: '0.2s' }} />
            </button>
            {showVoiceMenu && (
              <div style={{
                position: 'absolute', right: 0, top: 'calc(100% + 4px)',
                background: 'var(--bg-panel)', border: '1px solid var(--border-subtle)',
                borderRadius: 10, zIndex: 200, minWidth: 160,
                boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
                overflow: 'hidden',
              }}>
                {getVoicesForLang(language).map(v => (
                  <button
                    key={v.id}
                    id={`voice-opt-${v.id}`}
                    onClick={() => { setVoice(v.id); setShowVoiceMenu(false); stopAudio() }}
                    style={{
                      width: '100%', padding: '8px 12px',
                      background: voice === v.id ? 'rgba(59,130,246,0.12)' : 'transparent',
                      border: 'none', cursor: 'pointer',
                      display: 'flex', alignItems: 'center', gap: 8,
                      textAlign: 'left', fontFamily: 'var(--font-sans)',
                      transition: 'background 0.12s',
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(59,130,246,0.08)'}
                    onMouseLeave={e => e.currentTarget.style.background = voice === v.id ? 'rgba(59,130,246,0.12)' : 'transparent'}
                  >
                    <span style={{ fontSize: 18 }}>{v.gender}</span>
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>{v.label}</div>
                      <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>{v.desc}</div>
                    </div>
                    {voice === v.id && <CheckCircle size={11} color="var(--blue)" style={{ marginLeft: 'auto' }} />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Generate / Regenerate button */}
          <button
            id="generate-analysis-btn"
            onClick={generate}
            disabled={loading || (!impression && !findings.length)}
            style={{
              display: 'flex', alignItems: 'center', gap: 5,
              padding: '5px 10px',
              background: 'linear-gradient(135deg, rgba(139,92,246,0.2), rgba(59,130,246,0.2))',
              border: '1px solid rgba(139,92,246,0.4)',
              borderRadius: 7, cursor: loading ? 'not-allowed' : 'pointer',
              fontSize: 11, fontWeight: 600,
              color: loading ? 'var(--text-muted)' : '#c4b5fd',
              fontFamily: 'var(--font-sans)',
              transition: 'all 0.15s',
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading
              ? <><Loader size={11} style={{ animation: 'spin 0.8s linear infinite' }} /> Analyzing…</>
              : analysis
                ? <><RefreshCw size={11} /> Regenerate</>
                : <><Brain size={11} /> Analyze</>
            }
          </button>
        </div>
      </div>

      {/* ── Body ───────────────────────────────────────────── */}
      <div style={{ padding: '12px 14px' }}>

        {/* Idle / prompt state */}
        {!loading && !analysis && !error && (
          <div style={{
            textAlign: 'center', padding: '18px 12px',
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
          }}>
            <div style={{
              width: 40, height: 40, borderRadius: 10,
              background: 'linear-gradient(135deg, rgba(139,92,246,0.12), rgba(59,130,246,0.12))',
              border: '1px solid rgba(139,92,246,0.2)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Sparkles size={18} color="#a78bfa" />
            </div>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', maxWidth: 260, lineHeight: 1.6, margin: 0 }}>
              Click <strong style={{ color: '#c4b5fd' }}>Analyze</strong> to get a plain-language
              explanation of the Impression &amp; Findings — in your chosen language with voice playback.
            </p>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 10, padding: '14px 0',
          }}>
            <div style={{
              width: 32, height: 32, borderRadius: '50%',
              border: '2px solid var(--border-subtle)',
              borderTopColor: '#8b5cf6',
              animation: 'spin 0.8s linear infinite', flexShrink: 0,
            }} />
            <div>
              <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
                Generating plain-language analysis…
              </p>
              <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: '3px 0 0' }}>
                NVIDIA NIM · Simple language · No jargon
              </p>
            </div>
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '9px 12px',
            background: 'rgba(239,68,68,0.07)', border: '1px solid rgba(239,68,68,0.2)',
            borderRadius: 8, fontSize: 12, color: 'var(--red-light)',
            marginBottom: hasText ? 10 : 0,
          }}>
            <AlertCircle size={13} style={{ flexShrink: 0 }} />
            {error}
          </div>
        )}

        {/* Analysis text */}
        {hasText && !loading && (
          <div>
            {/* Model + Language tag */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10, flexWrap: 'wrap' }}>
              <span style={{
                fontSize: 9, fontWeight: 800, letterSpacing: '0.4px',
                padding: '2px 6px', borderRadius: 4,
                background: modelUsed?.includes('llama') ? 'rgba(118,185,0,0.1)' : 'rgba(59,130,246,0.1)',
                color: modelUsed?.includes('llama') ? '#76b900' : 'var(--blue)',
                border: `1px solid ${modelUsed?.includes('llama') ? 'rgba(118,185,0,0.25)' : 'rgba(59,130,246,0.2)'}`,
              }}>
                {modelUsed?.includes('llama') ? '⚡ NVIDIA NIM' : modelUsed?.includes('rule') ? '🔧 Offline AI' : '🤖 AI'}
              </span>
              <span style={{
                fontSize: 9, fontWeight: 600, color: '#a78bfa',
                padding: '2px 6px',
                background: 'rgba(139,92,246,0.08)',
                border: '1px solid rgba(139,92,246,0.2)',
                borderRadius: 4,
              }}>
                {currentLang.flag} {currentLang.name}
              </span>
              {translating && (
                <span style={{ fontSize: 10, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Loader size={9} style={{ animation: 'spin 0.8s linear infinite' }} /> Translating…
                </span>
              )}
            </div>

            {/* The text */}
            <div style={{
              fontSize: 13, lineHeight: 1.75,
              color: 'var(--text-secondary)',
              whiteSpace: 'pre-wrap',
              padding: '10px 12px',
              background: 'rgba(139,92,246,0.04)',
              border: '1px solid rgba(139,92,246,0.12)',
              borderRadius: 8,
              marginBottom: 12,
              maxHeight: 240, overflowY: 'auto',
            }}>
              {translating ? (
                <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>
                  Translating to {currentLang.name}…
                </span>
              ) : (displayText || analysis)}
            </div>

            {/* TTS control row */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '8px 10px',
              background: 'rgba(59,130,246,0.04)',
              border: '1px solid rgba(59,130,246,0.12)',
              borderRadius: 8,
            }}>
              <button
                id="tts-play-btn"
                onClick={handleSpeak}
                disabled={ttsLoading || translating || !hasText}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '6px 12px',
                  background: playing
                    ? 'rgba(239,68,68,0.12)'
                    : 'linear-gradient(135deg, rgba(59,130,246,0.18), rgba(139,92,246,0.15))',
                  border: `1px solid ${playing ? 'rgba(239,68,68,0.3)' : 'rgba(59,130,246,0.35)'}`,
                  borderRadius: 7, cursor: ttsLoading || translating ? 'not-allowed' : 'pointer',
                  fontSize: 12, fontWeight: 600,
                  color: playing ? '#f87171' : 'var(--blue)',
                  fontFamily: 'var(--font-sans)',
                  transition: 'all 0.15s',
                  opacity: (ttsLoading || translating) ? 0.6 : 1,
                }}
              >
                {ttsLoading
                  ? <><Loader size={12} style={{ animation: 'spin 0.8s linear infinite' }} /> Loading audio…</>
                  : playing
                    ? <><VolumeX size={13} /> Stop</>
                    : <><Volume2 size={13} /> Listen in {currentLang.native}</>
                }
              </button>
              <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                {currentVoice.gender} {currentVoice.label} · Sarvam AI TTS
              </span>
            </div>
          </div>
        )}
      </div>

      {/* ── Footer note ─────────────────────────────────────── */}
      <div style={{
        padding: '6px 14px',
        borderTop: '1px solid rgba(139,92,246,0.1)',
        fontSize: 9, color: 'var(--text-muted)',
        display: 'flex', alignItems: 'center', gap: 5,
      }}>
        <span style={{
          background: 'rgba(118,185,0,0.08)', color: '#76b900',
          border: '1px solid rgba(118,185,0,0.2)',
          borderRadius: 3, padding: '1px 4px', fontWeight: 800, letterSpacing: '0.3px',
        }}>⚡ NVIDIA NIM</span>
        AI-generated explanation · Not a medical diagnosis · Always consult a doctor
      </div>
    </div>
  )
}
