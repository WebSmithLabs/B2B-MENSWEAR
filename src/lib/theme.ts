export const DEFAULT_ACCENT_COLOR = '#E50914';
export const DEFAULT_HERO_IMAGE_URL =
  'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=1600&q=80';

export const THEME_ACCENT_STORAGE_KEY = 'b2b_mens_wear_accent_hint';
export const SITE_SETTINGS_BROADCAST_CHANNEL = 'b2b-site-settings-sync';

export interface AccentPreset {
  name: string;
  hex: string;
}

export const ACCENT_PRESETS: AccentPreset[] = [
  { name: 'Signature Crimson', hex: '#E50914' },
  { name: 'Imperial Burgundy', hex: '#881337' },
  { name: 'Royal Emerald', hex: '#047857' },
  { name: 'Midnight Navy', hex: '#1D4ED8' },
  { name: 'Burnt Sienna', hex: '#C2410C' },
  { name: 'Gilded Amber', hex: '#D97706' },
  { name: 'Royal Violet', hex: '#6D28D9' },
  { name: 'Oceanic Teal', hex: '#0F766E' },
  { name: 'Crimson Rose', hex: '#BE123C' },
  { name: 'Slate Indigo', hex: '#4338CA' },
  { name: 'Forest Olive', hex: '#3F6212' },
  { name: 'Espresso Bronze', hex: '#92400E' },
];

export function normalizeHexColor(
  input: unknown,
  fallback: string = DEFAULT_ACCENT_COLOR
): string {
  const raw = String(input ?? '').trim();
  const match = raw.match(/^#?([0-9a-fA-F]{6})$/);
  if (!match) return fallback.toUpperCase();
  return `#${match[1].toUpperCase()}`;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = normalizeHexColor(hex).slice(1);
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((c) => c.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

/**
 * Converts RGB (0..255) to HSV (h: 0..360, s: 0..100, v: 0..100).
 */
export function rgbToHsv(r: number, g: number, b: number): { h: number; s: number; v: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;

  let h = 0;
  if (delta !== 0) {
    if (max === rn) {
      h = 60 * (((gn - bn) / delta) % 6);
    } else if (max === gn) {
      h = 60 * ((bn - rn) / delta + 2);
    } else {
      h = 60 * ((rn - gn) / delta + 4);
    }
  }
  if (h < 0) h += 360;

  const s = max === 0 ? 0 : (delta / max) * 100;
  const v = max * 100;
  return { h: Math.round(h), s: Math.round(s), v: Math.round(v) };
}

/**
 * Converts HSV (h: 0..360, s: 0..100, v: 0..100) to RGB (0..255).
 */
export function hsvToRgb(h: number, s: number, v: number): { r: number; g: number; b: number } {
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const vn = Math.max(0, Math.min(100, v)) / 100;
  const hn = ((h % 360) + 360) % 360;

  const c = vn * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = vn - c;

  let rp = 0;
  let gp = 0;
  let bp = 0;
  if (hn < 60) [rp, gp, bp] = [c, x, 0];
  else if (hn < 120) [rp, gp, bp] = [x, c, 0];
  else if (hn < 180) [rp, gp, bp] = [0, c, x];
  else if (hn < 240) [rp, gp, bp] = [0, x, c];
  else if (hn < 300) [rp, gp, bp] = [x, 0, c];
  else [rp, gp, bp] = [c, 0, x];

  return {
    r: Math.round((rp + m) * 255),
    g: Math.round((gp + m) * 255),
    b: Math.round((bp + m) * 255),
  };
}

function mixRgb(
  base: { r: number; g: number; b: number },
  target: { r: number; g: number; b: number },
  weight: number
): { r: number; g: number; b: number } {
  const w = Math.max(0, Math.min(1, weight));
  return {
    r: Math.round(base.r * (1 - w) + target.r * w),
    g: Math.round(base.g * (1 - w) + target.g * w),
    b: Math.round(base.b * (1 - w) + target.b * w),
  };
}

function relativeLuminance({ r, g, b }: { r: number; g: number; b: number }): number {
  const channel = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function deriveAccentPalette(hexInput: string) {
  const accentHex = normalizeHexColor(hexInput);
  const accent = hexToRgb(accentHex);
  const black = { r: 0, g: 0, b: 0 };
  const white = { r: 255, g: 255, b: 255 };

  const hover = mixRgb(accent, black, 0.14);
  const dark = mixRgb(accent, black, 0.34);
  const light = mixRgb(accent, white, 0.92);
  const onAccentHex = relativeLuminance(accent) > 0.45 ? '#111111' : '#FFFFFF';

  return {
    accentHex,
    accentRgb: `${accent.r} ${accent.g} ${accent.b}`,
    hoverHex: rgbToHex(hover.r, hover.g, hover.b),
    hoverRgb: `${hover.r} ${hover.g} ${hover.b}`,
    darkHex: rgbToHex(dark.r, dark.g, dark.b),
    darkRgb: `${dark.r} ${dark.g} ${dark.b}`,
    lightHex: rgbToHex(light.r, light.g, light.b),
    lightRgb: `${light.r} ${light.g} ${light.b}`,
    onAccentHex,
  };
}

/**
 * Applies the store's live accent color variables to `<html>` so every
 * Tailwind `brand-red` utility, button, highlight, and scrollbar updates immediately.
 */
export function applyAccentThemeToDocument(hexInput: string, persistHint = true): void {
  if (typeof document === 'undefined') return;
  const palette = deriveAccentPalette(hexInput);
  const root = document.documentElement;
  root.style.setProperty('--brand-accent-rgb', palette.accentRgb);
  root.style.setProperty('--brand-accent-hover-rgb', palette.hoverRgb);
  root.style.setProperty('--brand-accent-light-rgb', palette.lightRgb);
  root.style.setProperty('--brand-accent-dark-rgb', palette.darkRgb);
  root.style.setProperty('--brand-on-accent', palette.onAccentHex);
  root.style.setProperty('--brand-red', palette.accentHex);
  root.style.setProperty('--brand-red-hover', palette.hoverHex);

  if (persistHint) {
    try {
      localStorage.setItem(THEME_ACCENT_STORAGE_KEY, palette.accentHex);
    } catch {
      // Ignore storage errors in restricted browsing contexts
    }
  }
}

export function getPresetDisplayName(hexInput: string): string {
  const clean = normalizeHexColor(hexInput);
  const exact = ACCENT_PRESETS.find((p) => p.hex === clean);
  if (exact) return exact.name;

  const { r, g, b } = hexToRgb(clean);
  const { h, s, v } = rgbToHsv(r, g, b);
  if (s < 12) {
    if (v < 25) return 'Custom Onyx';
    if (v < 65) return 'Custom Slate';
    return 'Custom Ivory';
  }
  if (h < 15 || h >= 345) return 'Custom Crimson';
  if (h < 40) return 'Custom Terracotta';
  if (h < 65) return 'Custom Amber Gold';
  if (h < 155) return 'Custom Emerald';
  if (h < 195) return 'Custom Teal';
  if (h < 250) return 'Custom Cobalt';
  if (h < 290) return 'Custom Violet';
  return 'Custom Rose';
}

export function sanitizeCtaLink(input: unknown, fallback: string): string {
  const raw = String(input ?? '').trim();
  if (!raw) return fallback;
  if (raw.startsWith('/') && !raw.startsWith('//')) return raw;
  if (/^https?:\/\//i.test(raw)) return raw;
  return fallback;
}
