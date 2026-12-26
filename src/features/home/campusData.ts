export type LandmarkCategory = 'fest' | 'academic' | 'amenity';

export interface CampusLandmark {
  id: string;
  code: string;
  name: string;
  shortName: string;
  category: LandmarkCategory;
  categoryLabel: string;
  festRole: string;
  description: string;
  highlights: string[];
  /** Target world coordinate in exported Blender glTF space (x, y_up, z) */
  position: [number, number, number];
  /** Vertical height for floating 3D roof pin anchor */
  pinHeight: number;
  /** Ideal camera eye world coordinate when inspecting this building */
  cameraPosition: [number, number, number];
}

export interface DriveWaypoint {
  landmarkId: string;
  camera: [number, number, number];
  lookAt: [number, number, number];
}

export const KIT_COORDS = {
  lat: 10.9991667,
  lng: 77.0841667,
  address: 'Kannampalayam, Coimbatore — 641 402, Tamil Nadu',
  virtualTourUrl: 'https://kitcbe.com/virtualtour',
  virtualTourEmbedUrl: 'https://www.click360degree.com/embed/tour/713788aa?enablejs=1',
  officialSiteUrl: 'https://kitcbe.com/',
  campusModelUrl: '/models/kit-campus.glb?v=2',
};

export const CAMPUS_LANDMARKS: CampusLandmark[] = [
  {
    id: 'main-gate',
    code: '01',
    name: 'East Main Gate & Highway Arch',
    shortName: 'Main Gate',
    category: 'amenity',
    categoryLabel: 'ARRIVAL & CHECK-IN',
    festRole: 'QR Pass Scanning & Campus Bus Arrival',
    description:
      'Flagship East Arterial Highway entrance lined with coconut palm avenues, the red KIT monument arch, campus bus bay, and Udhayam 2027 entry counters.',
    highlights: ['East Highway Arch', 'QR Digital Check-In', 'Campus Bus Turn-In'],
    position: [135, 2.0, 68.5],
    pinHeight: 10.5,
    cameraPosition: [176, 15, 86],
  },
  {
    id: 'aicet-lab',
    code: '02',
    name: 'AICTE-IDEA Lab Pavilion',
    shortName: 'AICTE Lab',
    category: 'academic',
    categoryLabel: 'PROTOTYPING & INNOVATION',
    festRole: 'Hardware Hack, 3D Printing & IoT Showcase',
    description:
      'Dedicated AICTE-IDEA engineering lab pavilion enclosed by its own landscaped pocket courtyard with blue curtain glass, red trim roof canopy, and fabrication bays.',
    highlights: ['3D Fabrication & PCB Lab', 'Curated Startup Demos', 'Landscaped Pocket Lawn'],
    position: [-104, 4.5, 122],
    pinHeight: 12.2,
    cameraPosition: [-68, 22, 162],
  },
  {
    id: 'north-block',
    code: '03',
    name: 'North Block & Peach Wing',
    shortName: 'North Block',
    category: 'academic',
    categoryLabel: 'ACADEMIC BLOCK',
    festRole: 'Technical Quizzes, Coding & Paper Tracks',
    description:
      'Distinctive peach-and-brown architectural wing featuring a shaded portico entrance, multi-story seminar rooms, solar roof deck, and landscaped planter plaza.',
    highlights: ['4-Story Academic Wing', 'Quiz & Coding Arenas', 'Shaded Visitor Portico'],
    position: [-128.9, 8.0, 85.4],
    pinHeight: 20.5,
    cameraPosition: [-90, 22, 40],
  },
  {
    id: 'west-ground',
    code: '04',
    name: 'West Cricket & Practice Ground',
    shortName: 'West Ground',
    category: 'fest',
    categoryLabel: 'OUTDOOR SPORTS',
    festRole: 'Box Cricket Playoffs & Turf Practice',
    description:
      'Expansive western red-earth cricket oval bordered by lush campus lawns, floodlight masts, sight screens, and spectator benches behind the North Block.',
    highlights: ['Full Cricket Pitch & Crease', 'Perimeter Floodlight Masts', 'Team Warm-Up Lawns'],
    position: [-200, 1.5, 4],
    pinHeight: 11.0,
    cameraPosition: [-130, 40, 86],
  },
  {
    id: 'central-block',
    code: '05',
    name: 'Central Block & Main Lobby',
    shortName: 'Central Block',
    category: 'academic',
    categoryLabel: 'CORE ACADEMIC HUB',
    festRole: 'Paper Pitch, Biotech Lab & Central Library',
    description:
      'Multi-storied flagship L-wing housing the glass portico entrance, illuminated lobby, Biotech Lab, Upper Library Hall, 300-seat AC Conference Hall, and terraced lawns.',
    highlights: ['Detailed Glass Interior Lobby', 'Upper Central Library', '300-Seat Conference Hall'],
    position: [-74, 8.5, -2],
    pinHeight: 20.5,
    cameraPosition: [-56, 20, 56],
  },
  {
    id: 'nw-academic',
    code: '06',
    name: 'Academic NW Complex & Labs',
    shortName: 'NW Wing',
    category: 'academic',
    categoryLabel: 'ENGINEERING & RESEARCH',
    festRole: 'Hackathon War Rooms & Workshop Halls',
    description:
      'North-west multi-block engineering cluster framing a central tiled plaza—hosting coding marathons, hands-on technical workshops, and project expos.',
    highlights: ['3 Interlinked Wings', 'Workshop Seminar Halls', 'Central NW Tiled Plaza'],
    position: [-106, 8.5, -76],
    pinHeight: 21.5,
    cameraPosition: [-56, 28, -26],
  },
  {
    id: 'west-block',
    code: '07',
    name: 'West Block, Tower & Robotics Labs',
    shortName: 'West Block',
    category: 'fest',
    categoryLabel: 'TECHNICAL ARENA',
    festRole: '24-Hr Hackathon, Robotics & Placement Cell',
    description:
      'Signature West Wing anchored by the cylindrical glass rotunda tower, detailed Placement Center cove lobby, Robotics Lab floor, Manufacturing Lab, and interactive Map Kiosk.',
    highlights: ['Cylindrical Glass Tower', 'Robotics & Mfg Interiors', 'Map Kiosk & Plaza'],
    position: [-16.2, 10, 31.7],
    pinHeight: 22.8,
    cameraPosition: [20, 21, 70],
  },
  {
    id: 'auditorium',
    code: '08',
    name: 'Grand Central Auditorium',
    shortName: 'Auditorium',
    category: 'fest',
    categoryLabel: 'CULTURAL & PRO-SHOW',
    festRole: 'Battle of Bands, Dance & Pro-Show Nights',
    description:
      'Iconic 2,500-seat air-conditioned central auditorium crowned by its blue corrugated roof, circular lobby bays, and detailed wooden-slat interior stage.',
    highlights: ['2,500-Seat Acoustic Hall', 'Pro-Show Concert Stage', 'Guess The Guest Finale'],
    position: [52.1, 6, -58],
    pinHeight: 16.8,
    cameraPosition: [34, 18, -10],
  },
  {
    id: 'hangar',
    code: '09',
    name: 'Aeronautical Hangar & Aircraft Bay',
    shortName: 'Aero Hangar',
    category: 'academic',
    categoryLabel: 'AEROSPACE LAB',
    festRole: 'Aeromodelling, Drone Expo & Tech Displays',
    description:
      'Dedicated Aerospace Engineering hangar featuring a red corrugated roof span, concrete apron, propulsion bay, and full-scale training aircraft on display.',
    highlights: ['Live Aircraft Apron', 'Propulsion & Avionics', 'Drone Expo Hub'],
    position: [14, 2.5, -48],
    pinHeight: 11.4,
    cameraPosition: [34, 11, -18],
  },
  {
    id: 'sports-arena',
    code: '10',
    name: 'Athletics Ground & Volleyball Arena',
    shortName: 'Sports Arena',
    category: 'fest',
    categoryLabel: 'SPORTS ARENA',
    festRole: 'Futsal, Volleyball Matches & Track Relay',
    description:
      'Expansive red-earth central stadium featuring active track runners, floodlit volleyball court match, football goalposts, and open-air carnival space.',
    highlights: ['96m Sports Ground', 'Live Volleyball Court', 'Athletics & Track Events'],
    position: [54, 1.5, 4],
    pinHeight: 10.5,
    cameraPosition: [94, 24, 52],
  },
  {
    id: 'boys-hostels',
    code: '11',
    name: "Boys' Hostels I & II Courtyard",
    shortName: "Boys' Hostels",
    category: 'amenity',
    categoryLabel: 'CAMPUS ACCOMMODATION',
    festRole: 'Outstation Participant Stay & Night Lounge',
    description:
      'Twin four-story residential wings featuring furnished lobbies & student rooms, landscaped courtyard plazas, and fenced sports court.',
    highlights: ['BH-I & BH-II Wings', 'Fenced Hostel Court', 'Hospitality Desk'],
    position: [-30, 7.5, -102],
    pinHeight: 19.2,
    cameraPosition: [14, 23, -60],
  },
  {
    id: 'girls-hostel',
    code: '12',
    name: "Girls' Hostel & Blue Pavilion",
    shortName: "Girls' Hostel",
    category: 'amenity',
    categoryLabel: 'EASTERN RESIDENTIAL WING',
    festRole: 'Residential Accommodation & Activity Hall',
    description:
      'Twin salmon-and-cream eastern residential blocks with interior activity turf hall, bright blue pavilion shed, and outdoor court.',
    highlights: ['Twin Residential Wings', 'Interior Activity Turf', 'Blue Pavilion Court'],
    position: [128, 7.5, -14],
    pinHeight: 19.5,
    cameraPosition: [74, 22, 34],
  },
];

export const AERIAL_OVERVIEW = {
  position: [108, 132, 248] as [number, number, number],
  target: [-22, 4, 8] as [number, number, number],
};

/** Continuous clockwise campus drive path visiting all 12 KIT landmarks cleanly. */
export const DRIVE_ROUTE: DriveWaypoint[] = [
  { landmarkId: 'main-gate', camera: [176, 15, 86], lookAt: [135, 2.5, 65] },
  { landmarkId: 'west-block', camera: [26, 11, 66], lookAt: [-16, 8, 32] },
  { landmarkId: 'aicet-lab', camera: [-56, 16, 146], lookAt: [-104, 4.5, 122] },
  { landmarkId: 'north-block', camera: [-90, 17, 50], lookAt: [-129, 8, 85] },
  { landmarkId: 'west-ground', camera: [-144, 34, 62], lookAt: [-200, 1.5, 4] },
  { landmarkId: 'central-block', camera: [-58, 15, 46], lookAt: [-74, 8, -2] },
  { landmarkId: 'nw-academic', camera: [-64, 22, -48], lookAt: [-106, 9, -76] },
  { landmarkId: 'boys-hostels', camera: [-2, 18, -76], lookAt: [-30, 7.5, -102] },
  { landmarkId: 'hangar', camera: [26, 9.5, -24], lookAt: [14, 2.5, -48] },
  { landmarkId: 'auditorium', camera: [68, 15, -22], lookAt: [52, 6, -58] },
  { landmarkId: 'girls-hostel', camera: [82, 19, 12], lookAt: [128, 7.5, -14] },
  { landmarkId: 'sports-arena', camera: [86, 18, 42], lookAt: [52, 2, 2] },
  { landmarkId: 'main-gate', camera: [124, 58, 144], lookAt: [16, 4, 18] },
];

/** Maps any clicked mesh or parent group name from kit_campus_clone.blend to a landmark ID. */
export function resolveLandmarkIdFromName(rawName: string): string | null {
  const n = rawName.toLowerCase();
  if (n.includes('main_gate') || n.includes('front_palm_buffer')) return 'main-gate';
  if (n.includes('aicet') || n.includes('aicte')) return 'aicet-lab';
  if (n.includes('north_block') || n.startsWith('nb_')) return 'north-block';
  if (n.includes('westground') || n.includes('west_practice') || n.includes('west_campus_ground')) return 'west-ground';
  if (n.includes('campus_nw') || n.includes('nw_cluster')) return 'nw-academic';
  if (n.includes('west_block') || n.startsWith('wb_') || n.includes('zebra_tower') || n.includes('plaza_west') || n.includes('mapkiosk')) return 'west-block';
  if (n.includes('central_block') || n.includes('central_') || n.includes('academic_') || n.includes('back_entrance') || n.includes('terrace_lawn')) return 'central-block';
  if (n.startsWith('aud_') || n.includes('auditorium')) return 'auditorium';
  if (n.includes('hangar') || n.includes('aircraft')) return 'hangar';
  if (n.includes('sports_ground') || n.startsWith('vb_') || n.includes('floodmast') || n.includes('runner')) return 'sports-arena';
  if (n.startsWith('bh1_') || n.startsWith('bh2_') || n.includes('boys_hostel') || n.includes('hostel_fenced')) return 'boys-hostels';
  if (n.startsWith('gh_') || n.includes('girls_hostel') || n.includes('girlshostel') || n.includes('blueshed')) return 'girls-hostel';
  return null;
}
