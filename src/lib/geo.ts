import { DeliveryProvider, ThresholdOperator } from '@/types';

export const INDIAN_PINCODE_REGEX = /^[1-9][0-9]{5}$/;

export function normalizePincode(input: string | null | undefined): string {
  return String(input ?? '').replace(/\D/g, '').slice(0, 6);
}

export function isValidIndianPincode(pincode: string | null | undefined): boolean {
  return INDIAN_PINCODE_REGEX.test(String(pincode ?? '').trim());
}

export function isValidLatitude(lat: unknown): lat is number {
  return typeof lat === 'number' && Number.isFinite(lat) && lat >= -90 && lat <= 90;
}

export function isValidLongitude(lon: unknown): lon is number {
  return typeof lon === 'number' && Number.isFinite(lon) && lon >= -180 && lon <= 180;
}

/**
 * Calculates straight-line distance in kilometers between two GPS points
 * using the Haversine formula.
 */
export function calculateHaversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const EARTH_RADIUS_KM = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = EARTH_RADIUS_KM * c;

  return Math.round(distance * 100) / 100;
}

export function matchesFreeShippingThreshold(
  amount: number,
  threshold: number,
  operator: ThresholdOperator
): boolean {
  if (operator === 'gte') {
    return amount >= threshold;
  }
  return amount > threshold;
}

export function formatThresholdRuleLabel(threshold: number, operator: ThresholdOperator): string {
  const symbol = operator === 'gte' ? '₹' + threshold.toLocaleString('en-IN') + ' or more' : 'above ₹' + threshold.toLocaleString('en-IN');
  return `Free courier shipping on orders ${symbol}`;
}

const OFFICIAL_COURIER_PAGES: Record<string, { label: string; url: string }> = {
  st_courier: {
    label: 'ST Courier Official Website',
    url: 'https://www.stcourier.com/',
  },
  professional_courier: {
    label: 'The Professional Couriers Official Website',
    url: 'https://www.tpcindia.com/',
  },
  india_post: {
    label: 'India Post Official Website',
    url: 'https://www.indiapost.gov.in/',
  },
};

/**
 * Constructs a safe HTTPS tracking link ONLY when an explicit URL or template
 * containing `{tracking_number}` has been configured. Never invents query params.
 */
export function buildSafeTrackingLink(params: {
  trackingNumber?: string | null;
  explicitTrackingUrl?: string | null;
  trackingUrlTemplate?: string | null;
  officialTrackingPage?: string | null;
  providerCode?: string | null;
  providers?: DeliveryProvider[];
}): {
  directTrackingUrl: string | null;
  officialPortalUrl: string | null;
  officialPortalLabel: string;
} {
  const cleanTracking = (params.trackingNumber || '').trim();
  const explicit = (params.explicitTrackingUrl || '').trim();

  const matchedProvider = params.providers?.find((p) => p.code === params.providerCode);
  const template = (params.trackingUrlTemplate ?? matchedProvider?.trackingUrlTemplate ?? '').trim();
  const officialPage =
    (params.officialTrackingPage ?? matchedProvider?.officialTrackingPage ?? '').trim() ||
    OFFICIAL_COURIER_PAGES[params.providerCode || '']?.url ||
    null;

  const officialLabel =
    OFFICIAL_COURIER_PAGES[params.providerCode || '']?.label ||
    (matchedProvider?.displayName ? `${matchedProvider.displayName} Official Website` : 'Official Courier Website');

  let directTrackingUrl: string | null = null;
  if (explicit && explicit.startsWith('https://')) {
    directTrackingUrl = explicit;
  } else if (cleanTracking && template && template.startsWith('https://')) {
    if (template.includes('{tracking_number}')) {
      directTrackingUrl = template.replace(/\{tracking_number\}/g, encodeURIComponent(cleanTracking));
    }
  }

  return {
    directTrackingUrl,
    officialPortalUrl: officialPage && officialPage.startsWith('https://') ? officialPage : null,
    officialPortalLabel: officialLabel,
  };
}
