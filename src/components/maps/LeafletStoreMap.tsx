'use client';

import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export interface StoreMapProps {
  latitude: number | null;
  longitude: number | null;
  pickupRadiusKm?: number;
  storeName?: string;
  addressLabel?: string;
  customerLatitude?: number | null;
  customerLongitude?: number | null;
  interactive?: boolean;
  onSelectLocation?: (coords: { latitude: number; longitude: number }) => void;
  heightClassName?: string;
}

const DEFAULT_INDIA_CENTER: [number, number] = [20.5937, 78.9629];

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createStorePinIcon(): L.DivIcon {
  return L.divIcon({
    className: 'b2b-store-map-pin',
    html: `<div style="position:relative;width:32px;height:40px;display:flex;align-items:center;justify-content:center;">
      <svg viewBox="0 0 24 30" width="32" height="40" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 3px 6px rgba(0,0,0,0.4));">
        <path d="M12 0C5.37 0 0 5.37 0 12c0 8.25 12 18 12 18s12-9.75 12-18C24 5.37 18.63 0 12 0z" fill="#E50914"/>
        <circle cx="12" cy="11.5" r="4.5" fill="#FFFFFF"/>
      </svg>
    </div>`,
    iconSize: [32, 40],
    iconAnchor: [16, 40],
    popupAnchor: [0, -36],
  });
}

function createCustomerPinIcon(): L.DivIcon {
  return L.divIcon({
    className: 'b2b-customer-map-pin',
    html: `<div style="width:18px;height:18px;border-radius:9999px;background:#16a34a;border:3px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.4);"></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    popupAnchor: [0, -10],
  });
}

export default function LeafletStoreMap({
  latitude,
  longitude,
  pickupRadiusKm,
  storeName = 'B2B MENSWEAR Store',
  addressLabel = '',
  customerLatitude = null,
  customerLongitude = null,
  interactive = false,
  onSelectLocation,
  heightClassName = 'h-72',
}: StoreMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const storeMarkerRef = useRef<L.Marker | null>(null);
  const radiusCircleRef = useRef<L.Circle | null>(null);
  const customerMarkerRef = useRef<L.Marker | null>(null);
  const onSelectRef = useRef(onSelectLocation);
  onSelectRef.current = onSelectLocation;

  const hasStoreCoords =
    latitude != null &&
    longitude != null &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude);

  const hasCustomerCoords =
    customerLatitude != null &&
    customerLongitude != null &&
    Number.isFinite(customerLatitude) &&
    Number.isFinite(customerLongitude);

  // Initialize Leaflet map once on mount cleanly (StrictMode safe)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const initialCenter: [number, number] = hasStoreCoords
      ? [latitude as number, longitude as number]
      : DEFAULT_INDIA_CENTER;
    const initialZoom = hasStoreCoords ? 14 : 5;

    const map = L.map(el, {
      center: initialCenter,
      zoom: initialZoom,
      scrollWheelZoom: interactive,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    if (interactive) {
      map.on('click', (e: L.LeafletMouseEvent) => {
        onSelectRef.current?.({
          latitude: Number(e.latlng.lat.toFixed(6)),
          longitude: Number(e.latlng.lng.toFixed(6)),
        });
      });
    }

    mapRef.current = map;
    setTimeout(() => {
      map.invalidateSize();
    }, 100);

    return () => {
      map.remove();
      mapRef.current = null;
      storeMarkerRef.current = null;
      radiusCircleRef.current = null;
      customerMarkerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [interactive]);

  // Keep store pin, pickup circle, and optional customer pin in sync with props
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (hasStoreCoords) {
      const lat = latitude as number;
      const lng = longitude as number;
      const latLng: [number, number] = [lat, lng];

      if (!storeMarkerRef.current) {
        const marker = L.marker(latLng, {
          icon: createStorePinIcon(),
          draggable: interactive,
        }).addTo(map);

        if (interactive) {
          marker.on('dragend', () => {
            const pos = marker.getLatLng();
            onSelectRef.current?.({
              latitude: Number(pos.lat.toFixed(6)),
              longitude: Number(pos.lng.toFixed(6)),
            });
          });
        }
        storeMarkerRef.current = marker;
      } else {
        storeMarkerRef.current.setLatLng(latLng);
      }

      const popupLines = [
        `<strong style="text-transform:uppercase;font-size:11px;">${escapeHtml(storeName)}</strong>`,
        addressLabel ? `<div style="font-size:11px;color:#444;margin-top:2px;">${escapeHtml(addressLabel)}</div>` : '',
        interactive ? `<div style="font-size:10px;color:#E50914;margin-top:4px;">Drag marker or click map to adjust</div>` : '',
      ].filter(Boolean);
      storeMarkerRef.current.bindPopup(popupLines.join(''));

      if (pickupRadiusKm && pickupRadiusKm > 0) {
        const meters = pickupRadiusKm * 1000;
        if (!radiusCircleRef.current) {
          radiusCircleRef.current = L.circle(latLng, {
            radius: meters,
            color: '#E50914',
            fillColor: '#E50914',
            fillOpacity: 0.08,
            weight: 1.5,
          }).addTo(map);
        } else {
          radiusCircleRef.current.setLatLng(latLng);
          radiusCircleRef.current.setRadius(meters);
        }
      } else if (radiusCircleRef.current) {
        radiusCircleRef.current.remove();
        radiusCircleRef.current = null;
      }
    } else {
      if (storeMarkerRef.current) {
        storeMarkerRef.current.remove();
        storeMarkerRef.current = null;
      }
      if (radiusCircleRef.current) {
        radiusCircleRef.current.remove();
        radiusCircleRef.current = null;
      }
    }

    if (hasCustomerCoords) {
      const cLatLng: [number, number] = [
        customerLatitude as number,
        customerLongitude as number,
      ];
      if (!customerMarkerRef.current) {
        customerMarkerRef.current = L.marker(cLatLng, {
          icon: createCustomerPinIcon(),
        })
          .addTo(map)
          .bindPopup('<strong style="font-size:11px;">Your Current Location</strong>');
      } else {
        customerMarkerRef.current.setLatLng(cLatLng);
      }
    } else if (customerMarkerRef.current) {
      customerMarkerRef.current.remove();
      customerMarkerRef.current = null;
    }

    if (hasStoreCoords && hasCustomerCoords) {
      const bounds = L.latLngBounds([
        [latitude as number, longitude as number],
        [customerLatitude as number, customerLongitude as number],
      ]);
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 15 });
    } else if (hasStoreCoords) {
      const targetZoom = Math.max(map.getZoom(), 13);
      map.setView([latitude as number, longitude as number], targetZoom);
    }
  }, [
    hasStoreCoords,
    hasCustomerCoords,
    latitude,
    longitude,
    customerLatitude,
    customerLongitude,
    pickupRadiusKm,
    storeName,
    addressLabel,
    interactive,
  ]);

  return (
    <div className={`relative w-full overflow-hidden border border-neutral-300 bg-neutral-100 ${heightClassName}`}>
      <div ref={containerRef} className="w-full h-full z-0" />
      {interactive && !hasStoreCoords && (
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-[400] flex justify-center">
          <span className="bg-black/80 text-white text-[11px] font-semibold px-3 py-1.5 shadow">
            Search your store city/address above or click directly on the map to drop the store pin
          </span>
        </div>
      )}
    </div>
  );
}
