/**
 * @file osint_movement_service.ts
 * @description Real-time simulation and tracker for ADS-B Flight tracking,
 * AIS Maritime Vessel movements, and Bangalore Public Traffic/Surveillance Cameras.
 */

export interface OsintFlight {
  id: string;
  callsign: string;
  airline: string;
  aircraftType: string;
  originIata: string;
  originCity: string;
  destIata: string;
  destCity: string;
  originLat: number;
  originLng: number;
  destLat: number;
  destLng: number;
  altitudeFt: number;
  speedKts: number;
  headingDeg: number;
  squawk: string;
  progress: number; // 0 to 1
  speedProgressFactor: number;
  category: 'COMMERCIAL' | 'CARGO' | 'RECON_DRONE' | 'MILITARY_PATROL';
  currentLat: number;
  currentLng: number;
}

export interface OsintShip {
  id: string;
  name: string;
  mmsi: string;
  imo: string;
  type: 'CONTAINER' | 'OIL_TANKER' | 'BULK_CARRIER' | 'NAVAL_DEFENSE' | 'RESEARCH';
  flag: string;
  originPort: string;
  destPort: string;
  speedKnots: number;
  draughtM: number;
  headingDeg: number;
  status: 'UNDERWAY' | 'MOORED' | 'CONGESTED_CHOKEPOINT' | 'PATROL';
  waypoints: [number, number][];
  currentWaypointIndex: number;
  progress: number;
  currentLat: number;
  currentLng: number;
}

export interface BmtcBusFeed {
  id: string;
  vehicleNo: string; // e.g. 'KA-57-F-1892'
  routeNo: string; // e.g. '500D'
  routeName: string; // e.g. 'Hebbal ↔ Central Silk Board'
  category: 'VOLVO_AC_VAJRA' | 'NON_AC_SUVARNA' | 'AIRPORT_VAYU_VAJRA' | 'METRO_FEEDER';
  currentStop: string;
  nextStop: string;
  occupancyPercent: number;
  speedKmH: number;
  depot: string;
  driverBadge: string;
  lat: number;
  lng: number;
}

export interface RealisticVehicleObservation {
  plate: string;
  type: string;
  speed: number;
  confidence: number;
}

export const REALISTIC_VEHICLE_NUMBERS: RealisticVehicleObservation[] = [
  { plate: 'KA-01-MJ-4829', type: 'Auto-rickshaw / Bajaj RE 4S', speed: 34, confidence: 98.4 },
  { plate: 'KA-03-HA-8821', type: 'Hyundai Creta SX (Polar White)', speed: 46, confidence: 97.2 },
  { plate: 'KA-04-EX-3019', type: 'Tata Nexon EV Max (Teal Blue)', speed: 52, confidence: 99.1 },
  { plate: 'KA-05-NB-7294', type: 'Royal Enfield Classic 350 (Stealth Black)', speed: 39, confidence: 96.5 },
  { plate: 'KA-51-MD-1188', type: 'Toyota Innova Crysta 2.4Z', speed: 58, confidence: 98.9 },
  { plate: 'KA-02-MP-6302', type: 'Honda Activa 6G (Matte Axis Grey)', speed: 31, confidence: 97.8 },
  { plate: 'KA-53-Z-9011', type: 'Mahindra Thar 4x4 (Napoli Black)', speed: 55, confidence: 99.4 },
  { plate: 'KA-57-F-1892', type: 'BMTC Volvo 8400 Low-Floor (Green/Silver)', speed: 36, confidence: 99.8 },
  { plate: 'KA-01-FA-2401', type: 'BMTC Suvarna Non-AC (Blue/White)', speed: 28, confidence: 99.2 },
  { plate: 'DL-03-CC-4921', type: 'Ashok Leyland 1618 Cargo Transporter', speed: 42, confidence: 95.8 },
  { plate: 'MH-01-AX-9934', type: 'Mercedes-Benz C200 (Obsidian Black)', speed: 61, confidence: 98.6 },
  { plate: 'KA-04-MK-6712', type: 'Kia Seltos GT-Line (Glacier White)', speed: 47, confidence: 97.4 },
  { plate: 'KA-50-P-1934', type: 'Ather 450X Gen 3 (Space Grey)', speed: 38, confidence: 96.9 },
];

export const BMTC_BUS_FLEET: BmtcBusFeed[] = [
  {
    id: 'bmtc-500d-01',
    vehicleNo: 'KA-57-F-1892',
    routeNo: '500D',
    routeName: 'Hebbal ↔ Central Silk Board (via Marathahalli)',
    category: 'VOLVO_AC_VAJRA',
    currentStop: 'Bellandur EcoSpace Jn',
    nextStop: 'Central Silk Board Interchange',
    occupancyPercent: 82,
    speedKmH: 34,
    depot: 'Depot 25 (HSR Layout)',
    driverBadge: 'BMTC-DRV-4019',
    lat: 12.9176,
    lng: 77.6238,
  },
  {
    id: 'bmtc-335e-02',
    vehicleNo: 'KA-01-FA-2401',
    routeNo: '335E',
    routeName: 'Kempegowda Bus Station (Majestic) ↔ Kadugodi / ITPL',
    category: 'NON_AC_SUVARNA',
    currentStop: 'HAL Main Gate',
    nextStop: 'Marathahalli Bridge',
    occupancyPercent: 94,
    speedKmH: 28,
    depot: 'Depot 07 (Subhash Nagar)',
    driverBadge: 'BMTC-DRV-1184',
    lat: 12.9562,
    lng: 77.7011,
  },
  {
    id: 'bmtc-365-03',
    vehicleNo: 'KA-51-AF-3390',
    routeNo: 'KBS-1 / 365',
    routeName: 'Majestic KBS ↔ Bannerghatta National Park',
    category: 'NON_AC_SUVARNA',
    currentStop: 'Dairy Circle Flyover',
    nextStop: 'Jayadeva Hospital Underpass',
    occupancyPercent: 76,
    speedKmH: 32,
    depot: 'Depot 18 (Shantinagar)',
    driverBadge: 'BMTC-DRV-2278',
    lat: 12.9348,
    lng: 77.5992,
  },
  {
    id: 'bmtc-g2-04',
    vehicleNo: 'KA-57-F-2210',
    routeNo: 'G-2',
    routeName: 'Brigade Road ↔ Sarjapur Road Wipro Gate',
    category: 'VOLVO_AC_VAJRA',
    currentStop: 'Koramangala Sony World Signal',
    nextStop: 'Agara Lake Concourse',
    occupancyPercent: 68,
    speedKmH: 30,
    depot: 'Depot 25 (HSR Layout)',
    driverBadge: 'BMTC-DRV-3312',
    lat: 12.9342,
    lng: 77.6274,
  },
  {
    id: 'bmtc-v500d-05',
    vehicleNo: 'KA-57-F-4112',
    routeNo: 'V-500D (Express)',
    routeName: 'Banashankari TTMC ↔ ITPL Whitefield',
    category: 'VOLVO_AC_VAJRA',
    currentStop: 'Devarabisanahalli Tech Park',
    nextStop: 'Kadubeesanahalli Jn',
    occupancyPercent: 88,
    speedKmH: 42,
    depot: 'Depot 28 (ITPL Depot)',
    driverBadge: 'BMTC-DRV-5001',
    lat: 12.9372,
    lng: 77.6934,
  },
  {
    id: 'bmtc-kia8-06',
    vehicleNo: 'KA-57-F-9022',
    routeNo: 'KIA-8',
    routeName: 'Electronic City Phase 1 ↔ Kempegowda Intl Airport (BLR)',
    category: 'AIRPORT_VAYU_VAJRA',
    currentStop: 'Hebbal Flyover Expressway',
    nextStop: 'Trumpet Interchange / BLR Airport',
    occupancyPercent: 54,
    speedKmH: 64,
    depot: 'Depot 38 (Devanahalli Airport)',
    driverBadge: 'BMTC-DRV-9011',
    lat: 13.0358,
    lng: 77.5970,
  },
  {
    id: 'bmtc-201r-07',
    vehicleNo: 'KA-01-FA-8812',
    routeNo: '201R',
    routeName: 'Kengeri Satellite Town ↔ Domlur Ring Road',
    category: 'NON_AC_SUVARNA',
    currentStop: 'South End Circle',
    nextStop: 'Ashoka Pillar (Jayanagar)',
    occupancyPercent: 85,
    speedKmH: 26,
    depot: 'Depot 13 (Kengeri)',
    driverBadge: 'BMTC-DRV-1982',
    lat: 12.9362,
    lng: 77.5781,
  },
  {
    id: 'bmtc-mf5-08',
    vehicleNo: 'KA-01-FC-6610',
    routeNo: 'MF-5',
    routeName: 'BTM Layout ↔ Electronic City Phase 1 (Metro Feeder)',
    category: 'METRO_FEEDER',
    currentStop: 'Silk Board Metro Station Gate 2',
    nextStop: 'BETL Flyover Ramp',
    occupancyPercent: 71,
    speedKmH: 35,
    depot: 'Depot 34 (Electronic City)',
    driverBadge: 'BMTC-DRV-6614',
    lat: 12.8452,
    lng: 77.6602,
  },
];

export interface PublicCameraFeed {
  id: string;
  city: string;
  locationName: string;
  area: string;
  source: string;
  resolution: string;
  fps: number;
  bitrate: string;
  lat: number;
  lng: number;
  streamType: 'TRAFFIC_ANALYTICS' | 'METROPOLITAN_CCTV' | 'AIRPORT_RUNWAY' | 'EXPRESSWAY_PTZ' | 'TRANSIT_HUB';
  cameraModel: string;
  features: string[];
  videoUrl: string;
  fallbackVideoUrl?: string;
  country?: string;
}

export const BANGALORE_CAMERAS: PublicCameraFeed[] = [
  {
    id: 'blr-cam-01',
    city: 'Bangalore (Bengaluru)',
    country: 'India',
    locationName: 'Silk Board Junction / Outer Ring Road Hub',
    area: 'South Bangalore Tech Corridor',
    source: 'Bangalore Traffic Police (BTP) Smart Grid Optical Feed #842',
    resolution: '1920x1080 FHD',
    fps: 29.97,
    bitrate: '5.2 Mbps H.265',
    lat: 12.9176,
    lng: 77.6238,
    streamType: 'TRAFFIC_ANALYTICS',
    cameraModel: 'Hikvision DarkFighter PTZ / ANPR 4K Sensor',
    features: ['Real-time Vehicle Counter', 'Speed Estimation', 'Signal Phase Analytics', 'Plate Recognition'],
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-traffic-at-a-busy-intersection-at-night-42861-large.mp4',
    fallbackVideoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
  },
  {
    id: 'blr-cam-02',
    city: 'Bangalore (Bengaluru)',
    country: 'India',
    locationName: 'MG Road & Brigade Road Concourse',
    area: 'Central Business District (CBD)',
    source: 'Smart City Bangalore Safe City Surveillance Matrix #109',
    resolution: '1920x1080 FHD',
    fps: 30,
    bitrate: '4.8 Mbps H.265',
    lat: 12.9756,
    lng: 77.6066,
    streamType: 'METROPOLITAN_CCTV',
    cameraModel: 'Axis Q6135-LE 360° Optical Dome',
    features: ['Crowd Density Heatmap', 'Pedestrian Tracking', 'Infrared Night Vision', 'Audio Sensor'],
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-pedestrians-walking-on-a-busy-city-sidewalk-42858-large.mp4',
    fallbackVideoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-people-crossing-a-street-in-a-crowded-city-42862-large.mp4',
  },
  {
    id: 'blr-cam-03',
    city: 'Bangalore (Bengaluru)',
    country: 'India',
    locationName: 'Kempegowda International Airport (BLR) - Runway 09L / Apron',
    area: 'Devanahalli Aviation Zone',
    source: 'AAI / BIAL ATC Apron & Runway Surface Management Feed',
    resolution: '3840x2160 4K UHD',
    fps: 60,
    bitrate: '12.4 Mbps HEVC',
    lat: 13.1986,
    lng: 77.7066,
    streamType: 'AIRPORT_RUNWAY',
    cameraModel: 'Bosch MIC IP Ultra 7100i Long-Range Thermal/Optical',
    features: ['ADS-B Cross-Reference', 'FOD Radar Alert', 'Windshear Horizon', 'ILS Glide Visualizer'],
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-airplanes-parked-at-an-airport-tarmac-42852-large.mp4',
    fallbackVideoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-commercial-airplane-taking-off-at-sunset-42849-large.mp4',
  },
  {
    id: 'blr-cam-04',
    city: 'Bangalore (Bengaluru)',
    country: 'India',
    locationName: 'Electronic City Flyover / Phase-1 Expressway',
    area: 'Electronic City Tech Park Entrance',
    source: 'BETL Intelligent Transport Management System (ITMS) Cam #14',
    resolution: '1920x1080 FHD',
    fps: 30,
    bitrate: '4.2 Mbps H.264',
    lat: 12.8452,
    lng: 77.6602,
    streamType: 'EXPRESSWAY_PTZ',
    cameraModel: 'Dahua WizMind 50x Long-Range PTZ',
    features: ['Lane Departure Warning', 'Emergency Shoulder Alert', 'Fog Penetration Optical filter'],
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-highway-traffic-speeding-in-the-night-42859-large.mp4',
    fallbackVideoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-traffic-flowing-on-a-highway-at-dusk-41581-large.mp4',
  },
  {
    id: 'blr-cam-05',
    city: 'Bangalore (Bengaluru)',
    country: 'India',
    locationName: 'Krantivira Sangolli Rayanna (Majestic) Transit Interchange',
    area: 'Majestic Intermodal Concourse',
    source: 'BMRCL & Indian Railways Combined Transport Operations Center',
    resolution: '1920x1080 FHD',
    fps: 25,
    bitrate: '3.9 Mbps H.264',
    lat: 12.9781,
    lng: 77.5694,
    streamType: 'TRANSIT_HUB',
    cameraModel: 'Hanwha Techwin Wisenet X Multi-Sensor Array',
    features: ['Platform Queue Metrics', 'Metro Line Green/Purple Interlock', 'Luggage Object Track'],
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-train-arriving-at-a-modern-subway-station-42855-large.mp4',
    fallbackVideoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-busy-subway-station-platform-42857-large.mp4',
  },
];

export const GLOBAL_CAMERAS: PublicCameraFeed[] = [
  ...BANGALORE_CAMERAS,
  {
    id: 'lon-cam-01',
    city: 'London',
    country: 'United Kingdom',
    locationName: 'Piccadilly Circus / West End Intersection',
    area: 'Central London',
    source: 'TfL London Traffic Optical Network #412',
    resolution: '1920x1080 FHD',
    fps: 30,
    bitrate: '5.8 Mbps H.265',
    lat: 51.5074,
    lng: -0.1278,
    streamType: 'METROPOLITAN_CCTV',
    cameraModel: 'Sony SNC-VB770 Ultra-High Sensitivity',
    features: ['Pedestrian Density', 'Bus Lane Enforcement', 'Low Emission Zone Scan'],
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-time-lapse-of-a-busy-london-intersection-42860-large.mp4',
  },
  {
    id: 'tyo-cam-01',
    city: 'Tokyo',
    country: 'Japan',
    locationName: 'Shibuya Scramble Crossing',
    area: 'Shibuya Ward',
    source: 'Tokyo Metropolitan Police Department Smart Cam #09',
    resolution: '3840x2160 4K UHD',
    fps: 60,
    bitrate: '11.2 Mbps HEVC',
    lat: 35.6595,
    lng: 139.7005,
    streamType: 'METROPOLITAN_CCTV',
    cameraModel: 'Panasonic i-PRO Extreme Multi-Sensor 4K',
    features: ['Crowd Flow Velocity', 'Crosswalk Clearance Safety', 'Facial Geometry Anchor'],
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-aerial-view-of-city-traffic-at-night-41584-large.mp4',
  },
  {
    id: 'nyc-cam-01',
    city: 'New York',
    country: 'United States',
    locationName: 'Times Square & 7th Avenue Corridor',
    area: 'Manhattan Midtown',
    source: 'NYPD Domain Awareness System Feed #88',
    resolution: '1920x1080 FHD',
    fps: 30,
    bitrate: '6.4 Mbps H.265',
    lat: 40.7580,
    lng: -73.9855,
    streamType: 'METROPOLITAN_CCTV',
    cameraModel: 'Avigilon H5A PTZ Camera',
    features: ['License Plate Reader', 'Acoustic Gunshot Detection', 'Object Left Behind Alert'],
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-people-walking-in-times-square-at-night-42863-large.mp4',
  },
  {
    id: 'dxb-cam-01',
    city: 'Dubai',
    country: 'UAE',
    locationName: 'Sheikh Zayed Road / Downtown Skyline',
    area: 'Downtown Dubai',
    source: 'Dubai Police Intelligent Traffic Command Feed #33',
    resolution: '3840x2160 4K UHD',
    fps: 60,
    bitrate: '10.5 Mbps H.265',
    lat: 25.2048,
    lng: 55.2708,
    streamType: 'EXPRESSWAY_PTZ',
    cameraModel: 'Hikvision TandemVu 8-inch 4K PTZ',
    features: ['Supercar Velocity Radar', 'Tailgating Detection', 'Sandstorm Penetration Filter'],
    videoUrl: 'https://assets.mixkit.co/videos/preview/mixkit-city-traffic-on-a-highway-at-night-41583-large.mp4',
  },
];

export const INITIAL_FLIGHTS: OsintFlight[] = [
  {
    id: 'fl-01',
    callsign: 'AIC101',
    airline: 'Air India',
    aircraftType: 'Boeing 777-337(ER)',
    originIata: 'LHR',
    originCity: 'London',
    destIata: 'BLR',
    destCity: 'Bangalore',
    originLat: 51.4700,
    originLng: -0.4543,
    destLat: 13.1986,
    destLng: 77.7066,
    altitudeFt: 37000,
    speedKts: 492,
    headingDeg: 118,
    squawk: '2411',
    progress: 0.68,
    speedProgressFactor: 0.00032,
    category: 'COMMERCIAL',
    currentLat: 28.5,
    currentLng: 55.4,
  },
  {
    id: 'fl-02',
    callsign: 'EK502',
    airline: 'Emirates',
    aircraftType: 'Airbus A380-861',
    originIata: 'DXB',
    originCity: 'Dubai',
    destIata: 'BOM',
    destCity: 'Mumbai',
    originLat: 25.2532,
    originLng: 55.3657,
    destLat: 19.0896,
    destLng: 72.8656,
    altitudeFt: 39000,
    speedKts: 510,
    headingDeg: 104,
    squawk: '6720',
    progress: 0.45,
    speedProgressFactor: 0.00045,
    category: 'COMMERCIAL',
    currentLat: 22.4,
    currentLng: 64.2,
  },
  {
    id: 'fl-03',
    callsign: 'SIA320',
    airline: 'Singapore Airlines',
    aircraftType: 'Airbus A350-941',
    originIata: 'SIN',
    originCity: 'Singapore',
    destIata: 'BLR',
    destCity: 'Bangalore',
    originLat: 1.3644,
    originLng: 103.9915,
    destLat: 13.1986,
    destLng: 77.7066,
    altitudeFt: 38000,
    speedKts: 485,
    headingDeg: 288,
    squawk: '1504',
    progress: 0.72,
    speedProgressFactor: 0.00038,
    category: 'COMMERCIAL',
    currentLat: 9.8,
    currentLng: 84.5,
  },
  {
    id: 'fl-04',
    callsign: 'FORTE12',
    airline: 'US Air Force (OSINT SIGINT)',
    aircraftType: 'Northrop Grumman RQ-4 Global Hawk Drone',
    originIata: 'SIG',
    originCity: 'NAS Sigonella',
    destIata: 'BLR',
    destCity: 'Indian Ocean Recon Orbit',
    originLat: 37.4011,
    originLng: 14.9214,
    destLat: 10.5000,
    destLng: 72.2000,
    altitudeFt: 54000,
    speedKts: 340,
    headingDeg: 142,
    squawk: '0042',
    progress: 0.58,
    speedProgressFactor: 0.00022,
    category: 'RECON_DRONE',
    currentLat: 20.1,
    currentLng: 48.3,
  },
  {
    id: 'fl-05',
    callsign: 'BAW112',
    airline: 'British Airways',
    aircraftType: 'Boeing 787-9 Dreamliner',
    originIata: 'JFK',
    originCity: 'New York',
    destIata: 'LHR',
    destCity: 'London',
    originLat: 40.6413,
    originLng: -73.7781,
    destLat: 51.4700,
    destLng: -0.4543,
    altitudeFt: 41000,
    speedKts: 545,
    headingDeg: 62,
    squawk: '3122',
    progress: 0.52,
    speedProgressFactor: 0.00035,
    category: 'COMMERCIAL',
    currentLat: 48.2,
    currentLng: -38.5,
  },
  {
    id: 'fl-06',
    callsign: 'DLH754',
    airline: 'Lufthansa',
    aircraftType: 'Boeing 747-8 Intercontinental',
    originIata: 'FRA',
    originCity: 'Frankfurt',
    destIata: 'BLR',
    destCity: 'Bangalore',
    originLat: 50.0379,
    originLng: 8.5622,
    destLat: 13.1986,
    destLng: 77.7066,
    altitudeFt: 36000,
    speedKts: 498,
    headingDeg: 124,
    squawk: '4502',
    progress: 0.61,
    speedProgressFactor: 0.00031,
    category: 'COMMERCIAL',
    currentLat: 29.8,
    currentLng: 52.4,
  },
  {
    id: 'fl-07',
    callsign: 'QFA001',
    airline: 'Qantas',
    aircraftType: 'Airbus A380-842',
    originIata: 'SYD',
    originCity: 'Sydney',
    destIata: 'SIN',
    destCity: 'Singapore',
    originLat: -33.9399,
    originLng: 151.1753,
    destLat: 1.3644,
    destLng: 103.9915,
    altitudeFt: 40000,
    speedKts: 490,
    headingDeg: 305,
    squawk: '7103',
    progress: 0.35,
    speedProgressFactor: 0.00028,
    category: 'COMMERCIAL',
    currentLat: -18.2,
    currentLng: 130.4,
  },
  {
    id: 'fl-08',
    callsign: 'FDX508',
    airline: 'FedEx Express (Global Logistics)',
    aircraftType: 'McDonnell Douglas MD-11F',
    originIata: 'MEM',
    originCity: 'Memphis',
    destIata: 'NRT',
    destCity: 'Tokyo',
    originLat: 35.0424,
    originLng: -89.9767,
    destLat: 35.7720,
    destLng: 140.3929,
    altitudeFt: 34000,
    speedKts: 475,
    headingDeg: 310,
    squawk: '5219',
    progress: 0.48,
    speedProgressFactor: 0.00025,
    category: 'CARGO',
    currentLat: 58.2,
    currentLng: -160.4,
  },
];

export const INITIAL_SHIPS: OsintShip[] = [
  {
    id: 'ship-01',
    name: 'MV EVER GIVEN',
    mmsi: '353136000',
    imo: '9811000',
    type: 'CONTAINER',
    flag: 'Panama (PA)',
    originPort: 'Yantian, China',
    destPort: 'Rotterdam, Netherlands',
    speedKnots: 18.6,
    draughtM: 15.7,
    headingDeg: 320,
    status: 'CONGESTED_CHOKEPOINT',
    waypoints: [
      [1.25, 103.8],
      [5.9, 80.5],
      [12.5, 43.5], // Bab el Mandeb
      [27.8, 34.2], // Red Sea
      [31.2, 32.3], // Suez Canal
      [36.5, 14.5], // Mediterranean
      [36.0, -5.5], // Gibraltar
      [51.9, 4.1],  // Rotterdam
    ],
    currentWaypointIndex: 2,
    progress: 0.42,
    currentLat: 16.8,
    currentLng: 41.2,
  },
  {
    id: 'ship-02',
    name: 'MAERSK MC-KINNEY MOLLER',
    mmsi: '219018271',
    imo: '9619907',
    type: 'CONTAINER',
    flag: 'Denmark (DK)',
    originPort: 'Singapore Port Gateway',
    destPort: 'Chennai / Mangalore Port',
    speedKnots: 19.8,
    draughtM: 16.0,
    headingDeg: 290,
    status: 'UNDERWAY',
    waypoints: [
      [1.28, 103.85],
      [5.5, 95.0],   // Malacca Exit
      [8.0, 85.0],   // Bay of Bengal
      [13.08, 80.29] // Chennai
    ],
    currentWaypointIndex: 1,
    progress: 0.55,
    currentLat: 7.2,
    currentLng: 88.6,
  },
  {
    id: 'ship-03',
    name: 'INS VIKRANT (R11 Carrier Strike Group)',
    mmsi: '419000111',
    imo: 'MIL-IND-01',
    type: 'NAVAL_DEFENSE',
    flag: 'Indian Navy (IN)',
    originPort: 'Karwar Naval Base, Karnataka',
    destPort: 'Arabian Sea Strategic Patrol Sector 4',
    speedKnots: 24.5,
    draughtM: 8.4,
    headingDeg: 235,
    status: 'PATROL',
    waypoints: [
      [14.8, 74.1],  // Karwar
      [13.5, 72.0],  // Off Karnataka Coast
      [11.0, 69.5],  // Lakshadweep Sea
      [14.8, 74.1],
    ],
    currentWaypointIndex: 1,
    progress: 0.35,
    currentLat: 12.8,
    currentLng: 71.2,
  },
  {
    id: 'ship-04',
    name: 'TI OCEANIA (ULCC Supertanker)',
    mmsi: '538001600',
    imo: '9246633',
    type: 'OIL_TANKER',
    flag: 'Marshall Islands (MH)',
    originPort: 'Ras Tanura, Saudi Arabia',
    destPort: 'Mumbai High / JNPT Port',
    speedKnots: 15.2,
    draughtM: 24.5,
    headingDeg: 125,
    status: 'UNDERWAY',
    waypoints: [
      [26.6, 50.1], // Persian Gulf
      [26.2, 56.4], // Strait of Hormuz
      [22.5, 62.0], // Sea of Oman
      [18.9, 72.9]  // Mumbai
    ],
    currentWaypointIndex: 2,
    progress: 0.62,
    currentLat: 20.8,
    currentLng: 65.4,
  },
  {
    id: 'ship-05',
    name: 'CMA CGM ANTOINE DE SAINT EXUPERY',
    mmsi: '228392900',
    imo: '9776418',
    type: 'CONTAINER',
    flag: 'France (FR)',
    originPort: 'Colombo Deep Water Terminal',
    destPort: 'Port of Singapore',
    speedKnots: 20.1,
    draughtM: 16.0,
    headingDeg: 95,
    status: 'UNDERWAY',
    waypoints: [
      [6.94, 79.84], // Colombo
      [5.8, 80.5],   // Dondra Head
      [5.5, 95.0],   // Malacca Strait Entrance
      [1.25, 103.8]  // Singapore
    ],
    currentWaypointIndex: 2,
    progress: 0.48,
    currentLat: 5.6,
    currentLng: 89.2,
  },
];

class OsintMovementService {
  private flights: OsintFlight[] = [...INITIAL_FLIGHTS];
  private ships: OsintShip[] = [...INITIAL_SHIPS];
  private bmtcBuses: BmtcBusFeed[] = [...BMTC_BUS_FLEET];
  private listeners: Set<() => void> = new Set();

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public subscribeFlights(listener: (flights: OsintFlight[]) => void): () => void {
    const fn = () => listener(this.flights);
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  public subscribeShips(listener: (ships: OsintShip[]) => void): () => void {
    const fn = () => listener(this.ships);
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  public subscribeBmtc(listener: (buses: BmtcBusFeed[]) => void): () => void {
    const fn = () => listener(this.bmtcBuses);
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private notifyListeners() {
    this.listeners.forEach((l) => {
      try {
        l();
      } catch {}
    });
  }

  public getFlights(): OsintFlight[] {
    return this.flights;
  }

  public getShips(): OsintShip[] {
    return this.ships;
  }

  public getBmtcBuses(): BmtcBusFeed[] {
    return this.bmtcBuses;
  }

  public getBangaloreCameras(): PublicCameraFeed[] {
    return BANGALORE_CAMERAS;
  }

  /**
   * Advances simulation frame for smooth real-time flight and vessel orbital trajectories
   */
  public updateMovements(deltaTimeSec: number = 0.016) {
    // 1. Advance Flights along Great-Circle routes
    this.flights.forEach((fl) => {
      fl.progress = (fl.progress + fl.speedProgressFactor * (deltaTimeSec * 60)) % 1.0;

      // Great-circle interpolation
      const lat = fl.originLat + (fl.destLat - fl.originLat) * fl.progress;
      const lng = fl.originLng + (fl.destLng - fl.originLng) * fl.progress;
      fl.currentLat = lat;
      fl.currentLng = lng;
    });

    // 2. Advance Ships along maritime waypoints
    this.ships.forEach((sh) => {
      const wps = sh.waypoints;
      if (wps.length < 2) return;

      sh.progress += 0.00012 * (deltaTimeSec * 60);
      if (sh.progress >= 1.0) {
        sh.progress = 0;
        sh.currentWaypointIndex = (sh.currentWaypointIndex + 1) % (wps.length - 1);
      }

      const p1 = wps[sh.currentWaypointIndex];
      const p2 = wps[(sh.currentWaypointIndex + 1) % wps.length];

      sh.currentLat = p1[0] + (p2[0] - p1[0]) * sh.progress;
      sh.currentLng = p1[1] + (p2[1] - p1[1]) * sh.progress;
    });
  }
}

export const osintMovementService = new OsintMovementService();
