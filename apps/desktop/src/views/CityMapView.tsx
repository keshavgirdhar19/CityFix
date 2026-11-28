import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { apiClient } from '@cityfix/api-client';
import { Complaint, CivicCategory, IssueSeverity } from '@cityfix/types';
import {
  CIVIC_CATEGORIES,
  SEVERITY_CONFIG,
  STATUS_CONFIG,
  calculateCivicRoutes,
  CivicRoute,
  NavigationStep,
  RouteCalculationResult,
  FUEL_STATIONS,
  TOLL_PLAZAS,
  GLOBAL_INCIDENT_CLUSTERS,
  TOTAL_GLOBAL_PROBLEMS,
  LIVE_FUEL_BENCHMARKS,
  calculateCommuteEconomics,
  FuelStation,
  TollPlaza,
  GlobalCityCluster,
  EmergencyServicePOI,
  EmergencyCategory,
  EMERGENCY_CATEGORY_META,
  fetchNearbyEmergencyServices,
  fetchLiveApproximateLocation,
  haversineDistanceKm,
} from '@cityfix/shared';
import {
  MapPinIcon,
  SearchIcon,
  CategoryBadge,
  SeverityBadge,
  StatusBadge,
  Card,
  Button,
} from '@cityfix/ui';

export interface LandmarkPOI {
  id: string;
  name: string;
  category: 'transit' | 'hospital' | 'monument' | 'market' | 'hub' | string;
  lat: number;
  lng: number;
  address: string;
  image?: string;
  rating?: number;
  description?: string;
  icon?: string;
}

const DELHI_LANDMARKS: LandmarkPOI[] = [
  {
    id: 'poi-1',
    name: 'India Gate & Kartavya Path',
    category: 'monument',
    lat: 28.6129,
    lng: 77.2295,
    address: 'Rajpath, India Gate, New Delhi',
    image: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?w=500',
    rating: 4.8,
    description: 'Iconic national memorial arch and prominent central boulevard with full street lighting and pedestrian plaza.',
  },
  {
    id: 'poi-2',
    name: 'Connaught Place Central Hub',
    category: 'hub',
    lat: 28.6315,
    lng: 77.2167,
    address: 'Inner & Outer Circle, Connaught Place, New Delhi',
    image: 'https://images.unsplash.com/photo-1597044144288-be4c74a001f3?w=500',
    rating: 4.7,
    description: 'Premier financial and commercial district with Georgian architecture and municipal underground parking.',
  },
  {
    id: 'poi-3',
    name: 'Rajiv Chowk Metro Interchange',
    category: 'transit',
    lat: 28.6328,
    lng: 77.2195,
    address: 'Block B, Connaught Place, New Delhi',
    image: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=500',
    rating: 4.6,
    description: 'Busiest metro interchange hub connecting Blue and Yellow Transit Lines across Delhi NCR.',
  },
  {
    id: 'poi-4',
    name: 'AIIMS Medical Institute & Trauma Centre',
    category: 'hospital',
    lat: 28.5672,
    lng: 77.2100,
    address: 'Sri Aurobindo Marg, Ansari Nagar East, New Delhi',
    image: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=500',
    rating: 4.9,
    description: 'Apex medical research and super-specialty hospital with 24/7 emergency municipal corridors.',
  },
  {
    id: 'poi-5',
    name: 'Karol Bagh Market Gate',
    category: 'market',
    lat: 28.6520,
    lng: 77.1910,
    address: 'Ajmal Khan Road, Karol Bagh, Central Delhi',
    image: 'https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?w=500',
    rating: 4.5,
    description: 'High-density commercial market known for textiles, electronics, and municipal smart pedestrian zones.',
  },
  {
    id: 'poi-6',
    name: 'Red Fort (Lal Qila)',
    category: 'monument',
    lat: 28.6562,
    lng: 77.2410,
    address: 'Netaji Subhash Marg, Chandni Chowk, Old Delhi',
    image: 'https://images.unsplash.com/photo-1598324789736-4861f89564a0?w=500',
    rating: 4.7,
    description: 'Historic 17th-century Mughal fortress and UNESCO World Heritage Site with restored civic esplanade.',
  },
  {
    id: 'poi-7',
    name: 'Lajpat Nagar Central Market',
    category: 'market',
    lat: 28.5700,
    lng: 77.2430,
    address: 'Ring Road, Lajpat Nagar II, South Delhi',
    image: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=500',
    rating: 4.6,
    description: 'Vibrant retail bazaar with smart waste collection kiosks and automated parking management.',
  },
  {
    id: 'poi-8',
    name: 'Select Citywalk & Saket District Centre',
    category: 'market',
    lat: 28.5284,
    lng: 77.2185,
    address: 'A-3, District Centre, Saket, New Delhi',
    image: 'https://images.unsplash.com/photo-1567449303078-57ad995bd301?w=500',
    rating: 4.8,
    description: 'Upscale shopping mall and entertainment hub with paved plaza and zero open waste zones.',
  },
];

type MapStyle = 'osm' | 'topo' | 'satellite' | 'dark' | 'streets';
type TransitMode = 'driving' | 'walking' | 'cycling';

export default function CityMapView() {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const activeTileLayerRef = useRef<L.TileLayer | null>(null);
  const activeLabelLayerRef = useRef<L.TileLayer | null>(null);

  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const poiLayerRef = useRef<L.LayerGroup | null>(null);
  const emergencyLayerRef = useRef<L.LayerGroup | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const gpsLayerRef = useRef<L.LayerGroup | null>(null);
  const fuelLayerRef = useRef<L.LayerGroup | null>(null);
  const tollLayerRef = useRef<L.LayerGroup | null>(null);
  const globalClustersLayerRef = useRef<L.LayerGroup | null>(null);

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [selectedPoi, setSelectedPoi] = useState<LandmarkPOI | null>(null);
  const [selectedFuel, setSelectedFuel] = useState<FuelStation | null>(null);
  const [selectedToll, setSelectedToll] = useState<TollPlaza | null>(null);

  // Emergency Services Redirect State
  const [emergencyServices, setEmergencyServices] = useState<EmergencyServicePOI[]>([]);
  const [showEmergencyPanel, setShowEmergencyPanel] = useState<boolean>(false);
  const [emergencyFilter, setEmergencyFilter] = useState<EmergencyCategory | 'all'>('all');
  const [isLoadingEmergency, setIsLoadingEmergency] = useState<boolean>(false);
  const [selectedEmergency, setSelectedEmergency] = useState<EmergencyServicePOI | null>(null);

  // Map Controls State
  const [mapStyle, setMapStyle] = useState<MapStyle>('osm');
  const [showComplaints, setShowComplaints] = useState<boolean>(true);
  const [showPois, setShowPois] = useState<boolean>(true);
  const [showFuelPumps, setShowFuelPumps] = useState<boolean>(true);
  const [showTolls, setShowTolls] = useState<boolean>(true);
  const [isGlobalMode, setIsGlobalMode] = useState<boolean>(false);

  // In-Map Problem Reporting Modal State
  const [isReportModalOpen, setIsReportModalOpen] = useState<boolean>(false);
  const [reportLocation, setReportLocation] = useState<[number, number] | null>(null);
  const [reportCategory, setReportCategory] = useState<CivicCategory>('pothole');
  const [reportTitle, setReportTitle] = useState<string>('');
  const [reportDesc, setReportDesc] = useState<string>('');
  const [reportSeverity, setReportSeverity] = useState<IssueSeverity>('high');
  const [isSubmittingReport, setIsSubmittingReport] = useState<boolean>(false);
  const [reportSuccessMsg, setReportSuccessMsg] = useState<string | null>(null);

  // Search & Navigation
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchResults, setSearchResults] = useState<LandmarkPOI[]>([]);
  const [isSearchFocused, setIsSearchFocused] = useState<boolean>(false);
  const [isSearchingGlobal, setIsSearchingGlobal] = useState<boolean>(false);
  const [isDirectionsOpen, setIsDirectionsOpen] = useState<boolean>(false);
  const [transitMode, setTransitMode] = useState<TransitMode>('driving');

  // GPS & Locations (auto-acquired on startup via GPS / live network geo)
  const [gpsActive, setGpsActive] = useState<boolean>(false);
  const [userLocation, setUserLocation] = useState<[number, number]>([28.6139, 77.2090]);
  const [originLocation, setOriginLocation] = useState<[number, number]>([28.6139, 77.2090]);
  const [originName, setOriginName] = useState<string>('Detecting Live Location...');
  const [hasManualOrigin, setHasManualOrigin] = useState<boolean>(false);
  const [hasResolvedInitialLocation, setHasResolvedInitialLocation] = useState<boolean>(false);
  const [destination, setDestination] = useState<[number, number]>([28.6520, 77.1910]);
  const [destinationName, setDestinationName] = useState<string>('Select Destination');

  // Origin & Destination Autocomplete States
  const [originSearchQuery, setOriginSearchQuery] = useState<string>('');
  const [originSearchResults, setOriginSearchResults] = useState<LandmarkPOI[]>([]);
  const [isOriginSearchFocused, setIsOriginSearchFocused] = useState<boolean>(false);
  const [isOriginSearchingGlobal, setIsOriginSearchingGlobal] = useState<boolean>(false);

  const [destSearchQuery, setDestSearchQuery] = useState<string>('');
  const [destSearchResults, setDestSearchResults] = useState<LandmarkPOI[]>([]);
  const [isDestSearchFocused, setIsDestSearchFocused] = useState<boolean>(false);
  const [isDestSearchingGlobal, setIsDestSearchingGlobal] = useState<boolean>(false);

  // Routes & Commute Economics
  const [activeRouteType, setActiveRouteType] = useState<'safe' | 'shortest'>('safe');
  const [routingResult, setRoutingResult] = useState<RouteCalculationResult | null>(null);
  const [isCalculatingRoute, setIsCalculatingRoute] = useState<boolean>(false);

  // Google Maps Style Real-Time Navigation State
  const [isNavigating, setIsNavigating] = useState<boolean>(false);
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [navRemainingDistanceKm, setNavRemainingDistanceKm] = useState<number>(0);
  const [navRemainingTimeMin, setNavRemainingTimeMin] = useState<number>(0);
  const [currentSpeedKmh, setCurrentSpeedKmh] = useState<number>(36);
  const [compassHeading, setCompassHeading] = useState<number>(0);
  const [isVoiceMuted, setIsVoiceMuted] = useState<boolean>(false);
  const [showFullStepList, setShowFullStepList] = useState<boolean>(false);
  const isNavigatingRef = useRef(false);
  const currentStepIndexRef = useRef(0);
  const hasManualOriginRef = useRef(false);
  const hasGpsLockRef = useRef(false);
  const hasAutoLocatedRef = useRef(false);
  const lastEmergencyCoordsRef = useRef<[number, number] | null>(null);

  useEffect(() => {
    isNavigatingRef.current = isNavigating;
  }, [isNavigating]);

  useEffect(() => {
    currentStepIndexRef.current = currentStepIndex;
  }, [currentStepIndex]);

  useEffect(() => {
    hasManualOriginRef.current = hasManualOrigin;
  }, [hasManualOrigin]);

  // Anti-loop-zoom references
  const hasInitiallyCenteredGpsRef = useRef(false);
  const lastRoutedPairRef = useRef<string | null>(null);
  const hasFittedRouteForDestRef = useRef<string | null>(null);

  // Audio turn instruction speech synthesis
  const speakInstruction = (text: string) => {
    if (isVoiceMuted) return;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utterance.lang = 'en-IN';
      window.speechSynthesis.speak(utterance);
    }
  };

  const startNavigation = () => {
    const route = activeRouteType === 'safe' ? routingResult?.safe : routingResult?.shortest;
    if (!route || !route.steps || route.steps.length === 0) {
      alert('Please calculate a valid road route first.');
      return;
    }
    setIsNavigating(true);
    setCurrentStepIndex(0);
    setNavRemainingDistanceKm(route.distanceKm);
    setNavRemainingTimeMin(route.durationMinutes);
    setIsDirectionsOpen(false);

    if (mapInstanceRef.current && userLocation) {
      mapInstanceRef.current.setView(userLocation, 17, { animate: true });
    }

    const firstStep = route.steps[0];
    speakInstruction(`Starting navigation to ${destinationName}. ${firstStep.instruction}.`);
  };

  const stopNavigation = () => {
    setIsNavigating(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (mapInstanceRef.current && routingResult) {
      const route = activeRouteType === 'safe' ? routingResult.safe : routingResult.shortest;
      if (route) {
        const bounds = L.latLngBounds(route.coordinates);
        if (bounds.isValid()) {
          mapInstanceRef.current.fitBounds(bounds, { padding: [70, 70] });
        }
      }
    }
  };

  const processNavigationGpsUpdate = (
    coords: [number, number],
    speed?: number | null,
    heading?: number | null
  ) => {
    if (!isNavigatingRef.current || !routingResult) return;

    const route = activeRouteType === 'safe' ? routingResult.safe : routingResult.shortest;
    if (!route || !route.steps || route.steps.length === 0) return;

    const sIdx = currentStepIndexRef.current;
    const currentStep = route.steps[sIdx];

    if (currentStep) {
      const dLat = coords[0] - currentStep.location[0];
      const dLng = coords[1] - currentStep.location[1];
      const distToStepMeters = Math.round(Math.sqrt(dLat * dLat + dLng * dLng) * 111000);

      if (distToStepMeters < 35 && sIdx < route.steps.length - 1) {
        const nextIdx = sIdx + 1;
        setCurrentStepIndex(nextIdx);
        const nextStep = route.steps[nextIdx];
        speakInstruction(`In ${nextStep.distanceMeters || 100} meters, ${nextStep.instruction}`);
      }

      // Remaining to destination
      const destLat = destination[0] - coords[0];
      const destLng = destination[1] - coords[1];
      const distToDestMeters = Math.round(Math.sqrt(destLat * destLat + destLng * destLng) * 111000);
      setNavRemainingDistanceKm(Number((distToDestMeters / 1000).toFixed(2)));
      setNavRemainingTimeMin(Math.max(1, Math.round(distToDestMeters / 500)));

      if (distToDestMeters < 25) {
        speakInstruction('You have arrived at your destination!');
        alert('🏁 You have arrived at your destination!');
        stopNavigation();
        return;
      }
    }

    if (speed !== null && speed !== undefined && !isNaN(speed)) {
      setCurrentSpeedKmh(Math.max(10, Math.round(speed * 3.6)));
    }

    if (heading !== null && heading !== undefined && !isNaN(heading)) {
      setCompassHeading(Math.round(heading));
    }

    if (mapInstanceRef.current) {
      mapInstanceRef.current.panTo(coords, { animate: true });
    }
  };

  useEffect(() => {
    apiClient.getComplaints().then(data => {
      setComplaints(data);
    });
  }, []);

  const loadNearbyEmergencies = async (
    lat: number = originLocation[0],
    lng: number = originLocation[1]
  ): Promise<EmergencyServicePOI[]> => {
    setIsLoadingEmergency(true);
    try {
      const list = await fetchNearbyEmergencyServices(lat, lng, apiClient.getServerUrl());
      lastEmergencyCoordsRef.current = [lat, lng];
      setEmergencyServices(list);
      return list;
    } finally {
      setIsLoadingEmergency(false);
    }
  };

  // Auto-acquire live user location on startup (GPS first, fast server IP geo fallback for PC EXE)
  useEffect(() => {
    let cancelled = false;
    const serverApi = apiClient.getServerUrl();
    const safetyTimer = setTimeout(() => {
      if (!cancelled) setHasResolvedInitialLocation(true);
    }, 1500);

    fetchLiveApproximateLocation(serverApi).then(approx => {
      if (cancelled || !approx || hasGpsLockRef.current || hasManualOriginRef.current) return;
      const coords: [number, number] = [approx.lat, approx.lng];
      setUserLocation(coords);
      setOriginLocation(coords);
      setOriginName(approx.label || 'Live Network Location');
      hasAutoLocatedRef.current = true;
      setHasResolvedInitialLocation(true);
      if (mapInstanceRef.current && !hasInitiallyCenteredGpsRef.current && !isGlobalMode) {
        mapInstanceRef.current.setView(coords, 14);
        renderGpsBeacon(coords, 250);
      }
    });

    let watchId: number | undefined;
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      const onPos = (pos: GeolocationPosition) => {
        if (cancelled) return;
        const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        hasGpsLockRef.current = true;
        setGpsActive(true);
        setUserLocation(coords);
        if (!hasManualOriginRef.current) {
          setOriginLocation(coords);
          setOriginName('Your Location (Live GPS)');
        }
        setHasResolvedInitialLocation(true);
        processNavigationGpsUpdate(coords, pos.coords.speed, pos.coords.heading);
        renderGpsBeacon(coords, pos.coords.accuracy);
        if (mapInstanceRef.current && !isGlobalMode && !hasInitiallyCenteredGpsRef.current) {
          mapInstanceRef.current.setView(coords, 15);
          hasInitiallyCenteredGpsRef.current = true;
        }
      };

      navigator.geolocation.getCurrentPosition(
        onPos,
        () => {
          if (!cancelled) setHasResolvedInitialLocation(true);
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
      );
      watchId = navigator.geolocation.watchPosition(onPos, () => {}, {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 10000,
      });
    } else {
      setHasResolvedInitialLocation(true);
    }

    return () => {
      cancelled = true;
      clearTimeout(safetyTimer);
      if (watchId !== undefined && typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, []);

  useEffect(() => {
    if (!hasResolvedInitialLocation) return;
    loadNearbyEmergencies(originLocation[0], originLocation[1]);
  }, [originLocation[0], originLocation[1], hasResolvedInitialLocation]);

  useEffect(() => {
    if (!mapInstanceRef.current || !emergencyLayerRef.current) return;
    const layer = emergencyLayerRef.current;
    layer.clearLayers();

    const filtered =
      emergencyFilter === 'all'
        ? emergencyServices
        : emergencyServices.filter(e => e.category === emergencyFilter);

    filtered.forEach(svc => {
      const meta = EMERGENCY_CATEGORY_META[svc.category];
      const html = `
        <div style="
          background-color: ${meta.color};
          width: 30px;
          height: 30px;
          border-radius: 10px;
          border: 2px solid white;
          box-shadow: 0 3px 8px rgba(0,0,0,0.4);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 15px;
          cursor: pointer;
        ">
          ${svc.icon}
        </div>
      `;
      const icon = L.divIcon({
        className: 'cityfix-desk-emergency-pin',
        html,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
      });
      const marker = L.marker([svc.lat, svc.lng], { icon });
      marker.on('click', (e: any) => {
        L.DomEvent.stopPropagation(e);
        setSelectedEmergency(svc);
        setSelectedComplaint(null);
        setSelectedPoi(null);
        setSelectedFuel(null);
        setSelectedToll(null);
      });
      layer.addLayer(marker);
    });
  }, [emergencyServices, emergencyFilter]);

  const redirectToSpecificEmergency = (svc: EmergencyServicePOI) => {
    setDestination([svc.lat, svc.lng]);
    setDestinationName(`${svc.icon} ${svc.name}`);
    setSelectedEmergency(svc);
    setIsDirectionsOpen(true);
    setShowEmergencyPanel(false);
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([svc.lat, svc.lng], 15, { duration: 1.2 });
    }
    setReportSuccessMsg(`🆘 Routing to ${svc.name} (${svc.distanceKm} km away)`);
    setTimeout(() => setReportSuccessMsg(null), 5000);
  };

  const redirectToNearestEmergency = async (category: EmergencyCategory) => {
    let pool = emergencyServices;
    const staleDist = lastEmergencyCoordsRef.current
      ? haversineDistanceKm(
          originLocation[0],
          originLocation[1],
          lastEmergencyCoordsRef.current[0],
          lastEmergencyCoordsRef.current[1]
        )
      : 999;
    if (pool.length === 0 || staleDist > 1.0) {
      pool = await loadNearbyEmergencies(originLocation[0], originLocation[1]);
    }
    const matching = pool.filter(s => s.category === category);
    const nearest = matching[0] || pool[0];
    if (!nearest) {
      alert('No emergency services found near your live location.');
      return;
    }
    setEmergencyFilter(category);
    redirectToSpecificEmergency(nearest);
  };

  // Filter Search Results (Local Landmarks + Global OpenStreetMap Worldwide Geocoding)
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setIsSearchingGlobal(false);
      return;
    }
    const q = searchQuery.toLowerCase();
    const localMatches = DELHI_LANDMARKS.filter(
      p => p.name.toLowerCase().includes(q) || p.address.toLowerCase().includes(q) || p.category.includes(q)
    );
    setSearchResults(localMatches);

    if (searchQuery.trim().length >= 2) {
      setIsSearchingGlobal(true);
      const timer = setTimeout(async () => {
        try {
          const nominatimUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
            searchQuery.trim()
          )}&format=json&addressdetails=1&limit=8`;

          let items: any[] = [];
          try {
            const res = await fetch(nominatimUrl, {
              headers: {
                'Accept-Language': 'en',
              },
            });
            if (res.ok) {
              const data = await res.json();
              if (Array.isArray(data) && data.length > 0) {
                items = data.map((d: any, idx: number) => {
                  const parts = d.display_name.split(',');
                  const mainName = d.name || parts[0]?.trim() || searchQuery;
                  const address = parts.slice(1).join(',').trim();
                  return {
                    id: `nom_${d.place_id || idx}`,
                    name: mainName,
                    address: address || d.display_name,
                    lat: parseFloat(d.lat),
                    lng: parseFloat(d.lon),
                    category: d.type || 'place',
                    icon: '🌍',
                  };
                });
              }
            }
          } catch {
            // Fallback to Photon
          }

          if (items.length === 0) {
            const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(searchQuery.trim())}&limit=8`;
            const pRes = await fetch(photonUrl);
            if (pRes.ok) {
              const pData = await pRes.json();
              if (pData?.features && Array.isArray(pData.features)) {
                items = pData.features.map((feat: any, idx: number) => {
                  const props = feat.properties || {};
                  const coords = feat.geometry?.coordinates || [0, 0];
                  const name = props.name || searchQuery;
                  const details = [props.street, props.city, props.state, props.country]
                    .filter(Boolean)
                    .join(', ');
                  return {
                    id: `pho_${props.osm_id || idx}`,
                    name,
                    address: details || name,
                    lat: coords[1],
                    lng: coords[0],
                    category: props.type || 'place',
                    icon: '🌍',
                  };
                });
              }
            }
          }

          if (items.length > 0) {
            const formatted: LandmarkPOI[] = items.map(it => ({
              id: it.id,
              name: it.name,
              category: it.category || 'hub',
              lat: it.lat,
              lng: it.lng,
              address: it.address,
              image: 'https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?w=500',
              rating: 4.8,
              description: it.address,
              icon: it.icon || '🌍',
            }));

            setSearchResults(prev => {
              const seenIds = new Set(localMatches.map(m => m.id));
              const combined = [...localMatches];
              for (const g of formatted) {
                if (!seenIds.has(g.id)) {
                  combined.push(g);
                  seenIds.add(g.id);
                }
              }
              return combined;
            });
          }
        } catch (err) {
          console.warn('Desktop global geocoding query failed:', err);
        } finally {
          setIsSearchingGlobal(false);
        }
      }, 250);

      return () => clearTimeout(timer);
    }
  }, [searchQuery]);

  // Filter Origin Search Results
  useEffect(() => {
    if (!originSearchQuery.trim()) {
      setOriginSearchResults([]);
      setIsOriginSearchingGlobal(false);
      return;
    }
    const q = originSearchQuery.toLowerCase();
    const localMatches = DELHI_LANDMARKS.filter(
      p => p.name.toLowerCase().includes(q) || p.address.toLowerCase().includes(q) || p.category.includes(q)
    );
    setOriginSearchResults(localMatches);

    if (originSearchQuery.trim().length >= 2) {
      setIsOriginSearchingGlobal(true);
      const timer = setTimeout(async () => {
        try {
          const nominatimUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(originSearchQuery.trim())}&format=json&addressdetails=1&limit=6`;
          const res = await fetch(nominatimUrl, { headers: { 'Accept-Language': 'en' } });
          let items: any[] = [];
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data) && data.length > 0) {
              items = data.map((d: any) => ({
                id: `nom_${d.osm_id || Math.random()}`,
                name: d.name || d.display_name.split(',')[0],
                address: d.display_name,
                lat: parseFloat(d.lat),
                lng: parseFloat(d.lon),
                category: d.type || 'place',
                icon: '🌍',
              }));
            }
          }
          if (items.length === 0) {
            const pRes = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(originSearchQuery.trim())}&limit=8`);
            if (pRes.ok) {
              const pData = await pRes.json();
              if (pData?.features && Array.isArray(pData.features)) {
                items = pData.features.map((feat: any, idx: number) => {
                  const props = feat.properties || {};
                  const coords = feat.geometry?.coordinates || [0, 0];
                  const name = props.name || originSearchQuery;
                  const details = [props.street, props.city, props.state, props.country].filter(Boolean).join(', ');
                  return {
                    id: `pho_${props.osm_id || idx}`,
                    name,
                    address: details || name,
                    lat: coords[1],
                    lng: coords[0],
                    category: props.type || 'place',
                    icon: '🌍',
                  };
                });
              }
            }
          }
          if (items.length > 0) {
            const formatted: LandmarkPOI[] = items.map(it => ({
              id: it.id,
              name: it.name,
              category: it.category || 'hub',
              lat: it.lat,
              lng: it.lng,
              address: it.address,
              image: 'https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?w=500',
              rating: 4.8,
              description: it.address,
              icon: it.icon || '🌍',
            }));
            setOriginSearchResults(prev => {
              const seenIds = new Set(localMatches.map(m => m.id));
              const combined = [...localMatches];
              for (const g of formatted) {
                if (!seenIds.has(g.id)) {
                  combined.push(g);
                  seenIds.add(g.id);
                }
              }
              return combined;
            });
          }
        } catch (err) {
          console.warn('Origin geocoding failed:', err);
        } finally {
          setIsOriginSearchingGlobal(false);
        }
      }, 250);
      return () => clearTimeout(timer);
    }
  }, [originSearchQuery]);

  // Filter Destination Search Results inside Directions card
  useEffect(() => {
    if (!destSearchQuery.trim()) {
      setDestSearchResults([]);
      setIsDestSearchingGlobal(false);
      return;
    }
    const q = destSearchQuery.toLowerCase();
    const localMatches = DELHI_LANDMARKS.filter(
      p => p.name.toLowerCase().includes(q) || p.address.toLowerCase().includes(q) || p.category.includes(q)
    );
    setDestSearchResults(localMatches);

    if (destSearchQuery.trim().length >= 2) {
      setIsDestSearchingGlobal(true);
      const timer = setTimeout(async () => {
        try {
          const nominatimUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(destSearchQuery.trim())}&format=json&addressdetails=1&limit=6`;
          const res = await fetch(nominatimUrl, { headers: { 'Accept-Language': 'en' } });
          let items: any[] = [];
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data) && data.length > 0) {
              items = data.map((d: any) => ({
                id: `nom_${d.osm_id || Math.random()}`,
                name: d.name || d.display_name.split(',')[0],
                address: d.display_name,
                lat: parseFloat(d.lat),
                lng: parseFloat(d.lon),
                category: d.type || 'place',
                icon: '🌍',
              }));
            }
          }
          if (items.length === 0) {
            const pRes = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(destSearchQuery.trim())}&limit=8`);
            if (pRes.ok) {
              const pData = await pRes.json();
              if (pData?.features && Array.isArray(pData.features)) {
                items = pData.features.map((feat: any, idx: number) => {
                  const props = feat.properties || {};
                  const coords = feat.geometry?.coordinates || [0, 0];
                  const name = props.name || destSearchQuery;
                  const details = [props.street, props.city, props.state, props.country].filter(Boolean).join(', ');
                  return {
                    id: `pho_${props.osm_id || idx}`,
                    name,
                    address: details || name,
                    lat: coords[1],
                    lng: coords[0],
                    category: props.type || 'place',
                    icon: '🌍',
                  };
                });
              }
            }
          }
          if (items.length > 0) {
            const formatted: LandmarkPOI[] = items.map(it => ({
              id: it.id,
              name: it.name,
              category: it.category || 'hub',
              lat: it.lat,
              lng: it.lng,
              address: it.address,
              image: 'https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?w=500',
              rating: 4.8,
              description: it.address,
              icon: it.icon || '🌍',
            }));
            setDestSearchResults(prev => {
              const seenIds = new Set(localMatches.map(m => m.id));
              const combined = [...localMatches];
              for (const g of formatted) {
                if (!seenIds.has(g.id)) {
                  combined.push(g);
                  seenIds.add(g.id);
                }
              }
              return combined;
            });
          }
        } catch (err) {
          console.warn('Destination geocoding failed:', err);
        } finally {
          setIsDestSearchingGlobal(false);
        }
      }, 250);
      return () => clearTimeout(timer);
    }
  }, [destSearchQuery]);

  const swapLocations = () => {
    const prevOriginLoc = originLocation;
    const prevOriginName = originName;
    const prevDestLoc = destination;
    const prevDestName = destinationName;

    setOriginLocation(prevDestLoc);
    setOriginName(prevDestName);
    setDestination(prevOriginLoc);
    setDestinationName(prevOriginName);
    setHasManualOrigin(true);

    if (mapInstanceRef.current) {
      mapInstanceRef.current.panTo(prevDestLoc, { animate: true });
    }
  };

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }
    (mapContainerRef.current as any)._leaflet_id = null;

    const map = L.map(mapContainerRef.current, {
      center: userLocation,
      zoom: 13,
      zoomControl: false,
    });

    markersLayerRef.current = L.layerGroup().addTo(map);
    poiLayerRef.current = L.layerGroup().addTo(map);
    emergencyLayerRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    gpsLayerRef.current = L.layerGroup().addTo(map);
    fuelLayerRef.current = L.layerGroup().addTo(map);
    tollLayerRef.current = L.layerGroup().addTo(map);
    globalClustersLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    updateTileLayer(map, 'osm');

    // Interactive Click Popup to physically choose Start, Destination, or Report
    map.on('click', (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;
      const container = document.createElement('div');
      container.style.fontFamily = 'system-ui, -apple-system, sans-serif';
      container.style.minWidth = '200px';
      container.style.padding = '4px';

      container.innerHTML = `
        <div style="font-weight: 800; font-size: 13px; color: #0f172a; margin-bottom: 2px;">
          📌 Selected Location
        </div>
        <div style="font-size: 11px; color: #64748b; margin-bottom: 8px;">
          ${lat.toFixed(5)}, ${lng.toFixed(5)}
        </div>
        <div style="display: flex; flex-direction: column; gap: 6px;">
          <button id="desk-set-origin-btn" style="
            background: #059669; color: white; border: none; border-radius: 8px;
            padding: 6px 10px; font-size: 11px; font-weight: 700; cursor: pointer;
            display: flex; align-items: center; gap: 6px; box-shadow: 0 1px 3px rgba(0,0,0,0.2);
          ">
            <span>📍</span> Set as Starting Point
          </button>
          <button id="desk-set-dest-btn" style="
            background: #2563eb; color: white; border: none; border-radius: 8px;
            padding: 6px 10px; font-size: 11px; font-weight: 700; cursor: pointer;
            display: flex; align-items: center; gap: 6px; box-shadow: 0 1px 3px rgba(0,0,0,0.2);
          ">
            <span>🏁</span> Set as Destination
          </button>
          <button id="desk-report-here-btn" style="
            background: #e11d48; color: white; border: none; border-radius: 8px;
            padding: 6px 10px; font-size: 11px; font-weight: 700; cursor: pointer;
            display: flex; align-items: center; gap: 6px; box-shadow: 0 1px 3px rgba(0,0,0,0.2);
          ">
            <span>🚨</span> Report Problem Here
          </button>
        </div>
      `;

      const popup = L.popup({ offset: [0, -10] })
        .setLatLng([lat, lng])
        .setContent(container)
        .openOn(map);

      setTimeout(() => {
        const origBtn = container.querySelector('#desk-set-origin-btn');
        const destBtn = container.querySelector('#desk-set-dest-btn');
        const repBtn = container.querySelector('#desk-report-here-btn');

        if (origBtn) {
          origBtn.addEventListener('click', () => {
            setOriginLocation([lat, lng]);
            setOriginName(`Pinned Start (${lat.toFixed(4)}, ${lng.toFixed(4)})`);
            setHasManualOrigin(true);
            setIsDirectionsOpen(true);
            map.closePopup();
          });
        }
        if (destBtn) {
          destBtn.addEventListener('click', () => {
            setDestination([lat, lng]);
            setDestinationName(`Pinned Destination (${lat.toFixed(4)}, ${lng.toFixed(4)})`);
            setIsDirectionsOpen(true);
            map.closePopup();
          });
        }
        if (repBtn) {
          repBtn.addEventListener('click', () => {
            setReportLocation([lat, lng]);
            setIsReportModalOpen(true);
            map.closePopup();
          });
        }
      }, 50);

      setSelectedPoi(null);
      setSelectedComplaint(null);
      setSelectedFuel(null);
      setSelectedToll(null);
    });

    renderGpsBeacon(userLocation, 15);

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Direct Problem Reporting on Map
  const handleDirectReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTitle.trim()) return;
    const targetLoc = reportLocation || destination;
    setIsSubmittingReport(true);
    try {
      const newProblem = await apiClient.createComplaint({
        title: reportTitle,
        description: reportDesc || 'Citizen report pinned directly from interactive map.',
        category: reportCategory,
        severity: reportSeverity,
        location: {
          lat: targetLoc[0],
          lng: targetLoc[1],
          address: `Location at (${targetLoc[0].toFixed(4)}, ${targetLoc[1].toFixed(4)})`,
        },
        image_urls: ['https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=800'],
      });

      setComplaints(prev => [newProblem, ...prev]);
      setIsReportModalOpen(false);
      setReportTitle('');
      setReportDesc('');
      setReportSuccessMsg(`Success! Problem "${newProblem.title}" reported and pinned on map!`);
      setTimeout(() => setReportSuccessMsg(null), 5000);

      setSelectedComplaint(newProblem);
      if (mapInstanceRef.current) {
        mapInstanceRef.current.flyTo(targetLoc, 16, { duration: 1 });
      }
    } catch (err: any) {
      alert(`Error submitting report: ${err.message}`);
    } finally {
      setIsSubmittingReport(false);
    }
  };

  // Anyone can remove a problem from the map if it has been fixed
  const handleDeleteComplaint = async (id: string) => {
    if (!window.confirm('Has this issue been resolved? Removing it will clear it from the live city map for all citizens.')) {
      return;
    }
    try {
      await apiClient.deleteComplaint(id);
      setComplaints(prev => prev.filter(c => c.id !== id && c.tracking_id !== id));
      setSelectedComplaint(null);
      setReportSuccessMsg('✅ Problem fixed & removed from live city map!');
      setTimeout(() => setReportSuccessMsg(null), 4000);
    } catch (err) {
      alert('Failed to remove complaint. Please try again.');
    }
  };

  // 100% Free & Open-Source Tile Layer Switcher (Zero API Key Required)
  const updateTileLayer = (map: L.Map, style: MapStyle) => {
    if (activeTileLayerRef.current) {
      map.removeLayer(activeTileLayerRef.current);
      activeTileLayerRef.current = null;
    }
    if (activeLabelLayerRef.current) {
      map.removeLayer(activeLabelLayerRef.current);
      activeLabelLayerRef.current = null;
    }

    if (style === 'satellite') {
      const sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 19,
        attribution: 'Tiles &copy; Esri High-Resolution Satellite (Zero API Key)',
      }).addTo(map);

      const labels = L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager_only_labels/{z}/{x}/{y}{r}.png', {
        maxZoom: 19,
      }).addTo(map);

      activeTileLayerRef.current = sat;
      activeLabelLayerRef.current = labels;
    } else if (style === 'topo') {
      const topo = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
        maxZoom: 17,
        attribution: 'Map &copy; OpenTopoMap (CC-BY-SA, Zero API Key)',
      }).addTo(map);
      activeTileLayerRef.current = topo;
    } else if (style === 'dark') {
      const dark = L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors &copy; CARTO (Zero API Key)',
      }).addTo(map);
      activeTileLayerRef.current = dark;
    } else {
      // OpenStreetMap Official Standard Tiles - 100% Free & Open Source, Community Driven, Zero API Key Required
      const osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a> contributors (Free & Open Source, Zero API Key)',
      }).addTo(map);
      activeTileLayerRef.current = osm;
    }
    setMapStyle(style);
  };

  // Render Global World Problem Clusters (Hundreds of thousands of incidents)
  useEffect(() => {
    if (!mapInstanceRef.current || !globalClustersLayerRef.current) return;
    const layer = globalClustersLayerRef.current;
    layer.clearLayers();

    if (!isGlobalMode) return;

    GLOBAL_INCIDENT_CLUSTERS.forEach(cluster => {
      const html = `
        <div style="
          background: radial-gradient(circle, rgba(239, 68, 68, 0.85) 0%, rgba(185, 28, 28, 0.95) 70%, rgba(127, 29, 29, 1) 100%);
          width: 52px;
          height: 52px;
          border-radius: 50%;
          border: 3px solid #ffffff;
          box-shadow: 0 0 20px rgba(239, 68, 68, 0.7);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          color: white;
          cursor: pointer;
          transition: transform 0.2s ease;
        ">
          <span style="font-size: 11px; font-weight: 900; line-height: 1;">${(cluster.incidentCount / 1000).toFixed(1)}k</span>
          <span style="font-size: 8px; font-weight: 700; text-transform: uppercase;">Issues</span>
        </div>
      `;

      const icon = L.divIcon({
        className: 'global-cluster-beacon',
        html,
        iconSize: [52, 52],
        iconAnchor: [26, 26],
      });

      const marker = L.marker([cluster.lat, cluster.lng], { icon });

      const popupHtml = `
        <div style="font-family: system-ui, sans-serif; min-width: 220px; padding: 4px; color: #0f172a;">
          <h4 style="margin: 0 0 4px 0; font-size: 13px; font-weight: 800;">${cluster.cityName}</h4>
          <p style="margin: 0 0 6px 0; font-size: 11px; color: #64748b;">${cluster.country} • ${cluster.region}</p>
          <div style="background: #fee2e2; color: #991b1b; padding: 4px 8px; border-radius: 6px; font-size: 11px; font-weight: 700; margin-bottom: 6px;">
            🚨 ${cluster.incidentCount.toLocaleString()} Active Civic Problems
          </div>
          <div style="font-size: 10px; color: #334155; line-height: 1.4;">
            Potholes: ${cluster.breakdown.potholes.toLocaleString()} • Waste: ${cluster.breakdown.garbage.toLocaleString()}<br/>
            Streetlights: ${cluster.breakdown.lighting.toLocaleString()} • Drainage: ${cluster.breakdown.drainage.toLocaleString()}
          </div>
        </div>
      `;
      marker.bindPopup(popupHtml);

      marker.on('click', (e: L.LeafletMouseEvent) => {
        L.DomEvent.stopPropagation(e);
        if (mapInstanceRef.current) {
          mapInstanceRef.current.flyTo([cluster.lat, cluster.lng], 12, { duration: 1.8 });
          setIsGlobalMode(false);
        }
      });

      layer.addLayer(marker);
    });
  }, [isGlobalMode]);

  // Toggle Global Mode
  const handleToggleGlobalMode = () => {
    if (!mapInstanceRef.current) return;
    if (!isGlobalMode) {
      mapInstanceRef.current.flyTo([22, 10], 2, { duration: 1.8 });
      setIsGlobalMode(true);
    } else {
      mapInstanceRef.current.flyTo(userLocation, 13, { duration: 1.8 });
      setIsGlobalMode(false);
    }
  };

  // Render Fuel Stations
  useEffect(() => {
    if (!mapInstanceRef.current || !fuelLayerRef.current) return;
    const layer = fuelLayerRef.current;
    layer.clearLayers();

    if (!showFuelPumps || isGlobalMode) return;

    FUEL_STATIONS.forEach(station => {
      const html = `
        <div style="
          background-color: #059669;
          width: 30px;
          height: 30px;
          border-radius: 50%;
          border: 2px solid white;
          box-shadow: 0 3px 8px rgba(0,0,0,0.35);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 14px;
          cursor: pointer;
        ">
          ⛽
        </div>
      `;

      const icon = L.divIcon({
        className: 'fuel-pin',
        html,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
      });

      const marker = L.marker([station.lat, station.lng], { icon });

      marker.on('click', (e: L.LeafletMouseEvent) => {
        L.DomEvent.stopPropagation(e);
        setSelectedFuel(station);
        setSelectedToll(null);
        setSelectedComplaint(null);
        setSelectedPoi(null);
      });

      layer.addLayer(marker);
    });
  }, [showFuelPumps, isGlobalMode]);

  // Render Toll Plazas
  useEffect(() => {
    if (!mapInstanceRef.current || !tollLayerRef.current) return;
    const layer = tollLayerRef.current;
    layer.clearLayers();

    if (!showTolls || isGlobalMode) return;

    TOLL_PLAZAS.forEach(toll => {
      const html = `
        <div style="
          background-color: #d97706;
          width: 30px;
          height: 30px;
          border-radius: 50%;
          border: 2px solid white;
          box-shadow: 0 3px 8px rgba(0,0,0,0.35);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 14px;
          cursor: pointer;
        ">
          🚧
        </div>
      `;

      const icon = L.divIcon({
        className: 'toll-pin',
        html,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
      });

      const marker = L.marker([toll.lat, toll.lng], { icon });

      marker.on('click', (e: L.LeafletMouseEvent) => {
        L.DomEvent.stopPropagation(e);
        setSelectedToll(toll);
        setSelectedFuel(null);
        setSelectedComplaint(null);
        setSelectedPoi(null);
      });

      layer.addLayer(marker);
    });
  }, [showTolls, isGlobalMode]);

  // Render Landmarks / POIs
  useEffect(() => {
    if (!mapInstanceRef.current || !poiLayerRef.current) return;
    poiLayerRef.current.clearLayers();

    if (!showPois || isGlobalMode) return;

    DELHI_LANDMARKS.forEach(poi => {
      const getPoiBadge = (cat: string) => {
        switch (cat) {
          case 'transit': return { emoji: '🚇', bg: '#0284c7' };
          case 'hospital': return { emoji: '🏥', bg: '#ef4444' };
          case 'monument': return { emoji: '🏛️', bg: '#f59e0b' };
          case 'market': return { emoji: '🛍️', bg: '#8b5cf6' };
          default: return { emoji: '📍', bg: '#10b981' };
        }
      };

      const meta = getPoiBadge(poi.category);

      const html = `
        <div style="
          background-color: ${meta.bg};
          width: 32px;
          height: 32px;
          border-radius: 50%;
          border: 2px solid white;
          box-shadow: 0 3px 8px rgba(0,0,0,0.35);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 15px;
          cursor: pointer;
        ">
          ${meta.emoji}
        </div>
      `;

      const icon = L.divIcon({
        className: 'google-poi-pin',
        html,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const marker = L.marker([poi.lat, poi.lng], { icon });

      marker.on('click', (e: L.LeafletMouseEvent) => {
        L.DomEvent.stopPropagation(e);
        setSelectedPoi(poi);
        setSelectedComplaint(null);
        setSelectedFuel(null);
        setSelectedToll(null);
        setDestination([poi.lat, poi.lng]);
        setDestinationName(poi.name);
      });

      poiLayerRef.current?.addLayer(marker);
    });
  }, [showPois, isGlobalMode]);

  // Render Civic Complaints
  useEffect(() => {
    if (!mapInstanceRef.current || !markersLayerRef.current) return;
    markersLayerRef.current.clearLayers();

    if (!showComplaints || isGlobalMode) return;

    complaints.forEach(c => {
      if (!c.location?.lat || !c.location?.lng) return;

      const catMeta = CIVIC_CATEGORIES[c.category] || { color: '#6366F1' };
      const sevColor = c.severity === 'critical' ? '#dc2626' : c.severity === 'high' ? '#ea580c' : catMeta.color;

      const emojiMap: Record<string, string> = {
        cctv: '📹',
        police: '👮',
        theft: '⚠️',
        pothole: '🕳️',
        streetlight: '💡',
        garbage: '🗑️',
        water_leakage: '💧',
        traffic: '🚦',
        damaged_road: '🚧',
        public_safety: '🚨',
      };
      const pinEmoji = emojiMap[c.category] || '!';

      const markerHtml = `
        <div style="
          background-color: ${sevColor};
          width: 30px;
          height: 30px;
          border-radius: 50% 50% 50% 0;
          transform: rotate(-45deg);
          border: 2px solid white;
          box-shadow: 0 4px 8px rgba(0,0,0,0.4);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
        ">
          <span style="transform: rotate(45deg); color: white; font-weight: 900; font-size: 13px;">${pinEmoji}</span>
        </div>
      `;

      const icon = L.divIcon({
        className: 'cityfix-complaint-pin',
        html: markerHtml,
        iconSize: [30, 30],
        iconAnchor: [15, 30],
      });

      const marker = L.marker([c.location.lat, c.location.lng], { icon });

      marker.on('click', (e: L.LeafletMouseEvent) => {
        L.DomEvent.stopPropagation(e);
        setSelectedComplaint(c);
        setSelectedPoi(null);
        setSelectedFuel(null);
        setSelectedToll(null);
      });

      markersLayerRef.current?.addLayer(marker);
    });
  }, [complaints, showComplaints, isGlobalMode]);

  // Live GPS / Network Location Refresh
  const toggleLiveGps = () => {
    setGpsActive(true);
    setHasManualOrigin(false);
    hasManualOriginRef.current = false;
    hasInitiallyCenteredGpsRef.current = false;

    const fallbackLocate = () => {
      fetchLiveApproximateLocation(apiClient.getServerUrl()).then(approx => {
        if (!approx) return;
        const coords: [number, number] = [approx.lat, approx.lng];
        setUserLocation(coords);
        setOriginLocation(coords);
        setOriginName(approx.label || 'Live Network Location');
        renderGpsBeacon(coords, 250);
        if (mapInstanceRef.current && !isGlobalMode) {
          mapInstanceRef.current.setView(coords, 14);
        }
      });
    };

    if (!navigator.geolocation) {
      fallbackLocate();
      return;
    }

    navigator.geolocation.getCurrentPosition(
      pos => {
        const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        hasGpsLockRef.current = true;
        setUserLocation(coords);
        setOriginLocation(coords);
        setOriginName('Your Location (Live GPS)');
        processNavigationGpsUpdate(coords, pos.coords.speed, pos.coords.heading);
        renderGpsBeacon(coords, pos.coords.accuracy);

        if (mapInstanceRef.current && !isGlobalMode) {
          mapInstanceRef.current.setView(coords, 15);
          hasInitiallyCenteredGpsRef.current = true;
        }
      },
      () => {
        fallbackLocate();
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const renderGpsBeacon = (coords: [number, number], accuracy: number) => {
    if (!gpsLayerRef.current) return;
    gpsLayerRef.current.clearLayers();

    let beaconHtml = '';
    if (isNavigatingRef.current) {
      beaconHtml = `
        <div style="position: relative; width: 42px; height: 42px; transform: rotate(${compassHeading}deg); transition: transform 0.25s cubic-bezier(0.4, 0, 0.2, 1); display: flex; align-items: center; justify-content: center;">
          <div style="position: absolute; inset: 0; background: #2563eb; border-radius: 50%; opacity: 0.35; animation: ping 1.8s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
          <div style="
            width: 38px;
            height: 38px;
            background: #1d4ed8;
            border: 3.5px solid #ffffff;
            border-radius: 50%;
            box-shadow: 0 4px 14px rgba(29, 78, 216, 0.7);
            display: flex;
            align-items: center;
            justify-content: center;
          ">
            <div style="
              width: 0;
              height: 0;
              border-left: 8px solid transparent;
              border-right: 8px solid transparent;
              border-bottom: 16px solid #ffffff;
              margin-top: -3px;
            "></div>
          </div>
        </div>
      `;
    } else {
      beaconHtml = `
        <div style="position: relative; width: 28px; height: 28px;">
          <div style="position: absolute; inset: 0; background: #2563eb; border-radius: 50%; opacity: 0.35; animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
          <div style="position: absolute; inset: 4px; background: #2563eb; border: 3px solid #ffffff; border-radius: 50%; box-shadow: 0 0 10px #60a5fa;"></div>
        </div>
      `;
    }

    const icon = L.divIcon({
      className: 'google-gps-beacon',
      html: beaconHtml,
      iconSize: isNavigatingRef.current ? [42, 42] : [28, 28],
      iconAnchor: isNavigatingRef.current ? [21, 21] : [14, 14],
    });

    L.marker(coords, { icon, zIndexOffset: 1000 }).addTo(gpsLayerRef.current);
    if (!isNavigatingRef.current) {
      L.circle(coords, {
        radius: Math.max(15, accuracy || 15),
        color: '#2563eb',
        fillColor: '#60a5fa',
        fillOpacity: 0.12,
        weight: 1.5,
      }).addTo(gpsLayerRef.current);
    }
  };

  // Route Calculation with OSRM (distance-checked to prevent micro-jitter loop)
  useEffect(() => {
    if (!destination || !originLocation || isGlobalMode) return;

    const pairKey = `${originLocation[0].toFixed(5)},${originLocation[1].toFixed(5)}->${destination[0].toFixed(5)},${destination[1].toFixed(5)}`;
    if (lastRoutedPairRef.current === pairKey && routingResult) {
      return;
    }
    lastRoutedPairRef.current = pairKey;

    setIsCalculatingRoute(true);

    calculateCivicRoutes(originLocation, destination, complaints)
      .then(res => {
        setRoutingResult(res);
        setIsCalculatingRoute(false);
      })
      .catch(() => {
        setIsCalculatingRoute(false);
      });
  }, [originLocation, destination, complaints, isGlobalMode]);

  // Draw Polylines (fit bounds only once per route destination to prevent loop zooming)
  useEffect(() => {
    if (!mapInstanceRef.current || !routeLayerRef.current || !routingResult || !destination || !originLocation || isGlobalMode) return;
    const map = mapInstanceRef.current;
    const routeLayer = routeLayerRef.current;
    routeLayer.clearLayers();

    const route = activeRouteType === 'safe' ? routingResult.safe : routingResult.shortest;
    if (!route || route.coordinates.length < 2) return;

    // Start Pin (Green)
    const startIcon = L.divIcon({
      className: 'google-start-pin',
      html: `
        <div style="
          background-color: #10b981;
          width: 30px;
          height: 30px;
          border-radius: 50% 50% 50% 0;
          transform: rotate(-45deg);
          border: 3px solid white;
          box-shadow: 0 4px 10px rgba(0,0,0,0.45);
          display: flex;
          align-items: center;
          justify-content: center;
        ">
          <span style="transform: rotate(45deg); color: white; font-weight: 900; font-size: 13px;">📍</span>
        </div>
      `,
      iconSize: [30, 30],
      iconAnchor: [15, 30],
    });
    L.marker(originLocation, { icon: startIcon }).addTo(routeLayer);

    // Destination Pin (Red)
    const destIcon = L.divIcon({
      className: 'google-dest-pin',
      html: `
        <div style="
          background-color: #ea4335;
          width: 32px;
          height: 32px;
          border-radius: 50% 50% 50% 0;
          transform: rotate(-45deg);
          border: 3px solid white;
          box-shadow: 0 4px 10px rgba(0,0,0,0.45);
          display: flex;
          align-items: center;
          justify-content: center;
        ">
          <div style="width: 10px; height: 10px; background: white; border-radius: 50%; transform: rotate(45deg);"></div>
        </div>
      `,
      iconSize: [32, 32],
      iconAnchor: [16, 32],
    });
    L.marker(destination, { icon: destIcon }).addTo(routeLayer);

    const routeKey = `${originLocation[0].toFixed(4)},${originLocation[1].toFixed(4)}->${destination[0].toFixed(4)},${destination[1].toFixed(4)}_${activeRouteType}`;

    if (activeRouteType === 'safe') {
      const line = L.polyline(route.coordinates, {
        color: '#1a73e8',
        weight: 7,
        opacity: 0.95,
      }).addTo(routeLayer);

      if (hasFittedRouteForDestRef.current !== routeKey) {
        const bounds = line.getBounds();
        if (bounds.isValid()) {
          map.fitBounds(bounds, { padding: [70, 70], maxZoom: 16 });
          hasFittedRouteForDestRef.current = routeKey;
        }
      }
    } else {
      const line = L.polyline(route.coordinates, {
        color: '#64748b',
        weight: 6,
        opacity: 0.9,
      }).addTo(routeLayer);

      route.hazards.forEach(h => {
        const warnIcon = L.divIcon({
          className: 'hazard-pin',
          html: `<div style="background: #ef4444; color: white; width: 22px; height: 22px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: bold; border: 2px solid white;">⚠️</div>`,
          iconSize: [22, 22],
          iconAnchor: [11, 11],
        });
        L.marker([h.location.lat, h.location.lng], { icon: warnIcon }).addTo(routeLayer);
      });

      if (hasFittedRouteForDestRef.current !== routeKey) {
        const bounds = line.getBounds();
        if (bounds.isValid()) {
          map.fitBounds(bounds, { padding: [70, 70], maxZoom: 16 });
          hasFittedRouteForDestRef.current = routeKey;
        }
      }
    }
  }, [routingResult, activeRouteType, destination, originLocation, isGlobalMode]);

  const activeRoute = routingResult ? (activeRouteType === 'safe' ? routingResult.safe : routingResult.shortest) : null;
  const commuteEconomics = activeRoute ? calculateCommuteEconomics(activeRoute.distanceKm) : null;
  const currentRoute = activeRoute;
  const currentActiveStep = currentRoute?.steps?.[currentStepIndex];
  const nextActiveStep = currentRoute?.steps?.[currentStepIndex + 1];
  const estimatedArrivalTime = new Date(Date.now() + (navRemainingTimeMin || 1) * 60000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const flyToLocation = (lat: number, lng: number, name: string) => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([lat, lng], 15, { duration: 1.5 });
    }
    setDestination([lat, lng]);
    setDestinationName(name);
    setIsDirectionsOpen(true);
    setSearchQuery('');
    setIsSearchFocused(false);
  };

  return (
    <div className="relative w-full h-[calc(100vh-140px)] rounded-2xl overflow-hidden border border-slate-800 shadow-2xl bg-slate-950 font-sans">
      {/* 1. FULL CANVAS MAP CONTAINER */}
      <div ref={mapContainerRef} className="absolute inset-0 w-full h-full z-0" />

      {/* GOOGLE MAPS REAL-TIME NAVIGATION HUD (TOP MANEUVER BANNER) */}
      {isNavigating && currentRoute && (
        <div className="absolute top-4 left-4 right-4 z-[2000] max-w-xl mx-auto animate-in slide-in-from-top duration-300">
          <div className="bg-emerald-900/95 text-white rounded-2xl shadow-2xl border-2 border-emerald-500/50 p-4 space-y-2 backdrop-blur-md">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-2xl bg-white text-emerald-900 flex items-center justify-center text-3xl font-black shadow-lg shrink-0">
                {currentActiveStep?.icon || '⬆️'}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-black tracking-tight text-white">
                    In {currentActiveStep?.distanceMeters || 100} m
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setIsVoiceMuted(!isVoiceMuted)}
                      className={`p-2 rounded-xl text-xs font-bold transition-all ${
                        isVoiceMuted ? 'bg-emerald-950/80 text-emerald-400' : 'bg-emerald-700 text-white shadow'
                      }`}
                      title={isVoiceMuted ? 'Unmute Voice Prompts' : 'Mute Voice Prompts'}
                    >
                      {isVoiceMuted ? '🔇' : '🔊'}
                    </button>
                    <button
                      onClick={() => setShowFullStepList(!showFullStepList)}
                      className="p-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-xs font-bold"
                      title="View all turns"
                    >
                      📋
                    </button>
                  </div>
                </div>

                <p className="text-base font-extrabold text-emerald-100 leading-snug truncate mt-0.5">
                  {currentActiveStep?.instruction || 'Continue on route'}
                </p>

                {nextActiveStep && (
                  <p className="text-xs text-emerald-200 mt-1 flex items-center gap-1.5 truncate">
                    <span>Then</span>
                    <span className="font-bold">{nextActiveStep.icon}</span>
                    <span>{nextActiveStep.instruction}</span>
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FULL STEP LIST MODAL */}
      {showFullStepList && isNavigating && currentRoute && (
        <div className="fixed inset-0 z-[3000] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-5 shadow-2xl text-white space-y-4 max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <span>🧭</span> Full Turn-by-Turn Route Guidance
              </h3>
              <button
                onClick={() => setShowFullStepList(false)}
                className="text-slate-400 hover:text-white font-bold text-xs"
              >
                ✕
              </button>
            </div>
            <div className="overflow-y-auto space-y-2 flex-1 pr-1 text-xs">
              {currentRoute.steps.map((st, i) => (
                <div
                  key={st.id || i}
                  className={`p-2.5 rounded-xl border flex items-center gap-3 ${
                    i === currentStepIndex
                      ? 'bg-emerald-950/80 border-emerald-500 font-bold text-emerald-300'
                      : i < currentStepIndex
                      ? 'bg-slate-800/40 border-slate-800 text-slate-500 line-through'
                      : 'bg-slate-800/80 border-slate-700 text-slate-300'
                  }`}
                >
                  <span className="text-xl w-6 text-center">{st.icon}</span>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold leading-tight">{st.instruction}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">{st.streetName}</p>
                  </div>
                  {st.distanceMeters > 0 && (
                    <span className="font-mono text-[11px] font-bold text-slate-400 shrink-0">
                      {st.distanceMeters} m
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* GOOGLE MAPS REAL-TIME NAVIGATION STATUS (BOTTOM STATUS BAR) */}
      {isNavigating && (
        <div className="absolute bottom-6 left-4 right-4 z-[2000] max-w-xl mx-auto animate-in slide-in-from-bottom duration-300">
          <div className="bg-slate-900/95 border border-slate-700/80 rounded-2xl shadow-2xl p-4 text-white backdrop-blur-md">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-black text-emerald-400">
                    {navRemainingTimeMin} min
                  </span>
                  <span className="text-sm font-bold text-slate-400">
                    ({navRemainingDistanceKm} km)
                  </span>
                </div>
                <div className="flex items-center gap-2.5 text-xs text-slate-300 mt-1">
                  <span>ETA: <strong className="text-white">{estimatedArrivalTime}</strong></span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1 text-teal-400 font-bold">
                    <span>⚡</span> {currentSpeedKmh} km/h
                  </span>
                  <span>•</span>
                  <span className="text-emerald-400 font-semibold truncate max-w-[120px]">
                    🛡️ Safe Corridor
                  </span>
                </div>
              </div>

              <button
                onClick={stopNavigation}
                className="px-5 py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black shadow-lg shadow-rose-600/30 transition-all flex items-center gap-1.5 hover:scale-105 shrink-0"
              >
                <span>✕</span> Exit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. FLOATING OPENSTREETMAP SEARCH & DIRECTIONS (Top-Left) */}
      {!isNavigating && (
      <div className="absolute top-4 left-4 z-[1000] w-96 max-w-[calc(100vw-32px)] space-y-2">
        {/* Zero API Key Free Map Status Indicator */}
        <div className="flex items-center justify-between px-2 text-[11px]">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900/90 backdrop-blur-md text-emerald-400 font-semibold border border-emerald-500/30 shadow-lg">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            100% Free OpenStreetMap (Zero API Key)
          </span>
        </div>

        {reportSuccessMsg && (
          <div className="p-2.5 rounded-xl bg-emerald-950/95 border border-emerald-500 text-emerald-300 text-xs font-bold shadow-xl animate-in fade-in">
            {reportSuccessMsg}
          </div>
        )}
        {!isDirectionsOpen ? (
          <>
          <div className="relative bg-white dark:bg-slate-900 rounded-full shadow-2xl border border-slate-200 dark:border-slate-800 flex items-center px-4 py-2.5 gap-3">
            <SearchIcon size={18} className="text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              onFocus={() => setIsSearchFocused(true)}
              placeholder="Search places, landmarks, fuel, tolls (OpenStreetMap)..."
              className="flex-1 bg-transparent text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="text-slate-400 hover:text-slate-600 text-xs font-bold">
                ✕
              </button>
            )}
            <div className="h-4 w-px bg-slate-200 dark:bg-slate-700" />
            <button
              onClick={() => setIsDirectionsOpen(true)}
              title="Get Directions"
              className="w-8 h-8 rounded-full bg-blue-600 hover:bg-blue-700 flex items-center justify-center text-white shadow-md transition-transform hover:scale-105"
            >
              <span className="text-sm font-bold">🧭</span>
            </button>
            <button
              onClick={() => {
                setReportLocation(userLocation);
                setIsReportModalOpen(true);
              }}
              title="Report Incident on Map"
              className="px-3 py-1.5 rounded-full bg-rose-600 hover:bg-rose-700 flex items-center justify-center text-white text-xs font-bold shadow-md transition-transform hover:scale-105 gap-1"
            >
              <span>🚨</span> Report
            </button>
          </div>

          {/* Nearest Emergency Services Quick Redirect Bar */}
          <div className="bg-slate-900/95 backdrop-blur-md border border-slate-700/80 rounded-2xl p-2.5 shadow-2xl space-y-2">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-black uppercase tracking-wider text-rose-400 flex items-center gap-1">
                <span>🆘</span> Nearest Emergency Redirect
              </span>
              <button
                type="button"
                onClick={() => {
                  loadNearbyEmergencies(originLocation[0], originLocation[1]);
                  setShowEmergencyPanel(!showEmergencyPanel);
                }}
                className="text-[11px] font-bold text-sky-400 hover:text-sky-300"
              >
                {showEmergencyPanel ? 'Hide List ▲' : `Browse All (${emergencyServices.length}) ▼`}
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={() => redirectToNearestEmergency('hospital')}
                className="py-1.5 px-1 rounded-xl bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/40 text-[11px] font-bold transition-all text-center"
              >
                🏥 Hospital
              </button>
              <button
                type="button"
                onClick={() => redirectToNearestEmergency('police')}
                className="py-1.5 px-1 rounded-xl bg-blue-600/20 hover:bg-blue-600 text-blue-300 hover:text-white border border-blue-500/40 text-[11px] font-bold transition-all text-center"
              >
                🚓 Police
              </button>
              <button
                type="button"
                onClick={() => redirectToNearestEmergency('fire_station')}
                className="py-1.5 px-1 rounded-xl bg-amber-600/20 hover:bg-amber-600 text-amber-300 hover:text-white border border-amber-500/40 text-[11px] font-bold transition-all text-center"
              >
                🚒 Fire
              </button>
              <button
                type="button"
                onClick={() => redirectToNearestEmergency('pharmacy')}
                className="py-1.5 px-1 rounded-xl bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/40 text-[11px] font-bold transition-all text-center"
              >
                💊 Medical
              </button>
            </div>
          </div>

          {showEmergencyPanel && (
            <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 p-2.5 shadow-2xl rounded-2xl max-h-64 overflow-y-auto space-y-2">
              <div className="flex items-center justify-between pb-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-xs font-extrabold text-slate-800 dark:text-white">
                  Nearby Emergency ({isLoadingEmergency ? 'Scanning...' : emergencyServices.length})
                </span>
                <div className="flex gap-1">
                  {(['all', 'hospital', 'police', 'fire_station'] as const).map(cat => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setEmergencyFilter(cat)}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        emergencyFilter === cat
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                      }`}
                    >
                      {cat === 'all' ? 'All' : EMERGENCY_CATEGORY_META[cat].icon}
                    </button>
                  ))}
                </div>
              </div>
              {(emergencyFilter === 'all'
                ? emergencyServices
                : emergencyServices.filter(e => e.category === emergencyFilter)
              ).map(svc => (
                <div
                  key={svc.id}
                  className="flex items-center justify-between gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {svc.icon} {svc.name}
                    </p>
                    <p className="text-[10px] text-slate-500 truncate">
                      {svc.distanceKm} km • {svc.address}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => redirectToSpecificEmergency(svc)}
                    className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold shrink-0"
                  >
                    🧭 Redirect
                  </button>
                </div>
              ))}
            </Card>
          )}
          </>
        ) : (
          <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 p-3 shadow-2xl rounded-2xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
              <div className="flex gap-2">
                <button
                  onClick={() => setTransitMode('driving')}
                  className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all ${
                    transitMode === 'driving' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  🚗 Drive
                </button>
                <button
                  onClick={() => setTransitMode('walking')}
                  className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all ${
                    transitMode === 'walking' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  🚶 Walk
                </button>
              </div>
              <button
                onClick={() => setIsDirectionsOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white text-xs font-bold p-1"
              >
                ✕
              </button>
            </div>

            <div className="space-y-1.5 relative">
              {/* 1. Origin Input with Global Search & GPS Button */}
              <div className="relative">
                <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/80 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 focus-within:border-blue-500">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                  <input
                    type="text"
                    value={isOriginSearchFocused ? originSearchQuery : originName}
                    onChange={e => {
                      setOriginSearchQuery(e.target.value);
                      if (!isOriginSearchFocused) setIsOriginSearchFocused(true);
                    }}
                    onFocus={() => {
                      setIsOriginSearchFocused(true);
                      setOriginSearchQuery(originName.startsWith('Pinned Start') ? '' : originName);
                    }}
                    placeholder="Search start point worldwide..."
                    className="text-xs font-semibold text-slate-700 dark:text-slate-200 bg-transparent flex-1 focus:outline-none truncate"
                  />
                  {isOriginSearchFocused && originSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setOriginSearchQuery('')}
                      className="text-slate-400 hover:text-slate-600 text-[10px] font-bold"
                    >
                      ✕
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setOriginLocation(userLocation);
                      setOriginName(gpsActive ? 'Your Location (Live GPS)' : 'Current User Location');
                      setHasManualOrigin(false);
                      setIsOriginSearchFocused(false);
                      if (mapInstanceRef.current) {
                        mapInstanceRef.current.panTo(userLocation, { animate: true });
                      }
                    }}
                    title="Use Live GPS Location"
                    className="p-1 rounded-lg bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 hover:bg-blue-200 text-xs font-bold shrink-0 transition-transform hover:scale-105"
                  >
                    🎯 GPS
                  </button>
                </div>

                {/* Origin Autocomplete Dropdown */}
                {isOriginSearchFocused && (originSearchResults.length > 0 || isOriginSearchingGlobal) && (
                  <Card className="absolute top-full left-0 right-0 mt-1 z-[1100] bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 p-2 shadow-2xl rounded-xl max-h-56 overflow-y-auto">
                    {isOriginSearchingGlobal && (
                      <div className="flex items-center gap-2 p-1.5 text-[11px] text-sky-500 font-bold border-b border-slate-100 dark:border-slate-800">
                        <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-ping" />
                        Searching worldwide places...
                      </div>
                    )}
                    {originSearchResults.map(poi => (
                      <div
                        key={'orig-' + poi.id}
                        onClick={() => {
                          setOriginLocation([poi.lat, poi.lng]);
                          setOriginName(poi.name);
                          setHasManualOrigin(true);
                          setIsOriginSearchFocused(false);
                          setOriginSearchQuery('');
                          if (mapInstanceRef.current) {
                            mapInstanceRef.current.panTo([poi.lat, poi.lng], { animate: true });
                          }
                        }}
                        className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-all"
                      >
                        <span className="w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center text-xs shrink-0">
                          {poi.icon || '📍'}
                        </span>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">{poi.name}</h4>
                          <p className="text-[10px] text-slate-500 truncate">{poi.address}</p>
                        </div>
                      </div>
                    ))}
                  </Card>
                )}
              </div>

              {/* 2. Swap Button (Start <-> Destination) */}
              <div className="flex items-center justify-center -my-1 relative z-10">
                <button
                  type="button"
                  onClick={swapLocations}
                  title="Swap Starting Point & Destination"
                  className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-blue-100 dark:hover:bg-blue-900 text-slate-600 dark:text-slate-300 hover:text-blue-600 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-xs font-bold transition-all shadow-sm hover:scale-110"
                >
                  ⇅
                </button>
              </div>

              {/* 3. Destination Input with Global Search */}
              <div className="relative">
                <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/80 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 focus-within:border-blue-500">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-600 shrink-0" />
                  <input
                    type="text"
                    value={isDestSearchFocused ? destSearchQuery : destinationName}
                    onChange={e => {
                      setDestSearchQuery(e.target.value);
                      if (!isDestSearchFocused) setIsDestSearchFocused(true);
                    }}
                    onFocus={() => {
                      setIsDestSearchFocused(true);
                      setDestSearchQuery(destinationName.startsWith('Pinned Destination') ? '' : destinationName);
                    }}
                    placeholder="Search destination worldwide..."
                    className="text-xs font-semibold text-slate-700 dark:text-slate-200 bg-transparent flex-1 focus:outline-none truncate"
                  />
                  {isDestSearchFocused && destSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setDestSearchQuery('')}
                      className="text-slate-400 hover:text-slate-600 text-[10px] font-bold"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Destination Autocomplete Dropdown */}
                {isDestSearchFocused && (destSearchResults.length > 0 || isDestSearchingGlobal) && (
                  <Card className="absolute top-full left-0 right-0 mt-1 z-[1100] bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 p-2 shadow-2xl rounded-xl max-h-56 overflow-y-auto">
                    {isDestSearchingGlobal && (
                      <div className="flex items-center gap-2 p-1.5 text-[11px] text-sky-500 font-bold border-b border-slate-100 dark:border-slate-800">
                        <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-ping" />
                        Searching worldwide places...
                      </div>
                    )}
                    {destSearchResults.map(poi => (
                      <div
                        key={'dest-' + poi.id}
                        onClick={() => {
                          setDestination([poi.lat, poi.lng]);
                          setDestinationName(poi.name);
                          setIsDestSearchFocused(false);
                          setDestSearchQuery('');
                          if (mapInstanceRef.current) {
                            mapInstanceRef.current.panTo([poi.lat, poi.lng], { animate: true });
                          }
                        }}
                        className="flex items-center gap-2.5 p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-all"
                      >
                        <span className="w-6 h-6 rounded-full bg-red-100 dark:bg-red-950 text-red-600 flex items-center justify-center text-xs shrink-0">
                          {poi.icon || '🏁'}
                        </span>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">{poi.name}</h4>
                          <p className="text-[10px] text-slate-500 truncate">{poi.address}</p>
                        </div>
                      </div>
                    ))}
                  </Card>
                )}
              </div>

              {/* In-Map Quick Report Button */}
              <button
                type="button"
                onClick={() => {
                  setReportLocation(destination);
                  setIsReportModalOpen(true);
                }}
                className="w-full py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-rose-600/30 transition-all hover:scale-[1.01]"
              >
                <span>🚨</span> Report Problem at This Location
              </button>
            </div>

            {/* Commute Economics Panel (Travel Time, Fuel & Toll Cost) */}
            {commuteEconomics && (
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/80 space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-500 font-bold flex items-center gap-1">
                    <span>⛽</span> Fuel Consumed:
                  </span>
                  <span className="font-extrabold text-slate-900 dark:text-white">
                    {commuteEconomics.fuelLitres} L (₹{commuteEconomics.fuelCostInr})
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-500 font-bold flex items-center gap-1">
                    <span>🚧</span> Highway Tolls:
                  </span>
                  <span className="font-extrabold text-slate-900 dark:text-white">
                    {commuteEconomics.tollCostInr > 0 ? `₹${commuteEconomics.tollCostInr} (FASTag)` : '₹0 (No Tolls)'}
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs border-t border-slate-200 dark:border-slate-700 pt-1">
                  <span className="font-bold text-slate-700 dark:text-slate-300">Total Commute Cost:</span>
                  <span className="font-black text-emerald-600 text-sm">
                    ₹{commuteEconomics.totalTripCostInr}
                  </span>
                </div>
              </div>
            )}

            {/* Route Cards */}
            {routingResult && (
              <div className="space-y-2 pt-1">
                <div
                  onClick={() => setActiveRouteType('safe')}
                  className={`p-2.5 rounded-xl border cursor-pointer transition-all ${
                    activeRouteType === 'safe'
                      ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-500 shadow-sm'
                      : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="text-xs font-black text-blue-700 dark:text-blue-400">
                        🛡️ Clean & Safe (Best Route)
                      </span>
                      <p className="text-[11px] text-slate-500">
                        0 Hazards • Pothole-free
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                        {routingResult.safe.durationMinutes} min
                      </span>
                      <p className="text-[10px] text-slate-400">{routingResult.safe.distanceKm} km</p>
                    </div>
                  </div>
                </div>

                <div
                  onClick={() => setActiveRouteType('shortest')}
                  className={`p-2.5 rounded-xl border cursor-pointer transition-all ${
                    activeRouteType === 'shortest'
                      ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-500 shadow-sm'
                      : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="text-xs font-black text-rose-700 dark:text-rose-400">
                        ⚡ Shortest Direct Route
                      </span>
                      <p className="text-[11px] text-rose-500">
                        ⚠️ {routingResult.shortest.hazardsCount} Hazards Detected
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                        {routingResult.shortest.durationMinutes} min
                      </span>
                      <p className="text-[10px] text-slate-400">{routingResult.shortest.distanceKm} km</p>
                    </div>
                  </div>
                </div>

                {/* Google Maps Real-Time Navigation Activation */}
                <button
                  type="button"
                  onClick={startNavigation}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black text-xs shadow-xl shadow-emerald-600/30 transition-all flex items-center justify-center gap-2 hover:scale-[1.01]"
                >
                  <span className="text-base">🚀</span> Start Real-Time Navigation (Google Maps Mode)
                </button>
              </div>
            )}
          </Card>
        )}

        {/* Autocomplete Dropdown List */}
        {isSearchFocused && (searchResults.length > 0 || isSearchingGlobal) && (
          <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 p-2 shadow-2xl rounded-2xl max-h-72 overflow-y-auto">
            {isSearchingGlobal && (
              <div className="flex items-center gap-2 p-2 text-xs text-sky-500 font-bold border-b border-slate-100 dark:border-slate-800">
                <span className="w-2 h-2 rounded-full bg-sky-400 animate-ping" />
                Searching worldwide destinations on OpenStreetMap...
              </div>
            )}
            {searchResults.map(poi => (
              <div
                key={poi.id}
                onClick={() => flyToLocation(poi.lat, poi.lng, poi.name)}
                className="flex items-center gap-3 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-all"
              >
                <span className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-sm flex-shrink-0">
                  {poi.icon || (poi.category === 'transit' ? '🚇' : poi.category === 'hospital' ? '🏥' : poi.category === 'market' ? '🛍️' : '🏛️')}
                </span>
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">{poi.name}</h4>
                  <p className="text-[11px] text-slate-500 truncate">{poi.address}</p>
                </div>
              </div>
            ))}
          </Card>
        )}
      </div>
      )}

      {/* 3. LIVE FUEL TICKER (Top-Center) */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[1000] hidden md:flex items-center gap-3 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-4 py-2 rounded-full border border-slate-200 dark:border-slate-800 shadow-xl text-xs">
        <span className="font-extrabold text-slate-900 dark:text-white flex items-center gap-1">
          <span>⛽</span> Live Fuel Rates:
        </span>
        <span className="text-slate-600 dark:text-slate-300">
          Petrol: <strong className="text-emerald-600">₹{LIVE_FUEL_BENCHMARKS.petrol}</strong>/L
        </span>
        <span className="text-slate-300 dark:text-slate-700">|</span>
        <span className="text-slate-600 dark:text-slate-300">
          Diesel: <strong className="text-blue-600">₹{LIVE_FUEL_BENCHMARKS.diesel}</strong>/L
        </span>
        <span className="text-slate-300 dark:text-slate-700">|</span>
        <span className="text-slate-600 dark:text-slate-300">
          CNG: <strong className="text-teal-600">₹{LIVE_FUEL_BENCHMARKS.cng}</strong>/kg
        </span>
      </div>

      {/* 4. GOOGLE MAPS LAYER SWITCHER & GLOBAL WORLD VIEW (Bottom-Left) */}
      <div className="absolute bottom-6 left-4 z-[1000] flex items-center gap-2">
        <button
          onClick={() => {
            if (!mapInstanceRef.current) return;
            const next = mapStyle === 'satellite' ? 'streets' : 'satellite';
            updateTileLayer(mapInstanceRef.current, next);
          }}
          className="group relative w-16 h-16 rounded-xl overflow-hidden border-2 border-white dark:border-slate-800 shadow-2xl transition-transform hover:scale-105"
        >
          <img
            src={
              mapStyle === 'satellite'
                ? 'https://a.basemaps.cartocdn.com/rastertiles/voyager/12/2932/1654.png'
                : 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/12/1654/2932'
            }
            alt="Layer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
            <span className="text-[10px] font-black text-white uppercase tracking-wider drop-shadow">
              {mapStyle === 'satellite' ? 'Map' : 'Satellite'}
            </span>
          </div>
        </button>

        {/* Layer Pills & World Mode Toggle */}
        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-800 shadow-xl flex items-center gap-2 text-xs">
          <button
            onClick={handleToggleGlobalMode}
            className={`px-3 py-1 rounded-full text-[11px] font-black transition-all flex items-center gap-1 ${
              isGlobalMode ? 'bg-amber-500 text-white shadow-md animate-pulse' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            <span>🌍</span> {isGlobalMode ? 'Global (469k+)' : 'World Incidents'}
          </button>
          <button
            onClick={() => setShowFuelPumps(!showFuelPumps)}
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all ${
              showFuelPumps ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300' : 'text-slate-400'
            }`}
          >
            ⛽ Fuel Pumps
          </button>
          <button
            onClick={() => setShowTolls(!showTolls)}
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all ${
              showTolls ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300' : 'text-slate-400'
            }`}
          >
            🚧 Tolls
          </button>
          <button
            onClick={() => setShowComplaints(!showComplaints)}
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all ${
              showComplaints ? 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300' : 'text-slate-400'
            }`}
          >
            ⚠️ Hazards ({complaints.length})
          </button>
        </div>
      </div>

      {/* 5. FLOATING CONTROLS (Bottom-Right) */}
      <div className="absolute bottom-6 right-4 z-[1000] flex flex-col items-center gap-2">
        <button
          onClick={() => {
            toggleLiveGps();
            if (mapInstanceRef.current && userLocation) {
              mapInstanceRef.current.panTo(userLocation, { animate: true });
            }
          }}
          title="Center on My Real-Time Location"
          className={`w-11 h-11 rounded-full shadow-2xl flex items-center justify-center transition-all ${
            gpsActive
              ? 'bg-blue-600 text-white shadow-blue-500/50 scale-105'
              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <span className="text-lg">🎯</span>
        </button>
        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
          <button
            onClick={() => mapInstanceRef.current?.zoomIn()}
            className="w-10 h-10 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold text-base border-b border-slate-200 dark:border-slate-800"
          >
            +
          </button>
          <button
            onClick={() => mapInstanceRef.current?.zoomOut()}
            className="w-10 h-10 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold text-base"
          >
            −
          </button>
        </div>
      </div>

      {/* 6. INSPECTION SHEETS (Fuel Station, Toll Plaza, POI, Complaint) */}
      {selectedFuel && (
        <div className="absolute top-4 right-4 z-[1000] w-80 max-w-[calc(100vw-32px)]">
          <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 p-4 shadow-2xl rounded-2xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
              <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                ⛽ {selectedFuel.brand}
              </span>
              <button onClick={() => setSelectedFuel(null)} className="text-slate-400 hover:text-slate-600 text-xs font-bold">✕</button>
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">{selectedFuel.name}</h3>
              <p className="text-xs text-slate-500 mt-0.5">{selectedFuel.address}</p>
            </div>
            <div className="grid grid-cols-2 gap-2 p-2 bg-slate-50 dark:bg-slate-800/60 rounded-xl text-xs">
              <div>
                <p className="text-[10px] text-slate-400">Petrol</p>
                <p className="font-extrabold text-emerald-600">₹{selectedFuel.fuelPrices.petrol}/L</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400">Diesel</p>
                <p className="font-extrabold text-blue-600">₹{selectedFuel.fuelPrices.diesel}/L</p>
              </div>
              {selectedFuel.fuelPrices.cng && (
                <div>
                  <p className="text-[10px] text-slate-400">CNG</p>
                  <p className="font-extrabold text-teal-600">₹{selectedFuel.fuelPrices.cng}/kg</p>
                </div>
              )}
              {selectedFuel.fuelPrices.evCharging && (
                <div>
                  <p className="text-[10px] text-slate-400">EV Fast Charge</p>
                  <p className="font-extrabold text-purple-600">₹{selectedFuel.fuelPrices.evCharging}/kWh</p>
                </div>
              )}
            </div>
            <Button
              size="sm"
              onClick={() => {
                setIsDirectionsOpen(true);
                setDestination([selectedFuel.lat, selectedFuel.lng]);
                setDestinationName(selectedFuel.name);
                setSelectedFuel(null);
              }}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
            >
              🧭 Navigate to Fuel Station
            </Button>
          </Card>
        </div>
      )}

      {selectedToll && (
        <div className="absolute top-4 right-4 z-[1000] w-80 max-w-[calc(100vw-32px)]">
          <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 p-4 shadow-2xl rounded-2xl space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
              <span className="text-xs font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                🚧 Highway Toll Plaza
              </span>
              <button onClick={() => setSelectedToll(null)} className="text-slate-400 hover:text-slate-600 text-xs font-bold">✕</button>
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">{selectedToll.name}</h3>
              <p className="text-xs text-slate-500 mt-0.5">{selectedToll.highway}</p>
            </div>
            <div className="p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Car / Jeep Toll:</span>
                <span className="font-extrabold text-slate-900 dark:text-white">₹{selectedToll.carFee}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">FASTag Status:</span>
                <span className="font-bold text-emerald-600">100% Automated Lane</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Wait Time:</span>
                <span className="font-bold text-blue-600">~{selectedToll.currentWaitTimeMinutes} mins ({selectedToll.lanesCount} lanes)</span>
              </div>
            </div>
          </Card>
        </div>
      )}

      {selectedPoi && (
        <div className="absolute top-4 right-4 z-[1000] w-80 max-w-[calc(100vw-32px)]">
          <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xl rounded-2xl p-0">
            <div className="relative h-36 w-full">
              <img src={selectedPoi.image} alt={selectedPoi.name} className="w-full h-full object-cover" />
              <button onClick={() => setSelectedPoi(null)} className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center text-xs font-bold">✕</button>
            </div>
            <div className="p-4 space-y-2">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">{selectedPoi.name}</h3>
              <p className="text-xs text-slate-500">{selectedPoi.address}</p>
              <Button
                size="sm"
                onClick={() => {
                  setIsDirectionsOpen(true);
                  setDestination([selectedPoi.lat, selectedPoi.lng]);
                  setDestinationName(selectedPoi.name);
                  setSelectedPoi(null);
                }}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
              >
                🧭 Directions
              </Button>
            </div>
          </Card>
        </div>
      )}

      {selectedEmergency && (
        <div className="absolute top-4 right-4 z-[1000] w-80 max-w-[calc(100vw-32px)]">
          <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xl rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
              <span className="text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950 px-2 py-0.5 rounded">
                {selectedEmergency.icon} {EMERGENCY_CATEGORY_META[selectedEmergency.category].label}
              </span>
              <button onClick={() => setSelectedEmergency(null)} className="text-slate-400 hover:text-slate-600 text-xs font-bold">✕</button>
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">{selectedEmergency.name}</h3>
              <p className="text-xs text-slate-500 mt-0.5">{selectedEmergency.address}</p>
            </div>
            <div className="flex items-center justify-between text-xs font-bold bg-slate-50 dark:bg-slate-800/70 p-2.5 rounded-xl">
              <span className="text-teal-500">📏 {selectedEmergency.distanceKm} km away</span>
              {selectedEmergency.phone && <span className="text-blue-400">☎️ {selectedEmergency.phone}</span>}
            </div>
            <Button
              size="sm"
              onClick={() => redirectToSpecificEmergency(selectedEmergency)}
              className="w-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
            >
              🆘 Redirect & Start Route Now
            </Button>
          </Card>
        </div>
      )}

      {selectedComplaint && (
        <div className="absolute top-4 right-4 z-[1000] w-80 max-w-[calc(100vw-32px)]">
          <Card className="bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xl rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
              <span className="text-xs font-mono font-bold text-blue-600 bg-blue-50 dark:bg-blue-950 px-2 py-0.5 rounded">
                {selectedComplaint.tracking_id}
              </span>
              <button onClick={() => setSelectedComplaint(null)} className="text-slate-400 hover:text-slate-600 text-xs font-bold">✕</button>
            </div>
            <div>
              <h3 className="text-xs font-extrabold text-slate-900 dark:text-white leading-snug">{selectedComplaint.title}</h3>
              <p className="text-[11px] text-slate-500 mt-0.5">{selectedComplaint.location.address}</p>
            </div>
            <div className="flex gap-1.5">
              <CategoryBadge category={selectedComplaint.category} />
              <SeverityBadge severity={selectedComplaint.severity} />
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-800/60 p-2 rounded-lg">
              {selectedComplaint.description}
            </p>
            <div className="space-y-2 pt-1">
              <Button
                size="sm"
                onClick={() => {
                  setIsDirectionsOpen(true);
                  setDestination([selectedComplaint.location.lat, selectedComplaint.location.lng]);
                  setDestinationName(selectedComplaint.title);
                  setSelectedComplaint(null);
                }}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
              >
                🧭 Navigate to Site
              </Button>
              <button
                type="button"
                onClick={() => handleDeleteComplaint(selectedComplaint.id)}
                className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md transition-all flex items-center justify-center gap-1.5 hover:scale-[1.01]"
              >
                <span>🗑️</span> Problem Fixed? Remove from Map
              </button>
            </div>
          </Card>
        </div>
      )}

      {/* 6. IN-MAP PROBLEM REPORTING MODAL */}
      {isReportModalOpen && (
        <div className="fixed inset-0 z-[3000] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl text-slate-100 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-xl">🚨</span>
                <h3 className="text-base font-bold text-white">Report Civic Problem on Map</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsReportModalOpen(false)}
                className="text-slate-400 hover:text-white font-bold p-1 text-sm"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-400">
              Pin Location:{' '}
              <span className="font-mono text-teal-400 font-bold">
                {reportLocation
                  ? `${reportLocation[0].toFixed(5)}, ${reportLocation[1].toFixed(5)}`
                  : `${destination[0].toFixed(5)}, ${destination[1].toFixed(5)}`}
              </span>
            </p>

            <form onSubmit={handleDirectReportSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Issue Category & Safety Criteria</label>
                <select
                  value={reportCategory}
                  onChange={e => setReportCategory(e.target.value as CivicCategory)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
                >
                  <option value="theft">⚠️ Theft & Snatching Risk Zone (Crime Hotspot)</option>
                  <option value="cctv">📹 CCTV Surveillance / Blindspot (Camera Needed/Broken)</option>
                  <option value="police">👮 Police Presence & Beat Patrol (Patrol Requested)</option>
                  <option value="pothole">🕳️ Pothole / Crater (Road Damage)</option>
                  <option value="streetlight">💡 Broken Streetlight (Dark Alley Hazard)</option>
                  <option value="water_leakage">💧 Water Main Leakage</option>
                  <option value="garbage">🗑️ Garbage Dump / Solid Waste</option>
                  <option value="traffic">🚦 Severe Traffic Jam / Signal Fault</option>
                  <option value="damaged_road">🚧 Damaged Road / Missing Manhole</option>
                  <option value="public_safety">🚨 Critical Public Safety Emergency</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Problem Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Hazardous deep pothole on right lane"
                  value={reportTitle}
                  onChange={e => setReportTitle(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Severity Level</label>
                <div className="grid grid-cols-4 gap-2">
                  {(['low', 'medium', 'high', 'critical'] as IssueSeverity[]).map(sev => (
                    <button
                      key={sev}
                      type="button"
                      onClick={() => setReportSeverity(sev)}
                      className={`py-1.5 rounded-lg text-xs font-bold capitalize transition-all ${
                        reportSeverity === sev
                          ? sev === 'critical'
                            ? 'bg-rose-600 text-white shadow-lg'
                            : sev === 'high'
                            ? 'bg-amber-600 text-white'
                            : 'bg-blue-600 text-white'
                          : 'bg-slate-800 text-slate-400 border border-slate-700 hover:bg-slate-750'
                      }`}
                    >
                      {sev}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Short Description</label>
                <textarea
                  rows={2}
                  placeholder="Provide any additional detail for maintenance crews..."
                  value={reportDesc}
                  onChange={e => setReportDesc(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsReportModalOpen(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSubmittingReport}
                  className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-bold"
                >
                  {isSubmittingReport ? 'Submitting...' : '🚀 Submit & Pin on Map'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
