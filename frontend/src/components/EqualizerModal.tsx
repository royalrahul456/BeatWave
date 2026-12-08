import React from 'react';
import { X, Sliders, RotateCcw, Sparkles } from 'lucide-react';
import { ThemeConfig } from '../types';

export type EqPresetId = 'balanced' | 'bassBoost' | 'trebleBoost' | 'vocal' | 'rock' | 'pop' | 'electronic';

export const EQ_PRESETS: Record<EqPresetId, { label: string; gains: number[] }> = {
  balanced: { label: 'Balanced', gains: [0, 0, 0, 0, 0] },
  bassBoost: { label: 'Bass Boost', gains: [8, 5, 1, -1, -2] },
  trebleBoost: { label: 'Treble Boost', gains: [-2, 0, 2, 5, 8] },
  vocal: { label: 'Vocal', gains: [-3, 1, 5, 4, 0] },
  rock: { label: 'Rock', gains: [5, 2, -2, 3, 6] },
  pop: { label: 'Pop', gains: [-1, 3, 5, 3, -1] },
  electronic: { label: 'Electronic', gains: [6, 3, 0, 3, 7] },
};

export const EQ_BANDS = ['60Hz', '230Hz', '910Hz', '3.6kHz', '14kHz'];

interface EqualizerModalProps {
  isOpen: boolean;
  onClose: () => void;
  theme: ThemeConfig;
  enabled: boolean;
  onToggleEnabled: (val: boolean) => void;
  activePreset: EqPresetId | 'custom';
  gains: number[];
  onSelectPreset: (preset: EqPresetId) => void;
  onChangeBand: (index: number, value: number) => void;
}

export const EqualizerModal: React.FC<EqualizerModalProps> = ({
  isOpen,
  onClose,
  theme,
  enabled,
  onToggleEnabled,
  activePreset,
  gains,
  onSelectPreset,
  onChangeBand,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-md p-0 sm:p-4 animate-fade-in">
      <div className="w-full max-w-md apple-glass p-5 rounded-t-[36px] sm:rounded-[36px] border border-white/15 shadow-2xl space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-2xl flex items-center justify-center"
              style={{ backgroundColor: `${theme.primary}25`, color: theme.primary }}
            >
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Sound Equalizer</h3>
              <p className="text-[11px] text-gray-400">5-Band Audio Engine (from Musify)</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onToggleEnabled(!enabled)}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${
                enabled ? 'text-black' : 'bg-white/10 text-gray-400'
              }`}
              style={enabled ? { backgroundColor: theme.primary } : {}}
            >
              {enabled ? 'ON' : 'OFF'}
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full apple-glass-pill flex items-center justify-center text-gray-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Presets */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-gray-400">
            <span className="flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" style={{ color: theme.primary }} />
              Presets
            </span>
            <button
              onClick={() => onSelectPreset('balanced')}
              className="flex items-center gap-1 text-[11px] hover:text-white transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          </div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {(Object.keys(EQ_PRESETS) as EqPresetId[]).map((pid) => {
              const active = activePreset === pid;
              return (
                <button
                  key={pid}
                  onClick={() => onSelectPreset(pid)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                    active ? 'text-black font-bold' : 'apple-glass-pill text-gray-300 hover:text-white'
                  }`}
                  style={active ? { backgroundColor: theme.primary, boxShadow: `0 0 14px ${theme.glow}` } : {}}
                >
                  {EQ_PRESETS[pid].label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 5-Band Sliders */}
        <div className={`p-4 rounded-2xl apple-glass-card space-y-3 transition-opacity ${enabled ? 'opacity-100' : 'opacity-45 pointer-events-none'}`}>
          {EQ_BANDS.map((band, idx) => (
            <div key={band} className="flex items-center gap-3">
              <span className="w-12 text-xs font-mono text-gray-300">{band}</span>
              <input
                type="range"
                min={-12}
                max={12}
                step={1}
                value={gains[idx] ?? 0}
                onChange={(e) => onChangeBand(idx, Number(e.target.value))}
                className="flex-1 h-1.5 bg-gray-800 rounded-lg cursor-pointer accent-cyan-400"
                style={{ accentColor: theme.primary }}
              />
              <span className="w-11 text-right text-xs font-mono font-bold" style={{ color: theme.primary }}>
                {gains[idx] > 0 ? `+${gains[idx]}` : gains[idx]} dB
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
