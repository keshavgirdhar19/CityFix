'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Complaint, ComplaintLocation } from '@cityfix/types';
import {
  CIVIC_CATEGORIES,
  SEVERITY_CONFIG,
  STATUS_CONFIG,
  calculateCivicRoutes,
  CivicRoute,
  RouteCalculationResult,
} from '@cityfix/shared';

interface CivicMapProps {
  complaints?: Complaint[];
  selectedComplaint?: Complaint | null;
  onSelectComplaint?: (complaint: Complaint) => void;
  onRemoveComplaint?: (id: string) => void;
  pickerMode?: boolean;
  pickedLocation?: ComplaintLocation | null;
  onPickLocation?: (loc: ComplaintLocation) => void;
  initialCenter?: [number, number];
  zoom?: number;
  height?: string;
  className?: string;
  // Live GPS & Real-Road Routing
  enableRouting?: boolean;
  destination?: [number, number] | null;
  destinationName?: string;
  activeRouteType?: 'safe' | 'shortest';
  onRouteResultCalculated?: (result: RouteCalculationResult) => void;
  onSelectDestination?: (coords: [number, number], name: string) => void;
  onUserLocationUpdate?: (coords: [number, number], accuracy: number) => void;
}

export default function CivicMap({
  complaints = [],
  selectedComplaint,
  onSelectComplaint,
  onRemoveComplaint,
  pickerMode = false,
  pickedLocation,
  onPickLocation,
  initialCenter = [28.625, 77.215],
  zoom = 13,
  height = '500px',
  className = '',
  enableRouting = false,
  destination = null,
  destinationName = 'Destination',
  activeRouteType = 'safe',
  onRouteResultCalculated,
  onSelectDestination,
  onUserLocationUpdate,
}: CivicMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersLayerRef = useRef<any>(null);
  const routeLayerRef = useRef<any>(null);
  const gpsLayerRef = useRef<any>(null);
  const pickerMarkerRef = useRef<any>(null);

  const [isClient, setIsClient] = useState(false);
  const [userCoords, setUserCoords] = useState<[number, number]>(initialCenter);
  const [gpsActive, setGpsActive] = useState<boolean>(false);
  const [routingResult, setRoutingResult] = useState<RouteCalculationResult | null>(null);

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Initialize Map safely against StrictMode re-mounts
  useEffect(() => {
    if (!isClient || !mapContainerRef.current) return;

    // Clear any previous Leaflet ID to avoid "Map container is already initialized"
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }
    (mapContainerRef.current as any)._leaflet_id = null;

    let isMounted = true;

    async function initMap() {
      const L = (await import('leaflet')).default;

      const map = L.map(mapContainerRef.current!, {
        center: initialCenter,
        zoom: zoom,
        zoomControl: true,
      });

      // High-performance OpenStreetMap Tile Layer
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);

      markersLayerRef.current = L.layerGroup().addTo(map);
      routeLayerRef.current = L.layerGroup().addTo(map);
      gpsLayerRef.current = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;

      // Picker mode click handler
      if (pickerMode) {
        map.on('click', (e: any) => {
          const { lat, lng } = e.latlng;
          if (pickerMarkerRef.current) {
            pickerMarkerRef.current.setLatLng([lat, lng]);
          } else {
            const pinIcon = L.divIcon({
              className: 'custom-pin-marker',
              html: `<div style="background-color: #0d9488; width: 26px; height: 26px; border-radius: 50%; border: 3px solid white; box-shadow: 0 4px 8px rgba(0,0,0,0.4); display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 13px;">📍</div>`,
              iconSize: [26, 26],
              iconAnchor: [13, 13],
            });
            pickerMarkerRef.current = L.marker([lat, lng], { icon: pinIcon }).addTo(map);
          }

          if (onPickLocation) {
            onPickLocation({
              lat: Number(lat.toFixed(6)),
              lng: Number(lng.toFixed(6)),
              address: `Location near (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
            });
          }
        });
      }

      // In routing mode, clicking sets destination
      if (enableRouting) {
        map.on('click', (e: any) => {
          const { lat, lng } = e.latlng;
          if (onSelectDestination) {
            onSelectDestination([lat, lng], `Custom Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`);
          }
        });
      }

      renderMarkers(L);
    }

    initMap();

    return () => {
      isMounted = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [isClient, pickerMode, enableRouting]);

  // Update Markers
  useEffect(() => {
    if (!mapInstanceRef.current || !markersLayerRef.current) return;
    import('leaflet').then(L => renderMarkers(L.default));
  }, [complaints, selectedComplaint]);

  function renderMarkers(L: any) {
    if (!markersLayerRef.current) return;
    markersLayerRef.current.clearLayers();

    complaints.forEach(complaint => {
      if (!complaint.location?.lat || !complaint.location?.lng) return;

      const catMeta = CIVIC_CATEGORIES[complaint.category] || { color: '#6366F1', name: complaint.category };
      const sevConf = SEVERITY_CONFIG[complaint.severity] || SEVERITY_CONFIG.medium;
      const statusConf = STATUS_CONFIG[complaint.status] || STATUS_CONFIG.submitted;
      const color = complaint.severity === 'critical' ? '#ef4444' : complaint.severity === 'high' ? '#f97316' : catMeta.color;

      const markerHtml = `
        <div style="
          background-color: ${color};
          width: 30px;
          height: 30px;
          border-radius: 50%;
          border: 3px solid white;
          box-shadow: 0 4px 8px rgba(0,0,0,0.35);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-size: 13px;
          font-weight: 800;
          cursor: pointer;
        ">
          !
        </div>
      `;

      const customIcon = L.divIcon({
        className: 'cityfix-marker',
        html: markerHtml,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
      });

      const marker = L.marker([complaint.location.lat, complaint.location.lng], {
        icon: customIcon,
      });

      const popupEl = document.createElement('div');
      popupEl.style.cssText = 'font-family: system-ui, sans-serif; min-width: 220px; padding: 4px; color: #0f172a;';
      popupEl.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
          <span style="font-size: 10px; font-weight: 700; background: #e0f2fe; color: #0369a1; padding: 2px 6px; border-radius: 4px;">
            ${complaint.tracking_id}
          </span>
          <span style="font-size: 11px; font-weight: 700; color: ${color};">
            ${sevConf.label}
          </span>
        </div>
        <h4 style="margin: 2px 0 4px 0; font-size: 12px; font-weight: 700; line-height: 1.3;">
          ${complaint.title}
        </h4>
        <p style="margin: 0 0 6px 0; font-size: 11px; color: #64748b;">
          ${complaint.location.address}
        </p>
        <div style="font-size: 10px; color: #0d9488; font-weight: 600; margin-bottom: 8px;">Status: ${statusConf.label}</div>
      `;

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.textContent = '🗑️ Remove / Mark Fixed';
      removeBtn.style.cssText = 'width:100%; padding:6px 10px; border:none; border-radius:8px; background:#059669; color:#ffffff; font-size:11px; font-weight:700; cursor:pointer;';
      removeBtn.onclick = async () => {
        if (onRemoveComplaint) {
          onRemoveComplaint(complaint.id);
        } else {
          const { apiClient } = await import('@cityfix/api-client');
          await apiClient.deleteComplaint(complaint.id);
          markersLayerRef.current?.removeLayer(marker);
        }
      };
      popupEl.appendChild(removeBtn);

      marker.bindPopup(popupEl);
      marker.on('click', (e: any) => {
        L.DomEvent.stopPropagation(e);
        if (onSelectComplaint) onSelectComplaint(complaint);
      });

      markersLayerRef.current.addLayer(marker);
    });
  }

  // Calculate Real Road Routes with OSRM
  useEffect(() => {
    if (!enableRouting || !destination || !userCoords) return;

    calculateCivicRoutes(userCoords, destination, complaints).then(res => {
      setRoutingResult(res);
      if (onRouteResultCalculated) {
        onRouteResultCalculated(res);
      }
    });
  }, [enableRouting, destination, userCoords, complaints]);

  // Draw Selected Route (Real Road Polyline)
  useEffect(() => {
    if (!enableRouting || !mapInstanceRef.current || !routeLayerRef.current || !routingResult || !destination) return;

    import('leaflet').then(L_module => {
      const L = L_module.default;
      const map = mapInstanceRef.current;
      const routeGroup = routeLayerRef.current;
      routeGroup.clearLayers();

      const route = activeRouteType === 'safe' ? routingResult.safe : routingResult.shortest;
      if (!route || route.coordinates.length < 2) return;

      // Destination Pin
      const destIcon = L.divIcon({
        className: 'cityfix-dest-pin',
        html: `
          <div style="background-color: #8b5cf6; width: 32px; height: 32px; border-radius: 50%; border: 3px solid white; box-shadow: 0 4px 10px rgba(0,0,0,0.4); display: flex; align-items: center; justify-content: center; color: white; font-size: 14px;">
            🏁
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });
      L.marker(destination, { icon: destIcon }).addTo(routeGroup);

      if (activeRouteType === 'safe') {
        const safeLine = L.polyline(route.coordinates, {
          color: '#10b981',
          weight: 6,
          opacity: 0.95,
        }).addTo(routeGroup);

        const bounds = safeLine.getBounds();
        if (bounds.isValid()) {
          map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
        }
      } else {
        const directLine = L.polyline(route.coordinates, {
          color: '#f43f5e',
          weight: 5,
          dashArray: '8, 8',
          opacity: 0.9,
        }).addTo(routeGroup);

        route.hazards.forEach(h => {
          const warnIcon = L.divIcon({
            className: 'hazard-warn-pin',
            html: `<div style="background: #ef4444; color: white; width: 22px; height: 22px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: bold; border: 2px solid white;">⚠️</div>`,
            iconSize: [22, 22],
          });
          L.marker([h.location.lat, h.location.lng], { icon: warnIcon }).addTo(routeGroup);
        });

        const bounds = directLine.getBounds();
        if (bounds.isValid()) {
          map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
        }
      }
    });
  }, [enableRouting, routingResult, activeRouteType, destination]);

  // Start GPS Track
  const handleGpsToggle = () => {
    if (!navigator.geolocation) {
      alert('Geolocation not supported on this browser.');
      return;
    }

    setGpsActive(true);
    navigator.geolocation.watchPosition(
      pos => {
        const { latitude, longitude, accuracy } = pos.coords;
        const coords: [number, number] = [latitude, longitude];
        setUserCoords(coords);

        if (onUserLocationUpdate) {
          onUserLocationUpdate(coords, Math.round(accuracy));
        }

        if (mapInstanceRef.current && gpsLayerRef.current) {
          import('leaflet').then(L_module => {
            const L = L_module.default;
            const map = mapInstanceRef.current;
            const gpsGroup = gpsLayerRef.current;
            gpsGroup.clearLayers();

            const beaconHtml = `
              <div style="position: relative; width: 28px; height: 28px;">
                <div style="position: absolute; inset: 0; background: #0284c7; border-radius: 50%; opacity: 0.35; animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
                <div style="position: absolute; inset: 4px; background: #0284c7; border: 3px solid #ffffff; border-radius: 50%; box-shadow: 0 0 10px #38bdf8;"></div>
              </div>
            `;

            const icon = L.divIcon({
              className: 'cityfix-gps-beacon',
              html: beaconHtml,
              iconSize: [28, 28],
              iconAnchor: [14, 14],
            });

            L.marker(coords, { icon, zIndexOffset: 1000 }).addTo(gpsGroup);
            L.circle(coords, {
              radius: Math.max(15, accuracy || 15),
              color: '#0284c7',
              fillColor: '#38bdf8',
              fillOpacity: 0.12,
              weight: 1.5,
            }).addTo(gpsGroup);

            map.panTo(coords);
          });
        }
      },
      err => {
        console.warn('GPS error:', err);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  return (
    <div className={`relative overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 ${className}`} style={{ height }}>
      {!isClient && (
        <div className="flex h-full w-full items-center justify-center bg-slate-100 dark:bg-slate-900 text-slate-500">
          Loading CityFix Interactive Map...
        </div>
      )}
      <div ref={mapContainerRef} className="h-full w-full" style={{ zIndex: 1 }} />

      {/* Floating GPS Button */}
      <div className="absolute top-3 left-3 z-[1000]">
        <button
          type="button"
          onClick={handleGpsToggle}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold shadow-lg transition-all ${
            gpsActive
              ? 'bg-emerald-600 text-white shadow-emerald-900/40'
              : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:border-teal-500'
          }`}
        >
          <span>📡</span>
          {gpsActive ? 'GPS Online' : 'Track My GPS'}
        </button>
      </div>
    </div>
  );
}
