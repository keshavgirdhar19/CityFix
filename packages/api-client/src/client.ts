import {
  AIAnalysisResult,
  AnalyticsData,
  AuditLog,
  CivicNotification,
  CommunityInitiative,
  Complaint,
  ComplaintUpdate,
  Department,
  FilterOptions,
  IssueStatus,
  SyncQueueItem,
  UserProfile,
  WardSummary,
} from '@cityfix/types';
import { runRuleBasedAIAnalysis } from '@cityfix/shared';

// Initial realistic civic seed data for out-of-the-box local testing & fallback
const SEED_COMPLAINTS: Complaint[] = [
  {
    id: 'cf-001',
    tracking_id: 'CFX-DEL-2024-0101',
    user_id: 'usr-1',
    user_name: 'Priya Sharma',
    user_avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
    title: 'Severe Craters on Ring Road near Moolchand Underpass',
    description: 'Multiple deep potholes spanning 3 lanes right after the underpass curve. Vehicles swerving sharply causing near-accidents during rush hours.',
    category: 'pothole',
    severity: 'critical',
    status: 'in_progress',
    location: {
      lat: 28.5677,
      lng: 77.2433,
      address: 'Ring Road, Moolchand Underpass Exit, South Delhi',
      ward: 'Ward 104',
      landmark: 'Near Moolchand Metro Station Gate 2',
    },
    image_urls: [
      'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=800',
    ],
    department_name: 'Road Maintenance & Infrastructure',
    department_id: 'dept-1',
    assigned_to: 'off-1',
    assigned_officer_name: 'Er. Rajesh Sharma',
    upvotes: 48,
    upvoted_by: ['usr-1', 'usr-2'],
    created_at: new Date(Date.now() - 36 * 3600 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
  },
  {
    id: 'cf-002',
    tracking_id: 'CFX-DEL-2024-0102',
    user_id: 'usr-2',
    user_name: 'Vikram Joshi',
    title: 'Illegal Commercial Waste Dump behind Community Market',
    description: 'Massive accumulation of plastic packaging, rotting organic waste overflowing into main pedestrian sidewalk. Strong foul odor.',
    category: 'garbage',
    severity: 'high',
    status: 'verified',
    location: {
      lat: 28.6517,
      lng: 77.1906,
      address: 'Block C Market, Karol Bagh',
      ward: 'Ward 103',
      landmark: 'Behind Bank of Baroda',
    },
    image_urls: [
      'https://images.unsplash.com/photo-1605600659873-d808a13e4d2a?w=800',
    ],
    department_name: 'Sanitation & Solid Waste Management',
    department_id: 'dept-2',
    upvotes: 29,
    created_at: new Date(Date.now() - 18 * 3600 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
  },
  {
    id: 'cf-003',
    tracking_id: 'CFX-DEL-2024-0103',
    user_id: 'usr-3',
    user_name: 'Ananya Verma',
    title: 'Cluster of 4 Broken LED Streetlights on Main Residential Boulevard',
    description: 'Total blackout stretching over 200 meters. Major safety hazard for female commuters returning late from the metro.',
    category: 'streetlight',
    severity: 'high',
    status: 'submitted',
    location: {
      lat: 28.6812,
      lng: 77.2228,
      address: 'Mall Road, Civil Lines',
      ward: 'Ward 101',
      landmark: 'Opposite Police Post 4',
    },
    image_urls: [
      'https://images.unsplash.com/photo-1517420879524-86d64ac2f339?w=800',
    ],
    department_name: 'Electrical & Street Lighting Department',
    department_id: 'dept-3',
    upvotes: 19,
    created_at: new Date(Date.now() - 8 * 3600 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 8 * 3600 * 1000).toISOString(),
  },
  {
    id: 'cf-004',
    tracking_id: 'CFX-DEL-2024-0104',
    user_id: 'usr-4',
    user_name: 'Rahul Sen',
    title: 'Major Water Pipeline Burst Submerging Inner Circle Service Lane',
    description: 'High-pressure clean water gushing out for 6 hours. Significant road erosion and thousands of liters wasted.',
    category: 'water_leakage',
    severity: 'critical',
    status: 'resolved',
    location: {
      lat: 28.6304,
      lng: 77.2177,
      address: 'Inner Circle Block B, Connaught Place',
      ward: 'Ward 101',
      landmark: 'Near Radial Road 3',
    },
    image_urls: [
      'https://images.unsplash.com/photo-1541888946425-d0fbb18f156b?w=800',
    ],
    department_name: 'Jal Board / Water Supply Division',
    department_id: 'dept-4',
    assigned_to: 'off-2',
    assigned_officer_name: 'Er. Neha Kapoor',
    upvotes: 62,
    resolution_notes: 'Jal Board Emergency Rapid Response team replaced 8-meter sheared ductile iron segment and restored road sub-base.',
    resolution_images: [
      'https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=800',
    ],
    citizen_feedback_rating: 5,
    citizen_feedback_comment: 'Incredible speed! The leak was fixed in 4 hours after dispatch.',
    created_at: new Date(Date.now() - 72 * 3600 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 20 * 3600 * 1000).toISOString(),
    resolved_at: new Date(Date.now() - 20 * 3600 * 1000).toISOString(),
  },
  {
    id: 'cf-005',
    tracking_id: 'CFX-DEL-2024-0105',
    user_id: 'usr-5',
    user_name: 'Gurpreet Singh',
    title: 'Severe Monsoon Drainage Clog with Foul Backflow',
    description: 'Stormwater drain blocked by construction debris. Stagnant knee-deep water obstructing primary school entrance.',
    category: 'drainage',
    severity: 'high',
    status: 'in_progress',
    location: {
      lat: 28.6083,
      lng: 77.2958,
      address: 'Pocket 1 Main Gate, Mayur Vihar Phase 1',
      ward: 'Ward 105',
      landmark: 'Beside DDA Community Park',
    },
    image_urls: [
      'https://images.unsplash.com/photo-1547683905-f686c993aae5?w=800',
    ],
    department_name: 'Drainage & Sewerage Board',
    department_id: 'dept-5',
    assigned_to: 'off-3',
    assigned_officer_name: 'Er. Vikram Malhotra',
    upvotes: 35,
    created_at: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
  },
  {
    id: 'cf-006',
    tracking_id: 'CFX-DEL-2024-0106',
    user_id: 'usr-6',
    user_name: 'Kavita Nair',
    title: 'Missing Manhole Cover near Primary School Crossing',
    description: 'Completely exposed 8-foot deep sewer shaft right beside pedestrian crossing. Severe fall hazard especially at night.',
    category: 'public_safety',
    severity: 'critical',
    status: 'submitted',
    location: {
      lat: 28.6435,
      lng: 77.1850,
      address: 'Pusa Road, Opp Metro Pillar 114, Karol Bagh',
      ward: 'Ward 103',
      landmark: 'Beside Sarvodaya School',
    },
    image_urls: [
      'https://images.unsplash.com/photo-1584467735871-8e85353a8413?w=800',
    ],
    department_name: 'Public Safety & Emergency Cell',
    department_id: 'dept-6',
    upvotes: 54,
    created_at: new Date(Date.now() - 5 * 3600 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 1 * 3600 * 1000).toISOString(),
  },
  {
    id: 'cf-007',
    tracking_id: 'CFX-DEL-2024-0107',
    user_id: 'usr-7',
    user_name: 'Amitabh Roy',
    title: 'Deep Asphalt Crater on Outer Ring Road Flyover Descent',
    description: 'Expanding fissure across right lane causing two-wheelers to skid during evening transit.',
    category: 'pothole',
    severity: 'high',
    status: 'in_progress',
    location: {
      lat: 28.6980,
      lng: 77.1420,
      address: 'Outer Ring Road Flyover, Pitampura North',
      ward: 'Ward 102',
      landmark: 'Near Madhuban Chowk',
    },
    image_urls: [
      'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=800',
    ],
    department_name: 'Road Maintenance & Infrastructure',
    department_id: 'dept-1',
    upvotes: 41,
    created_at: new Date(Date.now() - 16 * 3600 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 6 * 3600 * 1000).toISOString(),
  },
  {
    id: 'cf-008',
    tracking_id: 'CFX-DEL-2024-0108',
    user_id: 'usr-8',
    user_name: 'Mohd. Zeeshan',
    title: 'Hanging High-Tension Electric Wire over Pedestrian Market Lane',
    description: 'Post-storm electrical cable snapped and dangling at 5 feet height sparking against wet awning.',
    category: 'public_safety',
    severity: 'critical',
    status: 'in_progress',
    location: {
      lat: 28.6540,
      lng: 77.2350,
      address: 'Chandni Chowk Market, Nai Sarak Entrance',
      ward: 'Ward 107',
      landmark: 'Opposite Town Hall',
    },
    image_urls: [
      'https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?w=800',
    ],
    department_name: 'Electrical & Street Lighting Department',
    department_id: 'dept-3',
    upvotes: 76,
    created_at: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
  },
  {
    id: 'cf-009',
    tracking_id: 'CFX-DEL-2024-0109',
    user_id: 'usr-9',
    user_name: 'Sunita Mehra',
    title: 'Broken Wheelchair Ramp & Missing Tactile Tiles at Rajiv Chowk Metro Gate 4',
    description: 'Ramp slope cracked and tactile guiding pavers sheared off, blocking wheelchair and visually impaired commuters.',
    category: 'accessibility',
    severity: 'medium',
    status: 'in_progress',
    location: {
      lat: 28.6335,
      lng: 77.2185,
      address: 'Rajiv Chowk Metro Station Gate 4, Connaught Place',
      ward: 'Ward 101',
      landmark: 'Beside Palika Bazaar',
    },
    image_urls: [
      'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=800',
    ],
    department_name: 'Public Infrastructure & Works',
    department_id: 'dept-7',
    upvotes: 33,
    created_at: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 14 * 3600 * 1000).toISOString(),
  },
  {
    id: 'cf-010',
    tracking_id: 'CFX-DEL-2024-0110',
    user_id: 'usr-10',
    user_name: 'Rajinder Chawla',
    title: 'Commercial Construction Debris Blocking Rohini Sector 7 Bicycle Track',
    description: 'Over 4 metric tons of unbagged concrete rubble dumped directly across designated cycling path.',
    category: 'garbage',
    severity: 'medium',
    status: 'submitted',
    location: {
      lat: 28.7070,
      lng: 77.1130,
      address: 'Sector 7 Arterial Road, Rohini North',
      ward: 'Ward 102',
      landmark: 'Near Naharpur DDA Flats',
    },
    image_urls: [
      'https://images.unsplash.com/photo-1530587191325-3db32d826c18?w=800',
    ],
    department_name: 'Sanitation & Solid Waste Management',
    department_id: 'dept-2',
    upvotes: 18,
    created_at: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
  },
  {
    id: 'cf-011',
    tracking_id: 'CFX-DEL-2024-0111',
    user_id: 'usr-11',
    user_name: 'Deepak Saxena',
    title: 'Non-functional Traffic Signals at Major ITO Junction Gridlock',
    description: 'Four-way traffic lights completely unpowered causing 45-minute bottlenecks across Vikas Marg approach.',
    category: 'traffic',
    severity: 'critical',
    status: 'submitted',
    location: {
      lat: 28.6285,
      lng: 77.2415,
      address: 'ITO Intersection, Bahadur Shah Zafar Marg',
      ward: 'Ward 106',
      landmark: 'Near Delhi Police HQ',
    },
    image_urls: [
      'https://images.unsplash.com/photo-1506521781263-d8422e82f27a?w=800',
    ],
    department_name: 'Traffic Management & Signals',
    department_id: 'dept-8',
    upvotes: 89,
    created_at: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
  },
  {
    id: 'cf-012',
    tracking_id: 'CFX-DEL-2024-0112',
    user_id: 'usr-12',
    user_name: 'Tara Aluwalia',
    title: 'Pitch-Black Dark Stretch on Hauz Khas Village Perimeter Road',
    description: 'Seven sequential sodium-vapor lamps failed. Road enveloped in total darkness near wooded park perimeter.',
    category: 'streetlight',
    severity: 'high',
    status: 'submitted',
    location: {
      lat: 28.5480,
      lng: 77.1970,
      address: 'Deer Park Perimeter Road, Hauz Khas Village',
      ward: 'Ward 104',
      landmark: 'Behind Hauz Khas Enclave Gate 1',
    },
    image_urls: [
      'https://images.unsplash.com/photo-1509114397022-ed747cca3f65?w=800',
    ],
    department_name: 'Electrical & Street Lighting Department',
    department_id: 'dept-3',
    upvotes: 37,
    created_at: new Date(Date.now() - 9 * 3600 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 9 * 3600 * 1000).toISOString(),
  },
  {
    id: 'cf-013',
    tracking_id: 'CFX-DEL-2024-0113',
    user_id: 'usr-13',
    user_name: 'Suresh Raina',
    title: 'Severe Sewage Leak Submerging Lajpat Nagar Central Market Lane 3',
    description: 'Manhole overflow discharging untreated blackwater across clothing market storefronts with severe contamination hazard.',
    category: 'drainage',
    severity: 'critical',
    status: 'in_progress',
    location: {
      lat: 28.5695,
      lng: 77.2410,
      address: 'Central Market Lane 3, Lajpat Nagar II',
      ward: 'Ward 104',
      landmark: 'Near 3Cs Cinema Complex',
    },
    image_urls: [
      'https://images.unsplash.com/photo-1547683905-f686c993aae5?w=800',
    ],
    department_name: 'Drainage & Sewerage Board',
    department_id: 'dept-5',
    upvotes: 68,
    created_at: new Date(Date.now() - 14 * 3600 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
  },
  {
    id: 'cf-014',
    tracking_id: 'CFX-DEL-2024-0114',
    user_id: 'usr-14',
    user_name: 'Harish Bansal',
    title: 'Road Surface Cave-in on Mehrauli-Badarpur Road near Saket Metro',
    description: 'Sudden sub-surface cavity opening a 2-meter sinkhole in left lane. Traffic diverted manually by auto drivers.',
    category: 'damaged_road',
    severity: 'critical',
    status: 'in_progress',
    location: {
      lat: 28.5210,
      lng: 77.2025,
      address: 'MB Road, Saket Metro Station East Pillar',
      ward: 'Ward 108',
      landmark: 'Opposite Garden of Five Senses Entrance',
    },
    image_urls: [
      'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=800',
    ],
    department_name: 'Road Maintenance & Infrastructure',
    department_id: 'dept-1',
    upvotes: 95,
    created_at: new Date(Date.now() - 11 * 3600 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 1 * 3600 * 1000).toISOString(),
  },
  {
    id: 'cf-015',
    tracking_id: 'CFX-DEL-2024-0115',
    user_id: 'usr-15',
    user_name: 'Pooja Kashyap',
    title: 'Cluster of 5 Potholes on Dwarka Sector 14 Metro Approach Road',
    description: 'High-speed corridor approaching metro parking severely damaged by recent monsoon cloudburst.',
    category: 'pothole',
    severity: 'critical',
    status: 'submitted',
    location: {
      lat: 28.5995,
      lng: 77.0275,
      address: 'Sector 14 Main Road, Dwarka Sub-city',
      ward: 'Ward 105',
      landmark: 'Outside National Law University Gate',
    },
    image_urls: [
      'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=800',
    ],
    department_name: 'Road Maintenance & Infrastructure',
    department_id: 'dept-1',
    upvotes: 42,
    created_at: new Date(Date.now() - 7 * 3600 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 7 * 3600 * 1000).toISOString(),
  },
  {
    id: 'cf-016',
    tracking_id: 'CFX-DEL-2024-0116',
    user_id: 'usr-16',
    user_name: 'Manoj Tiwari',
    title: 'Submerged Water Main Valve gushing clean water at Shahdara GT Road',
    description: 'Heavy municipal water pipeline rupture discharging high pressure spray onto GT Road carriageway.',
    category: 'water_leakage',
    severity: 'high',
    status: 'submitted',
    location: {
      lat: 28.6720,
      lng: 77.2890,
      address: 'Grand Trunk Road, Shahdara Railway Station Crossing',
      ward: 'Ward 106',
      landmark: 'Near Shyam Lal College',
    },
    image_urls: [
      'https://images.unsplash.com/photo-1541888946425-d0fbb18f156b?w=800',
    ],
    department_name: 'Jal Board / Water Supply Division',
    department_id: 'dept-4',
    upvotes: 27,
    created_at: new Date(Date.now() - 10 * 3600 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 10 * 3600 * 1000).toISOString(),
  },
  {
    id: 'cf-017',
    tracking_id: 'CFX-DEL-2024-0117',
    user_id: 'usr-17',
    user_name: 'Divya Nambiar',
    title: 'Shattered Glass Canopy & Collapsed Bench at Nehru Place Bus Shelter',
    description: 'Tempered glass roof panel fractured from fallen branch, leaving shards exposed across passenger seating area.',
    category: 'infrastructure',
    severity: 'high',
    status: 'in_progress',
    location: {
      lat: 28.5490,
      lng: 77.2515,
      address: 'Outer Ring Road Bus Stop, Nehru Place Terminal',
      ward: 'Ward 104',
      landmark: 'Opposite Paras Cinema Complex',
    },
    image_urls: [
      'https://images.unsplash.com/photo-1517649763962-0c623266ddc0?w=800',
    ],
    department_name: 'Public Infrastructure & Works',
    department_id: 'dept-7',
    upvotes: 38,
    created_at: new Date(Date.now() - 22 * 3600 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 5 * 3600 * 1000).toISOString(),
  },
  {
    id: 'cf-018',
    tracking_id: 'CFX-DEL-2024-0118',
    user_id: 'usr-18',
    user_name: 'Abhishek Roy',
    title: 'Resurfacing & Pothole Patching Completed on Munirka Flyover',
    description: 'Full bitumen mastic asphalt overlay completed across 400 meters of flyover road deck with thermal lane markings.',
    category: 'pothole',
    severity: 'low',
    status: 'resolved',
    location: {
      lat: 28.5580,
      lng: 77.1720,
      address: 'Outer Ring Road, Munirka Flyover Deck, South West Delhi',
      ward: 'Ward 104',
      landmark: 'Near Munirka Metro Gate 3',
    },
    image_urls: [
      'https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=800',
    ],
    department_name: 'Road Maintenance & Infrastructure',
    department_id: 'dept-1',
    upvotes: 82,
    resolution_notes: 'PWD Rapid Pavement Unit applied 50mm hot-mix asphalt with zero expansion joint ridges. Road certified 100% smooth.',
    citizen_feedback_rating: 5,
    citizen_feedback_comment: 'Completely smooth flyover now! Night and day difference.',
    created_at: new Date(Date.now() - 96 * 3600 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 15 * 3600 * 1000).toISOString(),
    resolved_at: new Date(Date.now() - 15 * 3600 * 1000).toISOString(),
  },
  {
    id: 'cf-019',
    tracking_id: 'CFX-DEL-2024-0119',
    user_id: 'usr-19',
    user_name: 'Simran Chadha',
    title: 'LED Streetlight Grid Modernization Complete at Connaught Circus',
    description: 'Replaced 24 malfunctioning legacy sodium lights with energy-efficient 120W smart LED luminaires with remote diagnostics.',
    category: 'streetlight',
    severity: 'low',
    status: 'resolved',
    location: {
      lat: 28.6320,
      lng: 77.2140,
      address: 'Connaught Circus, Radial Road 1, Central Delhi',
      ward: 'Ward 101',
      landmark: 'Near Statesman House',
    },
    image_urls: [
      'https://images.unsplash.com/photo-1517420879524-86d64ac2f339?w=800',
    ],
    department_name: 'Electrical & Street Lighting Department',
    department_id: 'dept-3',
    upvotes: 64,
    resolution_notes: 'NDMC Electrical Team finished circuit replacement and automated light sensors.',
    citizen_feedback_rating: 5,
    citizen_feedback_comment: 'Circus is brightly lit and feels very safe now.',
    created_at: new Date(Date.now() - 120 * 3600 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
    resolved_at: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
  },
  {
    id: 'cf-020',
    tracking_id: 'CFX-DEL-2024-0120',
    user_id: 'usr-20',
    user_name: 'Aakash Verma',
    title: 'Illegal Plastic Dumping in Najafgarh Open Drain Canal',
    description: 'Commercial packaging and foam waste accumulating at culvert entrance, causing stormwater backflow during rains.',
    category: 'garbage',
    severity: 'high',
    status: 'submitted',
    location: {
      lat: 28.6180,
      lng: 77.0750,
      address: 'Najafgarh Drain Culvert 4, Janakpuri West',
      ward: 'Ward 105',
      landmark: 'Near District Centre Flyover',
    },
    image_urls: [
      'https://images.unsplash.com/photo-1605600659873-d808a13e4d2a?w=800',
    ],
    department_name: 'Sanitation & Solid Waste Management',
    department_id: 'dept-2',
    upvotes: 43,
    created_at: new Date(Date.now() - 15 * 3600 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 15 * 3600 * 1000).toISOString(),
  },
];

const SEED_INITIATIVES: CommunityInitiative[] = [
  {
    id: 'init-1',
    title: 'Yamuna Riverbank Cleanliness & Plastic-Free Drive',
    description: 'Join civic volunteers, environmentalists, and municipal teams to clean the Yamuna floodplain and plant native riverbank reeds.',
    category: 'Cleanliness Drive',
    ward: 'Ward 105',
    location_name: 'Mayur Vihar Yamuna Ghat 3',
    event_date: new Date(Date.now() + 3 * 86400 * 1000).toISOString(),
    target_volunteers: 50,
    registered_volunteers: 38,
    status: 'upcoming',
    organizer_id: 'usr-1',
    organizer_name: 'Delhi Green Youth Coalition',
    points_reward: 150,
    image_url: 'https://images.unsplash.com/photo-1618477461853-cf6ed80faba5?w=800',
    created_at: new Date(Date.now() - 5 * 86400 * 1000).toISOString(),
  },
  {
    id: 'init-2',
    title: 'Pedestrian Ramp & Tactile Paving Audit',
    description: 'Volunteer mapping drive to document inaccessible footpaths and broken tactile paving across Central Delhi commercial hubs.',
    category: 'Accessibility Audit',
    ward: 'Ward 102',
    location_name: 'Connaught Place Radial Corridors',
    event_date: new Date(Date.now() + 6 * 86400 * 1000).toISOString(),
    target_volunteers: 30,
    registered_volunteers: 24,
    status: 'upcoming',
    organizer_id: 'usr-admin',
    organizer_name: 'CityFix Civic Action Cell',
    points_reward: 120,
    image_url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=800',
    created_at: new Date(Date.now() - 3 * 86400 * 1000).toISOString(),
  },
];

export class CityFixApiClient {
  private baseUrl: string;
  private authToken: string | null = null;
  private localComplaints: Complaint[] = [];
  private localInitiatives: CommunityInitiative[] = [...SEED_INITIATIVES];
  private currentUser: UserProfile = {
    id: 'usr-citizen-demo',
    email: 'citizen@cityfix.org',
    full_name: 'Arjun Mehra',
    role: 'citizen',
    phone: '+91 98765 43210',
    avatar_url: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
    ward: 'Ward 104',
    points: 340,
    badges: ['first_responder', 'civic_guardian'],
    created_at: new Date(Date.now() - 90 * 86400 * 1000).toISOString(),
  };

  constructor(baseUrl?: string) {
    // If running in production or explicitly asked for clean deployment, start empty
    const isCleanProduction = typeof process !== 'undefined' && (
      process.env?.CITYFIX_CLEAN_PRODUCTION === 'true' ||
      process.env?.NEXT_PUBLIC_DEMO_MODE === 'false'
    );

    if (!isCleanProduction) {
      this.localComplaints = [...SEED_COMPLAINTS];
    }

    if (baseUrl) {
      this.baseUrl = baseUrl;
    } else if (typeof window !== 'undefined' && window.location?.origin && !window.location.origin.startsWith('file://')) {
      this.baseUrl = `${window.location.origin}/api`;
    } else {
      // Worldwide accessible Cloudflare Tunnel production endpoint
      this.baseUrl = 'https://clear-store-pac-arms.trycloudflare.com/api';
    }
  }

  async deleteComplaint(id: string): Promise<boolean> {
    const prevCount = this.localComplaints.length;
    this.localComplaints = this.localComplaints.filter(c => c.id !== id && c.tracking_id !== id);

    if (typeof window !== 'undefined') {
      try {
        const res = await fetch(`${this.baseUrl}/complaints/${id}`, {
          method: 'DELETE',
          headers: this.getHeaders(),
        });
        if (res.ok) return true;
      } catch (err) {
        console.warn('Network delete failed, applied locally:', err);
      }
    }
    return this.localComplaints.length < prevCount;
  }

  clearAllComplaints() {
    this.localComplaints = [];
  }

  setDemoComplaints() {
    this.localComplaints = [...SEED_COMPLAINTS];
  }

  setToken(token: string | null) {
    this.authToken = token;
  }

  getCurrentUser(): UserProfile {
    return this.currentUser;
  }

  setCurrentUserRole(role: 'citizen' | 'admin' | 'officer') {
    this.currentUser = {
      ...this.currentUser,
      role,
      full_name: role === 'admin' ? 'Chief Commissioner Verma' : 'Arjun Mehra',
      email: role === 'admin' ? 'admin@cityfix.gov.in' : 'citizen@cityfix.org',
    };
  }

  // --- COMPLAINTS ---
  getDirectComplaints(filter?: FilterOptions): Complaint[] {
    return this.filterComplaints(this.localComplaints, filter);
  }

  async getComplaints(filter?: FilterOptions): Promise<Complaint[]> {
    if (typeof window === 'undefined') {
      // In server context (API routes / SSR), return local data directly to avoid circular fetch
      return this.filterComplaints(this.localComplaints, filter);
    }

    try {
      const res = await fetch(`${this.baseUrl}/complaints`, {
        headers: this.getHeaders(),
      });
      if (res.ok) {
        const json = await res.json();
        return this.filterComplaints(json.data || json, filter);
      }
    } catch {
      // Offline fallback
    }
    return this.filterComplaints(this.localComplaints, filter);
  }

  async getComplaintById(id: string): Promise<Complaint | null> {
    try {
      const res = await fetch(`${this.baseUrl}/complaints/${id}`, {
        headers: this.getHeaders(),
      });
      if (res.ok) {
        const json = await res.json();
        return json.data || json;
      }
    } catch {
      // Offline fallback
    }
    return (
      this.localComplaints.find(c => c.id === id || c.tracking_id === id) || null
    );
  }

  async createComplaint(data: Partial<Complaint>): Promise<Complaint> {
    const newComplaint: Complaint = {
      id: `cf-${Date.now()}`,
      tracking_id: `CFX-${Date.now().toString(36).toUpperCase()}`,
      user_id: this.currentUser.id,
      user_name: this.currentUser.full_name,
      user_avatar: this.currentUser.avatar_url,
      title: data.title || 'Untitled Civic Issue',
      description: data.description || '',
      category: data.category || 'pothole',
      severity: data.severity || 'medium',
      importance: data.importance || (data.severity === 'critical' ? 'critical' : data.severity === 'high' ? 'high' : 'medium'),
      importanceScore: data.importanceScore || (data.severity === 'critical' ? 95 : data.severity === 'high' ? 75 : data.severity === 'medium' ? 50 : 25),
      securityCriteria: data.securityCriteria || {
        cctvCoverage: data.category === 'cctv' ? 'cctv_requested' : 'none',
        policePresence: data.category === 'police' ? 'patrol_requested' : 'regular_patrol',
        theftRisk: data.category === 'theft' ? 'high_theft_hotspot' : 'safe_zone',
      },
      status: 'submitted',
      location: data.location || {
        lat: 28.6139,
        lng: 77.2090,
        address: 'New Delhi Municipal Area',
        ward: 'Ward 101',
      },
      image_urls: data.image_urls || [],
      ai_analysis: data.ai_analysis,
      upvotes: 1,
      upvoted_by: [this.currentUser.id],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      ...data,
    };

    if (typeof window === 'undefined') {
      this.localComplaints.unshift(newComplaint);
      this.currentUser.points += 50;
      return newComplaint;
    }

    try {
      const res = await fetch(`${this.baseUrl}/complaints`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(newComplaint),
      });
      if (res.ok) {
        const json = await res.json();
        const saved = json.data || json;
        this.localComplaints.unshift(saved);
        return saved;
      }
    } catch {
      // Handled via local storage
    }

    this.localComplaints.unshift(newComplaint);
    this.currentUser.points += 50;
    return newComplaint;
  }

  async updateComplaintStatus(
    id: string,
    status: IssueStatus,
    resolutionNotes?: string,
    resolutionImages?: string[]
  ): Promise<Complaint> {
    const complaint = this.localComplaints.find(c => c.id === id);
    if (!complaint) throw new Error('Complaint not found');

    complaint.status = status;
    complaint.updated_at = new Date().toISOString();
    if (status === 'resolved') {
      complaint.resolved_at = new Date().toISOString();
      if (resolutionNotes) complaint.resolution_notes = resolutionNotes;
      if (resolutionImages) complaint.resolution_images = resolutionImages;
    }

    if (typeof window !== 'undefined') {
      try {
        await fetch(`${this.baseUrl}/complaints/${id}/status`, {
          method: 'PATCH',
          headers: this.getHeaders(),
          body: JSON.stringify({ status, resolutionNotes, resolutionImages }),
        });
      } catch {}
    }

    return complaint;
  }

  async upvoteComplaint(id: string): Promise<Complaint> {
    const complaint = this.localComplaints.find(c => c.id === id);
    if (!complaint) throw new Error('Complaint not found');

    complaint.upvotes = (complaint.upvotes || 0) + 1;
    if (!complaint.upvoted_by) complaint.upvoted_by = [];
    complaint.upvoted_by.push(this.currentUser.id);

    if (typeof window !== 'undefined') {
      try {
        await fetch(`${this.baseUrl}/complaints/${id}/upvote`, {
          method: 'POST',
          headers: this.getHeaders(),
        });
      } catch {}
    }

    return complaint;
  }

  // --- AI MULTIMODAL SERVICE ---
  async analyzeImageWithAI(
    imagePayload: { base64?: string; textHint?: string; fileName?: string }
  ): Promise<AIAnalysisResult> {
    try {
      const res = await fetch(`${this.baseUrl}/ai/analyze`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(imagePayload),
      });
      if (res.ok) {
        const json = await res.json();
        return json.result;
      }
    } catch {}

    // Fallback to rule-based engine
    return runRuleBasedAIAnalysis(imagePayload.textHint || 'pothole road crack', {
      name: imagePayload.fileName,
    });
  }

  // --- INITIATIVES ---
  async getInitiatives(): Promise<CommunityInitiative[]> {
    return this.localInitiatives;
  }

  async registerForInitiative(initiativeId: string): Promise<boolean> {
    const init = this.localInitiatives.find(i => i.id === initiativeId);
    if (init) {
      init.registered_volunteers += 1;
      this.currentUser.points += init.points_reward || 150;
      return true;
    }
    return false;
  }

  // --- ANALYTICS ---
  async getAnalytics(): Promise<AnalyticsData> {
    const total = this.localComplaints.length;
    const pending = this.localComplaints.filter(c => c.status === 'submitted').length;
    const in_progress = this.localComplaints.filter(
      c => c.status === 'in_progress' || c.status === 'verified'
    ).length;
    const resolved = this.localComplaints.filter(c => c.status === 'resolved').length;

    const catBreakdown: any = {};
    const sevBreakdown: any = { low: 0, medium: 0, high: 0, critical: 0 };

    this.localComplaints.forEach(c => {
      catBreakdown[c.category] = (catBreakdown[c.category] || 0) + 1;
      sevBreakdown[c.severity] = (sevBreakdown[c.severity] || 0) + 1;
    });

    const wardHealth: WardSummary[] = [
      {
        ward: 'Ward 101',
        name: 'Civil Lines & Raj Bhavan',
        zone: 'North Zone',
        total_issues: 14,
        resolved_issues: 11,
        pending_issues: 3,
        health_score: 86,
        active_citizens: 120,
      },
      {
        ward: 'Ward 102',
        name: 'Connaught Place & Barakhamba',
        zone: 'Central Zone',
        total_issues: 22,
        resolved_issues: 18,
        pending_issues: 4,
        health_score: 91,
        active_citizens: 310,
      },
      {
        ward: 'Ward 103',
        name: 'Karol Bagh & Pusa Road',
        zone: 'West Zone',
        total_issues: 29,
        resolved_issues: 19,
        pending_issues: 10,
        health_score: 72,
        active_citizens: 245,
      },
      {
        ward: 'Ward 104',
        name: 'Lajpat Nagar & Defence Colony',
        zone: 'South Zone',
        total_issues: 38,
        resolved_issues: 28,
        pending_issues: 10,
        health_score: 79,
        active_citizens: 412,
      },
      {
        ward: 'Ward 105',
        name: 'Mayur Vihar & Akshardham',
        zone: 'East Zone',
        total_issues: 25,
        resolved_issues: 16,
        pending_issues: 9,
        health_score: 74,
        active_citizens: 195,
      },
    ];

    return {
      total_complaints: total,
      pending_complaints: pending,
      in_progress_complaints: in_progress,
      resolved_complaints: resolved,
      avg_resolution_days: 1.8,
      category_breakdown: catBreakdown,
      severity_breakdown: sevBreakdown,
      ward_health: wardHealth,
      monthly_trends: [
        { month: 'Jun', reported: 120, resolved: 108 },
        { month: 'Jul', reported: 165, resolved: 140 },
        { month: 'Aug', reported: 210, resolved: 185 },
        { month: 'Sep', reported: 190, resolved: 175 },
        { month: 'Oct', reported: 240, resolved: 220 },
        { month: 'Nov', reported: 180, resolved: 162 },
      ],
      hourly_activity: [
        { hour: '06:00', count: 12 },
        { hour: '09:00', count: 48 },
        { hour: '12:00', count: 35 },
        { hour: '15:00', count: 42 },
        { hour: '18:00', count: 65 },
        { hour: '21:00', count: 28 },
      ],
    };
  }

  // --- SYNC ENGINE ---
  async syncPendingQueue(items: SyncQueueItem[]): Promise<{ synced: number; failed: number }> {
    let synced = 0;
    let failed = 0;

    for (const item of items) {
      try {
        if (item.action === 'create') {
          await this.createComplaint(item.payload);
        } else if (item.action === 'update_status') {
          await this.updateComplaintStatus(
            item.payload.id,
            item.payload.status,
            item.payload.resolutionNotes,
            item.payload.resolutionImages
          );
        } else if (item.action === 'upvote') {
          await this.upvoteComplaint(item.payload.id);
        }
        item.status = 'synced';
        synced++;
      } catch {
        item.retry_count++;
        item.status = 'failed';
        failed++;
      }
    }

    return { synced, failed };
  }

  private filterComplaints(list: Complaint[], filter?: FilterOptions): Complaint[] {
    if (!filter) return list;
    return list.filter(item => {
      if (filter.category && filter.category !== 'all' && item.category !== filter.category)
        return false;
      if (filter.severity && filter.severity !== 'all' && item.severity !== filter.severity)
        return false;
      if (filter.status && filter.status !== 'all' && item.status !== filter.status)
        return false;
      if (filter.ward && filter.ward !== 'all' && item.location.ward !== filter.ward)
        return false;
      if (filter.searchQuery) {
        const q = filter.searchQuery.toLowerCase();
        const matches =
          item.title.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.tracking_id.toLowerCase().includes(q) ||
          item.location.address.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }

  private getHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (this.authToken) {
      headers['Authorization'] = `Bearer ${this.authToken}`;
    }
    return headers;
  }
}

// Export singleton instance
export const apiClient = new CityFixApiClient();
