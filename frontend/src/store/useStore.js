import { create } from 'zustand'

const useStore = create((set, get) => ({
  // Current study
  currentStudy: null,
  setCurrentStudy: (study) => set({ currentStudy: study }),

  // Analysis result
  analysisResult: null,
  setAnalysisResult: (result) => set({ analysisResult: result }),

  // Studies list
  studies: [],
  setStudies: (studies) => set({ studies }),

  // Viewer state
  viewerState: {
    slice: 50,
    zoom: 1,
    brightness: 100,
    contrast: 100,
    pan: { x: 0, y: 0 },
    showOverlay: true,
    showCrosshair: true,
    activeTool: 'pan', // 'pan' | 'measure' | 'annotate'
    windowLevel: { window: 400, level: 40 },
  },

  setSlice: (slice) =>
    set((s) => ({ viewerState: { ...s.viewerState, slice } })),

  setZoom: (zoom) =>
    set((s) => ({ viewerState: { ...s.viewerState, zoom: Math.max(0.1, Math.min(8, zoom)) } })),

  setBrightness: (brightness) =>
    set((s) => ({ viewerState: { ...s.viewerState, brightness } })),

  setContrast: (contrast) =>
    set((s) => ({ viewerState: { ...s.viewerState, contrast } })),

  setPan: (pan) =>
    set((s) => ({ viewerState: { ...s.viewerState, pan } })),

  toggleOverlay: () =>
    set((s) => ({ viewerState: { ...s.viewerState, showOverlay: !s.viewerState.showOverlay } })),

  toggleCrosshair: () =>
    set((s) => ({ viewerState: { ...s.viewerState, showCrosshair: !s.viewerState.showCrosshair } })),

  setActiveTool: (tool) =>
    set((s) => ({ viewerState: { ...s.viewerState, activeTool: tool } })),

  resetViewer: () =>
    set((s) => ({
      viewerState: {
        ...s.viewerState,
        slice: 50,
        zoom: 1,
        brightness: 100,
        contrast: 100,
        pan: { x: 0, y: 0 },
      },
    })),

  // UI state
  isAnalyzing: false,
  setIsAnalyzing: (v) => set({ isAnalyzing: v }),

  analysisError: null,
  setAnalysisError: (e) => set({ analysisError: e }),
}))

export default useStore
