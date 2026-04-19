import { useState, useRef, useEffect } from 'react'
import { Globe, ChevronDown, Check, Loader } from 'lucide-react'
import { useLanguage } from '../../context/LanguageContext'

export default function LanguageSwitcher() {
  const { currentLang, languageInfo, languages, changeLanguage, isTranslating } = useLanguage()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  // Close on outside click
  useEffect(() => {
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button
        id="language-switcher-btn"
        onClick={() => setOpen((o) => !o)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '6px 10px',
          background: open ? 'var(--bg-elevated)' : 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 6,
          cursor: 'pointer',
          color: 'var(--text-primary)',
          fontSize: 12,
          fontWeight: 500,
          fontFamily: 'var(--font-sans)',
          transition: 'all 0.15s ease',
          whiteSpace: 'nowrap',
          minWidth: 110,
        }}
        title="Switch language"
      >
        {isTranslating ? (
          <Loader size={13} style={{ color: 'var(--blue)', animation: 'spin 1s linear infinite' }} />
        ) : (
          <Globe size={13} style={{ color: 'var(--blue)' }} />
        )}
        <span style={{ maxWidth: 70, overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {languageInfo.nativeName}
        </span>
        <ChevronDown
          size={11}
          style={{
            color: 'var(--text-muted)',
            transform: open ? 'rotate(180deg)' : 'none',
            transition: 'transform 0.15s ease',
            marginLeft: 'auto',
          }}
        />
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            right: 0,
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 8,
            boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
            zIndex: 9999,
            minWidth: 200,
            maxHeight: 360,
            overflowY: 'auto',
            padding: '6px 0',
          }}
        >
          {/* Header */}
          <div style={{
            padding: '8px 12px 6px',
            borderBottom: '1px solid var(--border-subtle)',
            marginBottom: 4,
          }}>
            <div style={{
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: '0.8px',
              textTransform: 'uppercase',
              color: 'var(--text-muted)',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
            }}>
              <Globe size={10} />
              भाषा / Language
            </div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>
              Powered by Sarvam AI
            </div>
          </div>

          {languages.map((lang) => (
            <button
              key={lang.code}
              id={`lang-option-${lang.code}`}
              onClick={() => {
                changeLanguage(lang.code)
                setOpen(false)
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                width: '100%',
                padding: '8px 12px',
                background: currentLang === lang.code ? 'rgba(59,130,246,0.1)' : 'transparent',
                border: 'none',
                cursor: 'pointer',
                color: currentLang === lang.code ? 'var(--blue)' : 'var(--text-primary)',
                fontSize: 12,
                fontFamily: 'var(--font-sans)',
                textAlign: 'left',
                transition: 'background 0.1s ease',
              }}
              onMouseEnter={(e) => {
                if (currentLang !== lang.code) e.currentTarget.style.background = 'var(--bg-surface)'
              }}
              onMouseLeave={(e) => {
                if (currentLang !== lang.code) e.currentTarget.style.background = 'transparent'
              }}
            >
              <span style={{ fontSize: 16 }}>{lang.flag}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: currentLang === lang.code ? 600 : 400 }}>
                  {lang.nativeName}
                </div>
                <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 1 }}>
                  {lang.name}
                </div>
              </div>
              {currentLang === lang.code && (
                <Check size={12} style={{ color: 'var(--blue)', flexShrink: 0 }} />
              )}
            </button>
          ))}

          {/* Sarvam AI attribution */}
          <div style={{
            padding: '6px 12px',
            borderTop: '1px solid var(--border-subtle)',
            marginTop: 4,
          }}>
            <a
              href="https://sarvam.ai"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                fontSize: 10,
                color: 'var(--text-muted)',
                textDecoration: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              🧠 Translation by <strong style={{ color: 'var(--blue)' }}>Sarvam AI</strong>
            </a>
          </div>
        </div>
      )}
    </div>
  )
}
