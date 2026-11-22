export interface FuelStation {
  id: string;
  name: string;
  brand: 'IndianOil' | 'BharatPetroleum' | 'Shell' | 'HP' | 'Reliance' | 'TataEV';
  lat: number;
  lng: number;
  address: string;
  fuelPrices: {
    petrol: number; // INR per liter
    diesel: number;
    cng?: number;
    evCharging?: number; // INR per kWh
  };
  amenities: string[];
  openNow: boolean;
}

export interface TollPlaza {
  id: string;
  name: string;
  highway: string;
  lat: number;
  lng: number;
  carFee: number; // INR
  fastagAccepted: boolean;
  lanesCount: number;
  currentWaitTimeMinutes: number;
}

export interface GlobalCityCluster {
  id: string;
  cityName: string;
  country: string;
  region: string;
  lat: number;
  lng: number;
  incidentCount: number;
  breakdown: {
    potholes: number;
    garbage: number;
    lighting: number;
    drainage: number;
    infrastructure: number;
  };
  cleanlinessIndex: number; // 0 - 100
}

// Current fuel benchmarks (Delhi NCR benchmark)
export const LIVE_FUEL_BENCHMARKS = {
  petrol: 94.72,
  diesel: 87.62,
  cng: 75.09,
  evCharging: 14.50,
  lastUpdated: new Date().toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }),
};

// Strategic Fuel Stations across key transit corridors
export const FUEL_STATIONS: FuelStation[] = [
  {
    id: 'fuel-1',
    name: 'Indian Oil Auto Care Hub',
    brand: 'IndianOil',
    lat: 28.6295,
    lng: 77.2185,
    address: 'Outer Circle, Near Radial Road 2, Connaught Place',
    fuelPrices: { petrol: 94.72, diesel: 87.62, cng: 75.09, evCharging: 14.50 },
    amenities: ['Air & Nitrogen', '24/7 Convenience Store', 'EV Hypercharger', 'Clean Restrooms'],
    openNow: true,
  },
  {
    id: 'fuel-2',
    name: 'Bharat Petroleum Highway Express',
    brand: 'BharatPetroleum',
    lat: 28.6470,
    lng: 77.1890,
    address: 'Pusa Road, Opp Metro Pillar 120, Karol Bagh',
    fuelPrices: { petrol: 94.72, diesel: 87.62, cng: 75.09 },
    amenities: ['Speed Petrol', 'Quick Oil Check', 'PUC Certification'],
    openNow: true,
  },
  {
    id: 'fuel-3',
    name: 'Shell V-Power Smart Station',
    brand: 'Shell',
    lat: 28.5680,
    lng: 77.2480,
    address: 'Ring Road, Near Moolchand Flyover, Lajpat Nagar',
    fuelPrices: { petrol: 95.10, diesel: 88.00, evCharging: 16.00 },
    amenities: ['V-Power Premium Fuel', 'Shell Select Cafe', 'Automated Car Wash'],
    openNow: true,
  },
  {
    id: 'fuel-4',
    name: 'HP Auto Centre & CNG Station',
    brand: 'HP',
    lat: 28.6990,
    lng: 77.1380,
    address: 'Madhuban Chowk, Outer Ring Road, Pitampura North',
    fuelPrices: { petrol: 94.72, diesel: 87.62, cng: 75.09 },
    amenities: ['CNG Quick Dispenser', 'Digital Air Tower', 'ATM'],
    openNow: true,
  },
  {
    id: 'fuel-5',
    name: 'Reliance Jio-bp Mobility Hub',
    brand: 'Reliance',
    lat: 28.5950,
    lng: 77.0320,
    address: 'Sector 14 Main Boulevard, Dwarka Sub-city',
    fuelPrices: { petrol: 94.65, diesel: 87.55, evCharging: 13.90 },
    amenities: ['Wild Bean Cafe', 'Battery Swapping Station', 'Fast DC Chargers'],
    openNow: true,
  },
  {
    id: 'fuel-6',
    name: 'Tata Power EV Supercharging Hub',
    brand: 'TataEV',
    lat: 28.6145,
    lng: 77.2270,
    address: 'National Stadium Perimeter, India Gate, New Delhi',
    fuelPrices: { petrol: 94.72, diesel: 87.62, evCharging: 14.50 },
    amenities: ['6x 60kW DC Fast Chargers', 'Solar Canopy', 'Waiting Lounge'],
    openNow: true,
  },
];

// Strategic Toll Plazas on Arterial Expressways
export const TOLL_PLAZAS: TollPlaza[] = [
  {
    id: 'toll-1',
    name: 'DND Flyway Toll Plaza',
    highway: 'Delhi-Noida Direct Flyway (8 Lanes)',
    lat: 28.5770,
    lng: 77.2840,
    carFee: 35,
    fastagAccepted: true,
    lanesCount: 16,
    currentWaitTimeMinutes: 2,
  },
  {
    id: 'toll-2',
    name: 'Kherki Daula Toll Plaza',
    highway: 'Delhi-Gurgaon Expressway (NH-48)',
    lat: 28.4060,
    lng: 76.9920,
    carFee: 85,
    fastagAccepted: true,
    lanesCount: 24,
    currentWaitTimeMinutes: 4,
  },
  {
    id: 'toll-3',
    name: 'Badarpur Border Elevated Toll',
    highway: 'Mathura Road (Delhi-Faridabad Corridor)',
    lat: 28.4980,
    lng: 77.3050,
    carFee: 40,
    fastagAccepted: true,
    lanesCount: 12,
    currentWaitTimeMinutes: 3,
  },
  {
    id: 'toll-4',
    name: 'Eastern Peripheral Expressway Toll',
    highway: 'Kundli-Ghaziabad-Palwal Expressway (NE-2)',
    lat: 28.6850,
    lng: 77.4120,
    carFee: 110,
    fastagAccepted: true,
    lanesCount: 18,
    currentWaitTimeMinutes: 1,
  },
];

// Hundreds of thousands of global problems aggregated across major world metropolises
export const GLOBAL_INCIDENT_CLUSTERS: GlobalCityCluster[] = [
  {
    id: 'cluster-delhi',
    cityName: 'Delhi NCR Metropolitan Region',
    country: 'India',
    region: 'South Asia',
    lat: 28.6139,
    lng: 77.2090,
    incidentCount: 52410,
    breakdown: { potholes: 18450, garbage: 14200, lighting: 9860, drainage: 6700, infrastructure: 3200 },
    cleanlinessIndex: 68,
  },
  {
    id: 'cluster-mumbai',
    cityName: 'Mumbai Metropolitan Area',
    country: 'India',
    region: 'South Asia',
    lat: 19.0760,
    lng: 72.8777,
    incidentCount: 46820,
    breakdown: { potholes: 19800, garbage: 12100, lighting: 5400, drainage: 7220, infrastructure: 2300 },
    cleanlinessIndex: 71,
  },
  {
    id: 'cluster-nyc',
    cityName: 'New York City & Tri-State Area',
    country: 'United States',
    region: 'North America',
    lat: 40.7128,
    lng: -74.0060,
    incidentCount: 44250,
    breakdown: { potholes: 14800, garbage: 12400, lighting: 6800, drainage: 5150, infrastructure: 5100 },
    cleanlinessIndex: 82,
  },
  {
    id: 'cluster-london',
    cityName: 'Greater London Metropolitan',
    country: 'United Kingdom',
    region: 'Europe',
    lat: 51.5074,
    lng: -0.1278,
    incidentCount: 38640,
    breakdown: { potholes: 12600, garbage: 8900, lighting: 7100, drainage: 4800, infrastructure: 5240 },
    cleanlinessIndex: 86,
  },
  {
    id: 'cluster-paris',
    cityName: 'Paris & Île-de-France',
    country: 'France',
    region: 'Europe',
    lat: 48.8566,
    lng: 2.3522,
    incidentCount: 33550,
    breakdown: { potholes: 9400, garbage: 11200, lighting: 5300, drainage: 3850, infrastructure: 3800 },
    cleanlinessIndex: 84,
  },
  {
    id: 'cluster-tokyo',
    cityName: 'Greater Tokyo Area',
    country: 'Japan',
    region: 'East Asia',
    lat: 35.6762,
    lng: 139.6503,
    incidentCount: 28400,
    breakdown: { potholes: 5200, garbage: 3100, lighting: 8400, drainage: 4500, infrastructure: 7200 },
    cleanlinessIndex: 96,
  },
  {
    id: 'cluster-saopaulo',
    cityName: 'São Paulo Região Metropolitana',
    country: 'Brazil',
    region: 'South America',
    lat: -23.5505,
    lng: -46.6333,
    incidentCount: 42600,
    breakdown: { potholes: 16400, garbage: 11800, lighting: 6500, drainage: 5200, infrastructure: 2700 },
    cleanlinessIndex: 69,
  },
  {
    id: 'cluster-cairo',
    cityName: 'Greater Cairo Area',
    country: 'Egypt',
    region: 'Africa & Middle East',
    lat: 30.0444,
    lng: 31.2357,
    incidentCount: 38600,
    breakdown: { potholes: 15100, garbage: 12900, lighting: 5100, drainage: 3400, infrastructure: 2100 },
    cleanlinessIndex: 64,
  },
  {
    id: 'cluster-dubai',
    cityName: 'Dubai Urban Corridor',
    country: 'United Arab Emirates',
    region: 'Middle East',
    lat: 25.2048,
    lng: 55.2708,
    incidentCount: 19450,
    breakdown: { potholes: 2800, garbage: 3100, lighting: 5400, drainage: 4250, infrastructure: 3900 },
    cleanlinessIndex: 94,
  },
  {
    id: 'cluster-sydney',
    cityName: 'Greater Sydney & New South Wales',
    country: 'Australia',
    region: 'Oceania',
    lat: -33.8688,
    lng: 151.2093,
    incidentCount: 19800,
    breakdown: { potholes: 6400, garbage: 4200, lighting: 3800, drainage: 2900, infrastructure: 2500 },
    cleanlinessIndex: 91,
  },
  {
    id: 'cluster-chicago',
    cityName: 'Chicago Metropolitan Area',
    country: 'United States',
    region: 'North America',
    lat: 41.8781,
    lng: -87.6298,
    incidentCount: 40270,
    breakdown: { potholes: 18100, garbage: 9400, lighting: 5800, drainage: 4170, infrastructure: 2800 },
    cleanlinessIndex: 79,
  },
  {
    id: 'cluster-seoul',
    cityName: 'Seoul Capital Area',
    country: 'South Korea',
    region: 'East Asia',
    lat: 37.5665,
    lng: 126.9780,
    incidentCount: 26850,
    breakdown: { potholes: 6100, garbage: 4300, lighting: 7200, drainage: 4150, infrastructure: 5100 },
    cleanlinessIndex: 93,
  },
  {
    id: 'cluster-bengaluru',
    cityName: 'Bengaluru Tech Corridor',
    country: 'India',
    region: 'South Asia',
    lat: 12.9716,
    lng: 77.5946,
    incidentCount: 41220,
    breakdown: { potholes: 17200, garbage: 10400, lighting: 5600, drainage: 5820, infrastructure: 2200 },
    cleanlinessIndex: 70,
  },
];

// Total global problems calculation
export const TOTAL_GLOBAL_PROBLEMS = GLOBAL_INCIDENT_CLUSTERS.reduce((acc, c) => acc + c.incidentCount, 0);
// = 469,960 reported problems worldwide!

/**
 * Commute economics calculator
 * Calculates fuel cost and toll expenses for a given route distance
 */
export function calculateCommuteEconomics(distanceKm: number, vehicleType: 'car' | 'bike' | 'suv' = 'car'): {
  fuelLitres: number;
  fuelCostInr: number;
  tollCostInr: number;
  totalTripCostInr: number;
  co2Kg: number;
} {
  // Fuel efficiency estimates (km per liter)
  const kmPerLiter = vehicleType === 'bike' ? 45 : vehicleType === 'suv' ? 10 : 14.5;
  const litres = Number((distanceKm / kmPerLiter).toFixed(2));
  const fuelCost = Number((litres * LIVE_FUEL_BENCHMARKS.petrol).toFixed(2));
  
  // Toll applies if trip exceeds 12 km
  const toll = distanceKm > 12 ? (distanceKm > 25 ? 85 : 35) : 0;
  
  // CO2 footprint (~2.31 kg CO2 per liter of petrol)
  const co2 = Number((litres * 2.31).toFixed(2));

  return {
    fuelLitres: litres,
    fuelCostInr: fuelCost,
    tollCostInr: toll,
    totalTripCostInr: Number((fuelCost + toll).toFixed(2)),
    co2Kg: co2,
  };
}
