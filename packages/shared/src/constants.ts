import { CivicCategory, IssueSeverity, IssueStatus } from '@cityfix/types';

export const CIVIC_CATEGORIES: Record<
  CivicCategory,
  {
    id: CivicCategory;
    name: string;
    hindiName: string;
    description: string;
    slaHours: number;
    defaultDepartment: string;
    icon: string;
    color: string;
  }
> = {
  pothole: {
    id: 'pothole',
    name: 'Pothole & Road Surface',
    hindiName: 'सड़क का गड्ढा',
    description: 'Craters, road depressions, broken bitumen causing danger to commuters',
    slaHours: 48,
    defaultDepartment: 'Road Maintenance & Infrastructure',
    icon: 'construction',
    color: '#F59E0B',
  },
  garbage: {
    id: 'garbage',
    name: 'Garbage & Solid Waste',
    hindiName: 'कचरा जमाव',
    description: 'Overflowing dumpsters, illegal dumping, uncollected household refuse',
    slaHours: 24,
    defaultDepartment: 'Sanitation & Solid Waste Management',
    icon: 'trash',
    color: '#EF4444',
  },
  streetlight: {
    id: 'streetlight',
    name: 'Broken Streetlight',
    hindiName: 'खराब स्ट्रीट लाइट',
    description: 'Flickering, dark streets, damaged poles exposing live wires',
    slaHours: 36,
    defaultDepartment: 'Electrical & Street Lighting Department',
    icon: 'lightbulb',
    color: '#EAB308',
  },
  water_leakage: {
    id: 'water_leakage',
    name: 'Water Supply Leakage',
    hindiName: 'पानी का रिसाव',
    description: 'Burst pipeline, valve leaks wasting potable public water',
    slaHours: 12,
    defaultDepartment: 'Jal Board / Water Supply Division',
    icon: 'droplet',
    color: '#3B82F6',
  },
  drainage: {
    id: 'drainage',
    name: 'Drainage & Sewage Overflow',
    hindiName: 'नाली जाम व सीवर',
    description: 'Clogged storm drains, sewage backflow flooding roads',
    slaHours: 24,
    defaultDepartment: 'Drainage & Sewerage Board',
    icon: 'waves',
    color: '#8B5CF6',
  },
  traffic: {
    id: 'traffic',
    name: 'Traffic Congestion & Signals',
    hindiName: 'यातायात जाम व सिग्नल',
    description: 'Malfunctioning signals, bottleneck obstruction, illegal parking',
    slaHours: 12,
    defaultDepartment: 'Traffic Police & Urban Transit',
    icon: 'traffic-cone',
    color: '#EC4899',
  },
  damaged_road: {
    id: 'damaged_road',
    name: 'Damaged Roads & Pavement',
    hindiName: 'क्षतिग्रस्त सड़क व फुटपाथ',
    description: 'Crumbled sidewalks, unfinished construction, missing manholes',
    slaHours: 72,
    defaultDepartment: 'Public Works Department (PWD)',
    icon: 'alert-triangle',
    color: '#F97316',
  },
  accessibility: {
    id: 'accessibility',
    name: 'Accessibility Barrier',
    hindiName: 'दिव्यांग सुगमता बाधा',
    description: 'Blocked ramps, missing tactile paving, inaccessible public transit',
    slaHours: 48,
    defaultDepartment: 'Urban Accessibility & Welfare',
    icon: 'accessibility',
    color: '#06B6D4',
  },
  infrastructure: {
    id: 'infrastructure',
    name: 'Public Infrastructure Damage',
    hindiName: 'सार्वजनिक संपत्ति क्षति',
    description: 'Broken foot-over-bridge, bus shelter damage, park vandalism',
    slaHours: 96,
    defaultDepartment: 'Municipal Corporation Estate Cell',
    icon: 'building',
    color: '#10B981',
  },
  public_safety: {
    id: 'public_safety',
    name: 'Public Safety Hazard',
    hindiName: 'सार्वजनिक सुरक्षा खतरा',
    description: 'Hanging electric cables, hazardous trees, unprotected construction pits',
    slaHours: 6,
    defaultDepartment: 'Disaster Management & Civic Safety',
    icon: 'shield-alert',
    color: '#DC2626',
  },
  cctv: {
    id: 'cctv',
    name: 'CCTV Surveillance & Blindspots',
    hindiName: 'सीसीटीवी निगरानी व ब्लाइंडस्पॉट',
    description: 'Non-functional CCTV, blind spots requiring municipal camera coverage',
    slaHours: 24,
    defaultDepartment: 'Smart City Surveillance & Police Command',
    icon: 'camera',
    color: '#0284C7',
  },
  police: {
    id: 'police',
    name: 'Police Presence & Beat Patrol',
    hindiName: 'पुलिस गश्त व सुरक्षा चौकी',
    description: 'Police booth inactive, unpatrolled dark stretches, security deployment needed',
    slaHours: 12,
    defaultDepartment: 'City Police & Law Enforcement Command',
    icon: 'shield',
    color: '#4F46E5',
  },
  theft: {
    id: 'theft',
    name: 'Theft & Snatching Risk Zone',
    hindiName: 'चोरी व झपटमारी जोखिम क्षेत्र',
    description: 'Repeated chain snatching, vehicle theft, mugging danger hotspots',
    slaHours: 6,
    defaultDepartment: 'Crime Prevention & Quick Response Unit',
    icon: 'alert-octagon',
    color: '#B91C1C',
  },
};

export const SEVERITY_CONFIG: Record<
  IssueSeverity,
  {
    label: string;
    hindiLabel: string;
    badgeClass: string;
    slaMultiplier: number;
    priorityWeight: number;
  }
> = {
  low: {
    label: 'Low',
    hindiLabel: 'सामान्य',
    badgeClass: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
    slaMultiplier: 1.5,
    priorityWeight: 1,
  },
  medium: {
    label: 'Medium',
    hindiLabel: 'मध्यम',
    badgeClass: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
    slaMultiplier: 1.0,
    priorityWeight: 2,
  },
  high: {
    label: 'High',
    hindiLabel: 'गंभीर',
    badgeClass: 'bg-orange-500/10 text-orange-600 border-orange-500/20',
    slaMultiplier: 0.6,
    priorityWeight: 3,
  },
  critical: {
    label: 'Critical / Emergency',
    hindiLabel: 'अति-आपातकालीन',
    badgeClass: 'bg-red-500/10 text-red-600 border-red-500/20 animate-pulse',
    slaMultiplier: 0.25,
    priorityWeight: 5,
  },
};

export const STATUS_CONFIG: Record<
  IssueStatus,
  {
    label: string;
    hindiLabel: string;
    badgeClass: string;
    stepIndex: number;
    description: string;
  }
> = {
  submitted: {
    label: 'Submitted',
    hindiLabel: 'दर्ज किया गया',
    badgeClass: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
    stepIndex: 1,
    description: 'Issue reported and awaiting officer triage',
  },
  verified: {
    label: 'Verified',
    hindiLabel: 'सत्यापित',
    badgeClass: 'bg-purple-500/10 text-purple-600 border-purple-500/20',
    stepIndex: 2,
    description: 'Verified by municipal officer or AI validation',
  },
  in_progress: {
    label: 'In Progress',
    hindiLabel: 'प्रगति पर',
    badgeClass: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
    stepIndex: 3,
    description: 'Work crew dispatched and repair is underway',
  },
  resolved: {
    label: 'Resolved',
    hindiLabel: 'समाधान संपन्न',
    badgeClass: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
    stepIndex: 4,
    description: 'Fix completed, verified with photographic evidence',
  },
  rejected: {
    label: 'Rejected',
    hindiLabel: 'खारिज',
    badgeClass: 'bg-neutral-500/10 text-neutral-600 border-neutral-500/20',
    stepIndex: 0,
    description: 'Duplicate, out of municipal jurisdiction, or invalid',
  },
};

export const CITY_WARDS = [
  { ward: 'Ward 101', name: 'Civil Lines & Raj Bhavan', zone: 'North Zone', lat: 28.6812, lng: 77.2228 },
  { ward: 'Ward 102', name: 'Connaught Place & Barakhamba', zone: 'Central Zone', lat: 28.6304, lng: 77.2177 },
  { ward: 'Ward 103', name: 'Karol Bagh & Pusa Road', zone: 'West Zone', lat: 28.6517, lng: 77.1906 },
  { ward: 'Ward 104', name: 'Lajpat Nagar & Defence Colony', zone: 'South Zone', lat: 28.5677, lng: 77.2433 },
  { ward: 'Ward 105', name: 'Mayur Vihar & Akshardham', zone: 'East Zone', lat: 28.6083, lng: 77.2958 },
  { ward: 'Ward 106', name: 'Rohini Sector 9-15', zone: 'North-West Zone', lat: 28.7159, lng: 77.1158 },
  { ward: 'Ward 107', name: 'Hauz Khas & IIT Delhi', zone: 'South-West Zone', lat: 28.5494, lng: 77.2001 },
  { ward: 'Ward 108', name: 'Dwarka Sector 6-12', zone: 'South-West Zone', lat: 28.5921, lng: 77.0460 },
];

export const GAMIFICATION_POINTS = {
  SUBMIT_COMPLAINT: 50,
  VERIFIED_PHOTO_UPLOAD: 25,
  RESOLUTION_FEEDBACK: 15,
  UPVOTE_RELEVANT_ISSUE: 5,
  VOLUNTEER_CLEANUP_ATTEND: 150,
};

export const BADGE_TIERS = [
  { id: 'first_responder', name: 'First Responder', minPoints: 50, icon: '🌟' },
  { id: 'civic_guardian', name: 'Civic Guardian', minPoints: 200, icon: '🛡️' },
  { id: 'eagle_eye', name: 'Eagle Eye', minPoints: 500, icon: '🦅' },
  { id: 'clean_city_hero', name: 'Clean City Hero', minPoints: 1000, icon: '🏆' },
];
