import { useState } from 'react'
import { Settings as SettingsIcon, Monitor, Shield, Bell, Database, Info, Globe, Check } from 'lucide-react'
import Topbar from '../components/layout/Topbar'
import { useLanguage, useTranslations } from '../context/LanguageContext'

function SettingRow({ label, desc, children }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '14px 0', borderBottom: '1px solid var(--border-subtle)',
    }}>
      <div>
        <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', marginBottom: 2 }}>{label}</div>
        {desc && <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{desc}</div>}
      </div>
      {children}
    </div>
  )
}

function Section({ icon: Icon, title, children }) {
  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <div className="card-header">
        <div className="card-title" style={{ gap: 8 }}>
          <Icon size={14} style={{ color: 'var(--blue)' }} />{title}
        </div>
      </div>
      <div className="card-body">{children}</div>
    </div>
  )
}

export default function Settings() {
  const { currentLang, languages, changeLanguage, languageInfo } = useLanguage()

  const { translated: tx } = useTranslations({
    pageTitle: 'Settings',
    pageSubtitle: 'Configure your ClarityScan workstation preferences.',
    display: 'Display',
    theme: 'Theme',
    themeDesc: 'Clinical dark mode is optimized for radiology',
    darkMode: 'Dark Mode',
    defaultZoom: 'Default Zoom',
    defaultZoomDesc: 'Initial viewer zoom level',
    showCrosshair: 'Show Crosshair',
    showCrosshairDesc: 'Default crosshair state on load',
    on: 'On',
    analysis: 'Analysis',
    vistaService: 'VISTA-3D Service',
    vistaDesc: 'AI segmentation engine endpoint',
    online: 'Online (Mock)',
    defaultScan: 'Default Scan Type',
    defaultScanDesc: 'Pre-selected scan type on upload',
    autoAnalyze: 'Auto-Analyze on Upload',
    autoAnalyzeDesc: 'Trigger analysis immediately after upload',
    off: 'Off',
    compliance: 'Compliance',
    aiDisclaimer: 'AI Disclaimer',
    aiDisclaimerDesc: 'Display clinical disclaimer in workstation',
    enabled: 'Enabled',
    dataRetention: 'Data Retention',
    dataRetentionDesc: 'Local file storage (no cloud upload)',
    localOnly: 'Local Only',
    about: 'About',
    version: 'Version',
    backend: 'Backend',
    frontend: 'Frontend',
    language: 'Language & Region',
    chooseLanguage: 'Interface Language',
    chooseLanguageDesc: 'Translate the ClarityScan UI using Sarvam AI',
    poweredBy: 'Powered by Sarvam AI — Supporting all Indian languages',
  })

  return (
    <div className="workstation" style={{ background: 'var(--bg-base)' }}>
      <Topbar breadcrumbs={['ClarityScan', tx.pageTitle]} />
      <div className="page-content">
        <div className="dashboard-header">
          <h1>{tx.pageTitle}</h1>
          <p>{tx.pageSubtitle}</p>
        </div>

        <div style={{ maxWidth: 640 }}>
          {/* 🌐 Language Section */}
          <Section icon={Globe} title={tx.language}>
            <SettingRow label={tx.chooseLanguage} desc={tx.chooseLanguageDesc}>
              <span />
            </SettingRow>

            {/* Language grid */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: 8,
              marginTop: 12,
            }}>
              {languages.map((lang) => (
                <button
                  key={lang.code}
                  id={`settings-lang-${lang.code}`}
                  onClick={() => changeLanguage(lang.code)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 14px',
                    background: currentLang === lang.code
                      ? 'rgba(59,130,246,0.12)'
                      : 'var(--bg-surface)',
                    border: currentLang === lang.code
                      ? '1px solid rgba(59,130,246,0.4)'
                      : '1px solid var(--border-subtle)',
                    borderRadius: 8,
                    cursor: 'pointer',
                    color: currentLang === lang.code ? 'var(--blue)' : 'var(--text-primary)',
                    fontSize: 12,
                    fontFamily: 'var(--font-sans)',
                    textAlign: 'left',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <span style={{ fontSize: 18 }}>{lang.flag}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      fontWeight: currentLang === lang.code ? 700 : 500,
                      fontSize: 13,
                    }}>
                      {lang.nativeName}
                    </div>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>
                      {lang.name}
                    </div>
                  </div>
                  {currentLang === lang.code && (
                    <Check size={13} style={{ color: 'var(--blue)', flexShrink: 0 }} />
                  )}
                </button>
              ))}
            </div>

            <div style={{
              marginTop: 12,
              padding: '8px 12px',
              background: 'rgba(59,130,246,0.06)',
              borderRadius: 6,
              border: '1px solid rgba(59,130,246,0.15)',
              fontSize: 11,
              color: 'var(--text-muted)',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}>
              🧠 {tx.poweredBy}
            </div>
          </Section>

          <Section icon={Monitor} title={tx.display}>
            <SettingRow label={tx.theme} desc={tx.themeDesc}>
              <span className="status-badge complete">{tx.darkMode}</span>
            </SettingRow>
            <SettingRow label={tx.defaultZoom} desc={tx.defaultZoomDesc}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--text-secondary)' }}>100%</span>
            </SettingRow>
            <SettingRow label={tx.showCrosshair} desc={tx.showCrosshairDesc}>
              <span className="status-badge complete">{tx.on}</span>
            </SettingRow>
          </Section>

          <Section icon={Database} title={tx.analysis}>
            <SettingRow label={tx.vistaService} desc={tx.vistaDesc}>
              <span className="status-badge complete">{tx.online}</span>
            </SettingRow>
            <SettingRow label={tx.defaultScan} desc={tx.defaultScanDesc}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--text-secondary)' }}>Brain</span>
            </SettingRow>
            <SettingRow label={tx.autoAnalyze} desc={tx.autoAnalyzeDesc}>
              <span className="status-badge pending">{tx.off}</span>
            </SettingRow>
          </Section>

          <Section icon={Shield} title={tx.compliance}>
            <SettingRow label={tx.aiDisclaimer} desc={tx.aiDisclaimerDesc}>
              <span className="status-badge complete">{tx.enabled}</span>
            </SettingRow>
            <SettingRow label={tx.dataRetention} desc={tx.dataRetentionDesc}>
              <span className="status-badge complete">{tx.localOnly}</span>
            </SettingRow>
          </Section>

          <Section icon={Info} title={tx.about}>
            <SettingRow label={tx.version} desc="">
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--text-muted)' }}>ClarityScan v2.0.0</span>
            </SettingRow>
            <SettingRow label={tx.backend} desc="">
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--text-muted)' }}>FastAPI + VISTA-3D Mock</span>
            </SettingRow>
            <SettingRow label={tx.frontend} desc="">
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--text-muted)' }}>React + Vite + Zustand</span>
            </SettingRow>
          </Section>
        </div>
      </div>
    </div>
  )
}
