'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  ACCENT_PRESETS,
  DEFAULT_ACCENT_COLOR,
  deriveAccentPalette,
  getPresetDisplayName,
  hexToRgb,
  hsvToRgb,
  normalizeHexColor,
  rgbToHex,
  rgbToHsv,
} from '@/lib/theme';
import { Check, Pipette, RotateCcw } from 'lucide-react';

interface InteractiveColorChooserProps {
  value: string;
  onChange: (nextHex: string) => void;
}

export const InteractiveColorChooser: React.FC<InteractiveColorChooserProps> = ({
  value,
  onChange,
}) => {
  const normalizedHex = normalizeHexColor(value, DEFAULT_ACCENT_COLOR);
  const initialRgb = hexToRgb(normalizedHex);
  const initialHsv = rgbToHsv(initialRgb.r, initialRgb.g, initialRgb.b);

  const [hsv, setHsv] = useState<{ h: number; s: number; v: number }>(initialHsv);
  const satAreaRef = useRef<HTMLDivElement | null>(null);
  const hueBarRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef<'sat' | 'hue' | null>(null);

  // Sync internal HSV state if caller updates value externally (preset click / reset / DB load)
  useEffect(() => {
    const currentRgb = hsvToRgb(hsv.h, hsv.s, hsv.v);
    const currentHex = rgbToHex(currentRgb.r, currentRgb.g, currentRgb.b);
    if (currentHex !== normalizedHex) {
      const targetRgb = hexToRgb(normalizedHex);
      setHsv(rgbToHsv(targetRgb.r, targetRgb.g, targetRgb.b));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [normalizedHex]);

  const commitHsv = useCallback(
    (nextHsv: { h: number; s: number; v: number }) => {
      setHsv(nextHsv);
      const rgb = hsvToRgb(nextHsv.h, nextHsv.s, nextHsv.v);
      onChange(rgbToHex(rgb.r, rgb.g, rgb.b));
    },
    [onChange]
  );

  const updateSaturationBrightnessFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const rect = satAreaRef.current?.getBoundingClientRect();
      if (!rect || rect.width === 0 || rect.height === 0) return;
      const s = Math.max(0, Math.min(100, Math.round(((clientX - rect.left) / rect.width) * 100)));
      const v = Math.max(
        0,
        Math.min(100, Math.round((1 - (clientY - rect.top) / rect.height) * 100))
      );
      commitHsv({ h: hsv.h, s, v });
    },
    [commitHsv, hsv.h]
  );

  const updateHueFromPointer = useCallback(
    (clientX: number) => {
      const rect = hueBarRef.current?.getBoundingClientRect();
      if (!rect || rect.width === 0) return;
      const h = Math.max(0, Math.min(359, Math.round(((clientX - rect.left) / rect.width) * 359)));
      commitHsv({ h, s: hsv.s, v: hsv.v });
    },
    [commitHsv, hsv.s, hsv.v]
  );

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (draggingRef.current === 'sat') {
        updateSaturationBrightnessFromPointer(e.clientX, e.clientY);
      } else if (draggingRef.current === 'hue') {
        updateHueFromPointer(e.clientX);
      }
    };
    const handlePointerUp = () => {
      draggingRef.current = null;
    };
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [updateSaturationBrightnessFromPointer, updateHueFromPointer]);

  const pureHueRgb = hsvToRgb(hsv.h, 100, 100);
  const pureHueCss = `rgb(${pureHueRgb.r}, ${pureHueRgb.g}, ${pureHueRgb.b})`;
  const palette = deriveAccentPalette(normalizedHex);
  const displayName = getPresetDisplayName(normalizedHex);

  return (
    <div className="space-y-4">
      {/* Live Chosen Color Header Card (Visual swatches only — no hex textbox) */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-neutral-50 border border-neutral-200">
        <div className="flex items-center gap-3">
          <div
            className="w-11 h-11 rounded-full border-2 border-white shadow-md ring-1 ring-neutral-300 shrink-0 transition-colors"
            style={{ backgroundColor: palette.accentHex }}
            aria-label={`Selected accent color ${displayName}`}
          />
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400 block">
              Selected Accent Tone
            </span>
            <span className="text-sm font-black text-brand-black uppercase tracking-tight">
              {displayName}
            </span>
            <div className="flex items-center gap-1.5 mt-1">
              <span className="text-[10px] text-neutral-500">Auto Shades:</span>
              <span
                className="w-3.5 h-3.5 rounded-full border border-neutral-300"
                style={{ backgroundColor: palette.lightHex }}
                title="Light tint"
              />
              <span
                className="w-3.5 h-3.5 rounded-full border border-neutral-300"
                style={{ backgroundColor: palette.accentHex }}
                title="Primary accent"
              />
              <span
                className="w-3.5 h-3.5 rounded-full border border-neutral-300"
                style={{ backgroundColor: palette.hoverHex }}
                title="Hover shade"
              />
              <span
                className="w-3.5 h-3.5 rounded-full border border-neutral-300"
                style={{ backgroundColor: palette.darkHex }}
                title="Deep shade"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label
            className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 border border-neutral-300 bg-white hover:border-brand-black text-[11px] font-bold uppercase tracking-wider text-brand-black transition-colors"
            title="Open browser system color picker"
          >
            <Pipette className="w-3.5 h-3.5" />
            <span>Color Wheel</span>
            <input
              type="color"
              value={normalizedHex}
              onChange={(e) => onChange(normalizeHexColor(e.target.value))}
              className="sr-only"
              aria-label="System interactive color wheel"
            />
          </label>

          {normalizedHex !== DEFAULT_ACCENT_COLOR && (
            <button
              type="button"
              onClick={() => onChange(DEFAULT_ACCENT_COLOR)}
              className="inline-flex items-center gap-1 px-2.5 py-2 border border-neutral-300 bg-white hover:bg-neutral-100 text-[11px] font-bold uppercase tracking-wider text-neutral-700"
              title="Reset to default Signature Crimson"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Interactive 2D Spectrum Field (Saturation × Brightness) */}
      <div className="space-y-2.5">
        <div
          ref={satAreaRef}
          role="slider"
          aria-label="Color saturation and brightness picker"
          aria-valuetext={`${displayName}, brightness ${hsv.v}%`}
          tabIndex={0}
          onPointerDown={(e) => {
            draggingRef.current = 'sat';
            updateSaturationBrightnessFromPointer(e.clientX, e.clientY);
          }}
          className="relative w-full h-44 rounded-sm cursor-crosshair select-none touch-none border border-neutral-300 overflow-hidden shadow-inner"
          style={{
            backgroundColor: pureHueCss,
            backgroundImage:
              'linear-gradient(to top, #000000, rgba(0,0,0,0)), linear-gradient(to right, #ffffff, rgba(255,255,255,0))',
          }}
        >
          <div
            className="absolute w-4 h-4 -ml-2 -mt-2 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(0,0,0,0.65)] pointer-events-none"
            style={{
              left: `${hsv.s}%`,
              top: `${100 - hsv.v}%`,
              backgroundColor: palette.accentHex,
            }}
          />
        </div>

        {/* Interactive Rainbow Hue Bar */}
        <div
          ref={hueBarRef}
          role="slider"
          aria-label="Color hue slider"
          aria-valuemin={0}
          aria-valuemax={359}
          aria-valuenow={hsv.h}
          tabIndex={0}
          onPointerDown={(e) => {
            draggingRef.current = 'hue';
            updateHueFromPointer(e.clientX);
          }}
          className="relative w-full h-5 rounded-full cursor-pointer select-none touch-none border border-neutral-300 shadow-inner"
          style={{
            background:
              'linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)',
          }}
        >
          <div
            className="absolute top-1/2 w-5 h-5 -ml-2.5 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(0,0,0,0.65)] pointer-events-none"
            style={{
              left: `${(hsv.h / 359) * 100}%`,
              backgroundColor: pureHueCss,
            }}
          />
        </div>
      </div>

      {/* Curated Fashion Swatches Grid */}
      <div>
        <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 block mb-2">
          Quick Fashion Accent Swatches
        </span>
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {ACCENT_PRESETS.map((preset) => {
            const isSelected = preset.hex === normalizedHex;
            return (
              <button
                key={preset.hex}
                type="button"
                onClick={() => onChange(preset.hex)}
                className={`flex items-center gap-2 px-2.5 py-2 border text-left transition-all ${
                  isSelected
                    ? 'border-brand-black bg-neutral-100 ring-1 ring-brand-black'
                    : 'border-neutral-200 bg-white hover:border-neutral-400'
                }`}
              >
                <span
                  className="w-5 h-5 rounded-full shrink-0 border border-black/15 flex items-center justify-center shadow-sm"
                  style={{ backgroundColor: preset.hex }}
                >
                  {isSelected && (
                    <Check
                      className="w-3 h-3"
                      style={{ color: deriveAccentPalette(preset.hex).onAccentHex }}
                    />
                  )}
                </span>
                <span className="text-[10px] font-bold text-brand-black truncate">
                  {preset.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
