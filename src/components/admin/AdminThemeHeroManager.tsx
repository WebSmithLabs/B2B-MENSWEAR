'use client';

import React, { useState, useEffect } from 'react';
import { apiRequest } from '@/lib/apiClient';
import { useStore } from '@/context/StoreContext';
import { SiteSettings } from '@/types';
import { InteractiveColorChooser } from '@/components/admin/InteractiveColorChooser';
import { uploadImageToStorage } from '@/lib/storage';
import {
  DEFAULT_ACCENT_COLOR,
  DEFAULT_HERO_IMAGE_URL,
  applyAccentThemeToDocument,
  deriveAccentPalette,
  normalizeHexColor,
} from '@/lib/theme';
import {
  CheckCircle2,
  ImagePlus,
  Loader2,
  Palette,
  RotateCcw,
  Save,
  Sparkles,
  Type,
  AlertCircle,
} from 'lucide-react';

const CTA_ROUTE_SUGGESTIONS = [
  { label: 'Shop All Products (/shop)', value: '/shop' },
  { label: 'All Categories (/categories)', value: '/categories' },
  { label: 'New Arrivals (/shop?filter=new)', value: '/shop?filter=new' },
  { label: 'Best Sellers (/shop?filter=best)', value: '/shop?filter=best' },
  { label: 'About Us (/about)', value: '/about' },
  { label: 'Contact Us (/contact)', value: '/contact' },
];

export const AdminThemeHeroManager: React.FC = () => {
  const {
    siteSettings,
    banners,
    applyLocalSiteSettings,
    refreshDeliveryConfig,
    showToast,
  } = useStore();

  const [form, setForm] = useState<SiteSettings>(siteSettings);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingHeroImage, setIsUploadingHeroImage] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  useEffect(() => {
    apiRequest<{ siteSettings: SiteSettings }>('/api/admin/delivery/settings')
      .then((res) => {
        if (res.ok && res.data?.siteSettings) {
          setForm(res.data.siteSettings);
          setHasUnsavedChanges(false);
        }
      })
      .finally(() => setIsLoading(false));
  }, []);

  const savedAccentRef = React.useRef(siteSettings.accentColor || DEFAULT_ACCENT_COLOR);

  useEffect(() => {
    savedAccentRef.current = siteSettings.accentColor || DEFAULT_ACCENT_COLOR;
  }, [siteSettings.accentColor]);

  // Revert CSS document preview back to saved DB theme only when leaving the tab
  useEffect(() => {
    return () => {
      applyAccentThemeToDocument(savedAccentRef.current, false);
    };
  }, []);

  const updateField = <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) => {
    setHasUnsavedChanges(true);
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'accentColor' && typeof value === 'string') {
        applyAccentThemeToDocument(value, false);
      }
      return next;
    });
  };

  const handleHeroImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingHeroImage(true);
    try {
      const publicUrl = await uploadImageToStorage(file, 'banners');
      updateField('heroImageUrl', publicUrl);
      showToast('Hero background image uploaded', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Image upload failed', 'error');
    } finally {
      setIsUploadingHeroImage(false);
      e.target.value = '';
    }
  };

  const handleSaveThemeAndHero = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const payload: Partial<SiteSettings> = {
        accentColor: normalizeHexColor(form.accentColor, DEFAULT_ACCENT_COLOR),
        heroBadge: form.heroBadge,
        heroTitle: form.heroTitle,
        heroHighlightWord: form.heroHighlightWord,
        heroSubtitle: form.heroSubtitle,
        heroPrimaryCtaText: form.heroPrimaryCtaText,
        heroPrimaryCtaLink: form.heroPrimaryCtaLink,
        heroSecondaryCtaText: form.heroSecondaryCtaText,
        heroSecondaryCtaLink: form.heroSecondaryCtaLink,
        heroImageUrl: form.heroImageUrl || DEFAULT_HERO_IMAGE_URL,
        editorialAtelierBadge: form.editorialAtelierBadge,
        editorialAtelierText: form.editorialAtelierText,
        editorialEyebrow: form.editorialEyebrow,
        editorialTitle: form.editorialTitle,
        editorialSubtitle: form.editorialSubtitle,
      };

      const res = await apiRequest<{ siteSettings: SiteSettings }>('/api/admin/delivery/settings', {
        method: 'PUT',
        body: JSON.stringify({ siteSettings: payload }),
      });

      if (!res.ok || !res.data?.siteSettings) {
        showToast(res.data?.error || 'Failed to save theme and hero settings', 'error');
        return;
      }

      setForm(res.data.siteSettings);
      setHasUnsavedChanges(false);
      applyLocalSiteSettings(res.data.siteSettings);
      await refreshDeliveryConfig();
      showToast('Website theme & hero slogans published live to all users!', 'success');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white p-10 border border-neutral-200 flex items-center justify-center gap-2 text-xs font-bold uppercase text-neutral-500">
        <Loader2 className="w-4 h-4 animate-spin text-brand-red" /> Loading Website Theme &amp; Hero Settings...
      </div>
    );
  }

  const palette = deriveAccentPalette(form.accentColor);
  const activeBannerCount = banners.filter((b) => b.isActive).length;
  const titleWords = Array.from(
    new Set(
      (form.heroTitle || '')
        .split(/\s+/)
        .map((w) => w.replace(/[^a-zA-Z0-9'-]/g, ''))
        .filter((w) => w.length >= 2)
    )
  ).slice(0, 8);

  const renderPreviewHeadline = (title: string, highlight: string) => {
    const cleanWord = (highlight || '').trim();
    if (!cleanWord) return title;
    const escaped = cleanWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escaped})`, 'gi');
    const parts = title.split(regex);
    if (parts.length <= 1) return title;
    return parts.map((part, i) =>
      part.toLowerCase() === cleanWord.toLowerCase() ? (
        <span key={i} style={{ color: palette.accentHex }}>
          {part}
        </span>
      ) : (
        <React.Fragment key={i}>{part}</React.Fragment>
      )
    );
  };

  return (
    <form onSubmit={handleSaveThemeAndHero} className="space-y-6 animate-fade-in">
      {/* Top Action Header */}
      <div className="bg-white p-5 border border-neutral-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Palette className="w-4 h-4 text-brand-red" />
            <h3 className="text-sm font-black uppercase tracking-wider text-brand-black">
              Website Theme &amp; Hero Slogans
            </h3>
            {hasUnsavedChanges ? (
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-amber-100 text-amber-800 border border-amber-300">
                Unsaved Preview
              </span>
            ) : (
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-green-50 text-green-700 border border-green-200 inline-flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Synced Live
              </span>
            )}
          </div>
          <p className="text-xs text-neutral-500 mt-1">
            Customize your store&apos;s accent colour and homepage hero slogans. Saving publishes instantly via Supabase Realtime to every active shopper.
          </p>
        </div>

        <button
          type="submit"
          disabled={isSaving}
          className="btn-red py-3 px-6 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shrink-0 disabled:opacity-50"
        >
          {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {isSaving ? 'Publishing Live...' : 'Save & Publish Live'}
        </button>
      </div>

      {activeBannerCount > 0 && (
        <div className="p-4 bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <strong>Note on Custom Hero Banners:</strong> You currently have{' '}
            <strong>{activeBannerCount}</strong> active custom banner(s) in the{' '}
            <strong>Hero Banners</strong> tab. Custom active banners take priority over the primary Hero slide below, while Highlighted Word &amp; Accent Colour still apply across all slides.
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN: Interactive Color Chooser + Hero Image & CTA */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white p-6 border border-neutral-200 shadow-sm space-y-4">
            <h4 className="text-xs font-black uppercase tracking-wider text-brand-black border-b pb-2 flex items-center gap-2">
              <Palette className="w-4 h-4 text-brand-red" /> 1. Interactive Accent Colour Chooser
            </h4>
            <p className="text-[11px] text-neutral-500">
              Drag the color canvas, slide the rainbow hue bar, pick a swatch, or open the color wheel. All storefront buttons, badges, highlights, and accents update live.
            </p>
            <InteractiveColorChooser
              value={form.accentColor}
              onChange={(hex) => updateField('accentColor', hex)}
            />
          </div>

          <div className="bg-white p-6 border border-neutral-200 shadow-sm space-y-4 text-xs">
            <h4 className="text-xs font-black uppercase tracking-wider text-brand-black border-b pb-2 flex items-center gap-2">
              <ImagePlus className="w-4 h-4 text-brand-red" /> 2. Hero Background Image &amp; Buttons
            </h4>

            <div>
              <label className="font-bold uppercase text-brand-black block mb-1.5">
                Hero Photo
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 bg-neutral-100 hover:bg-neutral-200 border border-neutral-300 font-bold uppercase text-[11px] text-brand-black">
                  {isUploadingHeroImage ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ImagePlus className="w-3.5 h-3.5" />
                  )}
                  <span>{isUploadingHeroImage ? 'Uploading...' : 'Upload Hero Photo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleHeroImageUpload}
                    disabled={isUploadingHeroImage}
                    className="sr-only"
                  />
                </label>

                {form.heroImageUrl !== DEFAULT_HERO_IMAGE_URL && (
                  <button
                    type="button"
                    onClick={() => updateField('heroImageUrl', DEFAULT_HERO_IMAGE_URL)}
                    className="inline-flex items-center gap-1 px-2.5 py-2 border border-neutral-300 hover:bg-neutral-100 text-[11px] font-bold uppercase text-neutral-600"
                  >
                    <RotateCcw className="w-3 h-3" /> Default Image
                  </button>
                )}
              </div>
              <input
                type="url"
                value={form.heroImageUrl}
                onChange={(e) => updateField('heroImageUrl', e.target.value)}
                placeholder="https://..."
                className="w-full border p-2.5 mt-2 bg-neutral-50 text-[11px] font-mono"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-neutral-100">
              <div>
                <label className="font-bold uppercase text-brand-black block mb-1">
                  Primary Button Label
                </label>
                <input
                  type="text"
                  required
                  value={form.heroPrimaryCtaText}
                  onChange={(e) => updateField('heroPrimaryCtaText', e.target.value)}
                  placeholder="Shop Now"
                  className="w-full border p-2.5 bg-neutral-50"
                />
              </div>
              <div>
                <label className="font-bold uppercase text-brand-black block mb-1">
                  Primary Button Link
                </label>
                <select
                  value={
                    CTA_ROUTE_SUGGESTIONS.some((r) => r.value === form.heroPrimaryCtaLink)
                      ? form.heroPrimaryCtaLink
                      : '__custom__'
                  }
                  onChange={(e) => {
                    if (e.target.value !== '__custom__') {
                      updateField('heroPrimaryCtaLink', e.target.value);
                    }
                  }}
                  className="w-full border p-2.5 bg-neutral-50"
                >
                  {CTA_ROUTE_SUGGESTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                  {!CTA_ROUTE_SUGGESTIONS.some((r) => r.value === form.heroPrimaryCtaLink) && (
                    <option value="__custom__">Custom ({form.heroPrimaryCtaLink})</option>
                  )}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold uppercase text-brand-black block mb-1">
                  Secondary Button Label
                </label>
                <input
                  type="text"
                  value={form.heroSecondaryCtaText}
                  onChange={(e) => updateField('heroSecondaryCtaText', e.target.value)}
                  placeholder="Explore Collection (leave blank to hide)"
                  className="w-full border p-2.5 bg-neutral-50"
                />
              </div>
              <div>
                <label className="font-bold uppercase text-brand-black block mb-1">
                  Secondary Button Link
                </label>
                <select
                  value={
                    CTA_ROUTE_SUGGESTIONS.some((r) => r.value === form.heroSecondaryCtaLink)
                      ? form.heroSecondaryCtaLink
                      : '__custom__'
                  }
                  onChange={(e) => {
                    if (e.target.value !== '__custom__') {
                      updateField('heroSecondaryCtaLink', e.target.value);
                    }
                  }}
                  className="w-full border p-2.5 bg-neutral-50"
                >
                  {CTA_ROUTE_SUGGESTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                  {!CTA_ROUTE_SUGGESTIONS.some((r) => r.value === form.heroSecondaryCtaLink) && (
                    <option value="__custom__">Custom ({form.heroSecondaryCtaLink})</option>
                  )}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Live Hero Preview + Hero Text/Slogan Editors */}
        <div className="lg:col-span-7 space-y-6">
          {/* Real-Time Visual Storefront Preview */}
          <div className="bg-white p-5 border border-neutral-200 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-brand-black flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-brand-red" /> Live Storefront Hero Preview
              </span>
              <span className="text-[10px] font-semibold text-neutral-500">
                Updates live across the admin preview before publishing
              </span>
            </div>

            <div className="relative rounded-sm overflow-hidden bg-neutral-900 min-h-[250px] p-6 sm:p-8 flex flex-col justify-center items-start text-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={form.heroImageUrl || DEFAULT_HERO_IMAGE_URL}
                alt="Hero preview"
                className="absolute inset-0 w-full h-full object-cover object-top brightness-[0.65]"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/45 to-transparent" />

              <div className="relative z-10 max-w-lg space-y-3">
                {form.heroBadge.trim() && (
                  <span
                    className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.22em] px-3 py-1"
                    style={{
                      backgroundColor: palette.accentHex,
                      color: palette.onAccentHex,
                    }}
                  >
                    <Sparkles className="w-3 h-3" />
                    {form.heroBadge}
                  </span>
                )}

                <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight font-display leading-tight text-white">
                  {renderPreviewHeadline(
                    form.heroTitle || 'STYLE THAT DEFINES YOU.',
                    form.heroHighlightWord
                  )}
                </h2>

                <p className="text-xs sm:text-sm text-neutral-200 leading-relaxed">
                  {form.heroSubtitle}
                </p>

                <div className="flex flex-wrap gap-2.5 pt-1">
                  <span
                    className="px-4 py-2 text-[11px] font-bold uppercase tracking-wider inline-block"
                    style={{
                      backgroundColor: palette.accentHex,
                      color: palette.onAccentHex,
                    }}
                  >
                    {form.heroPrimaryCtaText || 'Shop Now'} &rarr;
                  </span>
                  {form.heroSecondaryCtaText.trim() && (
                    <span className="px-4 py-2 text-[11px] font-bold uppercase tracking-wider bg-white/10 border border-white/30 text-white">
                      {form.heroSecondaryCtaText}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Hero Page Headline & Slogan Fields */}
          <div className="bg-white p-6 border border-neutral-200 shadow-sm space-y-4 text-xs">
            <h4 className="text-xs font-black uppercase tracking-wider text-brand-black border-b pb-2 flex items-center gap-2">
              <Type className="w-4 h-4 text-brand-red" /> 3. Hero Page Headlines &amp; Slogans
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="font-bold uppercase text-brand-black block mb-1">
                  Hero Top Tagline / Badge
                </label>
                <input
                  type="text"
                  value={form.heroBadge}
                  onChange={(e) => updateField('heroBadge', e.target.value)}
                  placeholder="NEW SEASON"
                  className="w-full border p-2.5 bg-neutral-50"
                />
              </div>

              <div>
                <label className="font-bold uppercase text-brand-black block mb-1">
                  Accent Highlighted Word
                </label>
                <input
                  type="text"
                  value={form.heroHighlightWord}
                  onChange={(e) => updateField('heroHighlightWord', e.target.value)}
                  placeholder="DEFINES"
                  className="w-full border p-2.5 bg-neutral-50"
                />
                {titleWords.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {titleWords.map((word) => (
                      <button
                        key={word}
                        type="button"
                        onClick={() => updateField('heroHighlightWord', word)}
                        className={`px-1.5 py-0.5 text-[10px] border ${
                          form.heroHighlightWord.trim().toLowerCase() === word.toLowerCase()
                            ? 'bg-brand-black text-white border-brand-black'
                            : 'bg-neutral-50 text-neutral-600 border-neutral-200 hover:border-neutral-400'
                        }`}
                      >
                        {word}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="font-bold uppercase text-brand-black block mb-1">
                Hero Main Headline *
              </label>
              <input
                type="text"
                required
                value={form.heroTitle}
                onChange={(e) => updateField('heroTitle', e.target.value)}
                placeholder="STYLE THAT DEFINES YOU."
                className="w-full border p-2.5 bg-neutral-50 font-bold"
              />
            </div>

            <div>
              <label className="font-bold uppercase text-brand-black block mb-1">
                Hero Subtitle / Slogan
              </label>
              <textarea
                rows={2}
                value={form.heroSubtitle}
                onChange={(e) => updateField('heroSubtitle', e.target.value)}
                placeholder="Discover precision-tailored menswear crafted from Supima cotton, Italian wool and Japanese denim."
                className="w-full border p-2.5 bg-neutral-50"
              />
            </div>
          </div>

          {/* Craftsmanship / Heritage Slogan Section */}
          <div className="bg-white p-6 border border-neutral-200 shadow-sm space-y-4 text-xs">
            <h4 className="text-xs font-black uppercase tracking-wider text-brand-black border-b pb-2 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-brand-red" /> 4. Homepage Heritage &amp; Craftsmanship Slogans
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="font-bold uppercase text-brand-black block mb-1">
                  Section Eyebrow Slogan
                </label>
                <input
                  type="text"
                  value={form.editorialEyebrow}
                  onChange={(e) => updateField('editorialEyebrow', e.target.value)}
                  placeholder="The B2B Difference"
                  className="w-full border p-2.5 bg-neutral-50"
                />
              </div>

              <div>
                <label className="font-bold uppercase text-brand-black block mb-1">
                  Atelier Photo Label
                </label>
                <input
                  type="text"
                  value={form.editorialAtelierBadge}
                  onChange={(e) => updateField('editorialAtelierBadge', e.target.value)}
                  placeholder="Direct From Atelier"
                  className="w-full border p-2.5 bg-neutral-50"
                />
              </div>
            </div>

            <div>
              <label className="font-bold uppercase text-brand-black block mb-1">
                Craftsmanship Headline
              </label>
              <input
                type="text"
                value={form.editorialTitle}
                onChange={(e) => updateField('editorialTitle', e.target.value)}
                placeholder="Precision Engineering In Every Stitch"
                className="w-full border p-2.5 bg-neutral-50 font-semibold"
              />
            </div>

            <div>
              <label className="font-bold uppercase text-brand-black block mb-1">
                Brand Heritage Paragraph
              </label>
              <textarea
                rows={3}
                value={form.editorialSubtitle}
                onChange={(e) => updateField('editorialSubtitle', e.target.value)}
                className="w-full border p-2.5 bg-neutral-50"
              />
            </div>

            <div>
              <label className="font-bold uppercase text-brand-black block mb-1">
                Atelier Card Caption
              </label>
              <input
                type="text"
                value={form.editorialAtelierText}
                onChange={(e) => updateField('editorialAtelierText', e.target.value)}
                className="w-full border p-2.5 bg-neutral-50"
              />
            </div>
          </div>
        </div>
      </div>
    </form>
  );
};
