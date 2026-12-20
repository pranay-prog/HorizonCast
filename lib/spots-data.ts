/**
 * Hand-curated spots: east coast sunrise beaches, then west coast sunset beaches.
 * East coast sunrise spots, listed in coast order from north-east (Bakkhali)
 * to south (Kanyakumari). Coordinates and facing directions are approximate and
 * marked `verified: false` until someone checks them on a map / in person.
 *
 * region: north = West Bengal + Odisha, central = Andhra Pradesh,
 *         south  = Tamil Nadu + Puducherry
 */
export type Region = "north" | "central" | "south" | "konkan" | "goa" | "karnataka" | "kerala";
export type SunEvent = "sunrise" | "sunset";

export const EAST_REGIONS: Region[] = ["north", "central", "south"];
export const WEST_REGIONS: Region[] = ["konkan", "goa", "karnataka", "kerala"];
export const REGIONS_FOR: Record<SunEvent, Region[]> = { sunrise: EAST_REGIONS, sunset: WEST_REGIONS };

export interface Spot {
  id: number;
  slug: string;
  name: string;
  region: Region;
  state: string;
  lat: number;
  lon: number;
  /** Compass direction the beach faces (sea horizon), degrees. */
  facingAz: number;
  /** Which sun events this spot is forecast for: east coast = sunrise, west coast = sunset. */
  events: SunEvent[];
  horizonNote?: string;
  notes?: string;
  safetyNote?: string;
  verified: boolean;
}

type Row = [slug: string, name: string, region: Region, state: string, lat: number, lon: number, facingAz: number, extra?: Partial<Pick<Spot, "horizonNote" | "notes" | "safetyNote">>];

const ROWS: Row[] = [
  // ── West Bengal ──
  ["bakkhali", "Bakkhali", "north", "West Bengal", 21.563, 88.26, 175, { notes: "Wide flat beach near the Sundarbans." }],
  ["mandarmani", "Mandarmani", "north", "West Bengal", 21.663, 87.709, 160, { notes: "Long drivable beach, red crabs at dawn." }],
  ["tajpur", "Tajpur", "north", "West Bengal", 21.653, 87.605, 160],
  ["shankarpur", "Shankarpur", "north", "West Bengal", 21.642, 87.564, 160, { notes: "Fishing harbour; boats make good foregrounds." }],
  ["digha", "Digha", "north", "West Bengal", 21.627, 87.507, 160, { notes: "Sea wall promenade.", safetyNote: "Crowded on weekends; stay off the wet sea wall." }],
  // ── Odisha ──
  ["talsari", "Talsari", "north", "Odisha", 21.586, 87.441, 160],
  ["chandipur", "Chandipur", "north", "Odisha", 21.458, 87.024, 115, { notes: "The sea recedes up to 5 km at low tide." }],
  ["paradeep", "Paradeep", "north", "Odisha", 20.265, 86.675, 125, { horizonNote: "Port cranes and anchored ships to the north-east." }],
  ["astaranga", "Astaranga", "north", "Odisha", 20.005, 86.39, 135, { notes: "Quiet fishing beach, very dark skies." }],
  ["chandrabhaga", "Chandrabhaga (Konark)", "north", "Odisha", 19.864, 86.112, 145, { notes: "Sunrise beach 3 km from the Sun Temple." }],
  ["ramachandi", "Ramachandi", "north", "Odisha", 19.842, 86.07, 145, { notes: "Where the Kushabhadra river meets the sea." }],
  ["puri", "Puri Golden Beach", "north", "Odisha", 19.798, 85.825, 150, { safetyNote: "Strong currents; swim only in flagged zones." }],
  ["gopalpur", "Gopalpur-on-Sea", "north", "Odisha", 19.259, 84.905, 135, { notes: "Old lighthouse and colonial port ruins." }],
  // ── Andhra Pradesh ──
  ["baruva", "Baruva", "central", "Andhra Pradesh", 18.88, 84.59, 125],
  ["kalingapatnam", "Kalingapatnam", "central", "Andhra Pradesh", 18.333, 84.12, 125, { notes: "Lighthouse at the Vamsadhara river mouth." }],
  ["bheemili", "Bheemili", "central", "Andhra Pradesh", 17.89, 83.452, 120, { notes: "Dutch-era cemetery on the hill behind." }],
  ["rushikonda", "Rushikonda", "central", "Andhra Pradesh", 17.782, 83.385, 115, { notes: "Golden sand; Blue Flag certified." }],
  ["rk-beach", "RK Beach (Vizag)", "central", "Andhra Pradesh", 17.714, 83.323, 110, { horizonNote: "Ships queue offshore for the port; Dolphin's Nose to the south." }],
  ["yarada", "Yarada", "central", "Andhra Pradesh", 17.657, 83.27, 140, { horizonNote: "Enclosed by hills; the sun clears Dolphin's Nose a few minutes after true sunrise." }],
  ["appikonda", "Appikonda", "central", "Andhra Pradesh", 17.583, 83.157, 125],
  ["uppada", "Uppada (Kakinada)", "central", "Andhra Pradesh", 17.08, 82.335, 100, { safetyNote: "Erosion on the beach road; park well back." }],
  ["antarvedi", "Antarvedi", "central", "Andhra Pradesh", 16.318, 81.735, 130, { notes: "Godavari meets the sea beside the temple." }],
  ["manginapudi", "Manginapudi", "central", "Andhra Pradesh", 16.172, 81.235, 120],
  ["suryalanka", "Suryalanka", "central", "Andhra Pradesh", 15.853, 80.519, 100],
  ["ramayapatnam", "Ramayapatnam", "central", "Andhra Pradesh", 15.048, 80.049, 95],
  ["mypadu", "Mypadu", "central", "Andhra Pradesh", 14.511, 80.179, 90],
  ["tupilipalem", "Tupilipalem", "central", "Andhra Pradesh", 14.037, 80.143, 90, { notes: "Empty beach between Pulicat lake and the sea." }],
  // ── Tamil Nadu + Puducherry ──
  ["pulicat", "Pulicat", "south", "Tamil Nadu", 13.418, 80.319, 90, { notes: "Dutch fort ruins; flamingos in winter." }],
  ["marina", "Marina Beach", "south", "Tamil Nadu", 13.05, 80.282, 90, { horizonNote: "Chennai port ships to the north-east.", safetyNote: "No swimming: strong undertow." }],
  ["elliots", "Elliot's Beach", "south", "Tamil Nadu", 13.0, 80.272, 90],
  ["covelong", "Kovalam (Covelong)", "south", "Tamil Nadu", 12.789, 80.255, 85, { notes: "Surf beach; rocks make great foregrounds." }],
  ["mahabalipuram", "Mahabalipuram Shore Temple", "south", "Tamil Nadu", 12.617, 80.199, 80, { notes: "Sunrise behind the 8th-century Shore Temple." }],
  ["auroville", "Auroville Beach", "south", "Puducherry", 11.99, 79.847, 90],
  ["rock-beach", "Puducherry Rock Beach", "south", "Puducherry", 11.934, 79.837, 90, { notes: "Promenade is car-free 6 PM–7:30 AM." }],
  ["paradise", "Paradise Beach", "south", "Puducherry", 11.882, 79.827, 90, { safetyNote: "Reached by ferry; first boat runs after sunrise." }],
  ["silver-beach", "Silver Beach (Cuddalore)", "south", "Tamil Nadu", 11.742, 79.788, 90],
  ["pichavaram", "Pichavaram", "south", "Tamil Nadu", 11.428, 79.793, 90, { notes: "Mangrove channels open onto the beach." }],
  ["poompuhar", "Poompuhar", "south", "Tamil Nadu", 11.142, 79.858, 90],
  ["tranquebar", "Tranquebar", "south", "Tamil Nadu", 11.027, 79.856, 90, { notes: "Danish fort on the sand." }],
  ["karaikal", "Karaikal", "south", "Puducherry", 10.92, 79.85, 90],
  ["nagapattinam", "Nagapattinam", "south", "Tamil Nadu", 10.765, 79.851, 90],
  ["velankanni", "Velankanni", "south", "Tamil Nadu", 10.683, 79.852, 90, { notes: "Busy pilgrim beach; go early." }],
  ["kodiakkarai", "Kodiakkarai (Point Calimere)", "south", "Tamil Nadu", 10.277, 79.852, 120, { notes: "Bird sanctuary right behind the beach." }],
  ["agni-theertham", "Agni Theertham", "south", "Tamil Nadu", 9.288, 79.32, 70, { notes: "Calm Palk Bay water in front of the Rameswaram temple." }],
  ["dhanushkodi", "Dhanushkodi", "south", "Tamil Nadu", 9.152, 79.445, 100, { safetyNote: "No services at Arichal Munai; carry water." }],
  ["tiruchendur", "Tiruchendur", "south", "Tamil Nadu", 8.496, 78.125, 90, { notes: "Murugan temple right on the shore." }],
  ["manapad", "Manapad", "south", "Tamil Nadu", 8.375, 78.056, 110, { notes: "Clifftop church over the sea." }],
  ["kanyakumari", "Kanyakumari Sunrise Point", "south", "Tamil Nadu", 8.078, 77.555, 140, { horizonNote: "Vivekananda Rock sits in the south-east view." }],
];

/** West coast sunset spots, Mumbai (north) to Kanyakumari (south). */
const WEST_ROWS: Row[] = [
  // ── Maharashtra (Konkan) ──
  ["juhu", "Juhu Beach", "konkan", "Maharashtra", 19.099, 72.827, 270, { safetyNote: "Very crowded at sunset on weekends." }],
  ["girgaon-chowpatty", "Girgaon Chowpatty", "konkan", "Maharashtra", 18.955, 72.814, 255, { notes: "Marine Drive's 'Queen's Necklace' lights up after sunset." }],
  ["alibag", "Alibag", "konkan", "Maharashtra", 18.641, 72.872, 265, { horizonNote: "Kolaba Fort sits offshore." }],
  ["kashid", "Kashid", "konkan", "Maharashtra", 18.439, 72.899, 260, { notes: "White sand between wooded hills." }],
  ["murud", "Murud", "konkan", "Maharashtra", 18.327, 72.96, 255, { horizonNote: "Janjira sea fort to the south-west." }],
  ["diveagar", "Diveagar", "konkan", "Maharashtra", 18.172, 72.99, 255],
  ["shrivardhan", "Shrivardhan", "konkan", "Maharashtra", 18.043, 73.014, 260],
  ["harihareshwar", "Harihareshwar", "konkan", "Maharashtra", 17.989, 73.023, 260, { safetyNote: "Rocky shore: keep off the wet rocks at high tide." }],
  ["ganpatipule", "Ganpatipule", "konkan", "Maharashtra", 17.145, 73.264, 260, { notes: "Temple beach with a clean western horizon." }],
  ["bhatye", "Bhatye (Ratnagiri)", "konkan", "Maharashtra", 16.976, 73.29, 255],
  ["tarkarli", "Tarkarli", "konkan", "Maharashtra", 16.04, 73.463, 255, { horizonNote: "Sindhudurg Fort to the north-west." }],
  ["vengurla", "Sagareshwar (Vengurla)", "konkan", "Maharashtra", 15.846, 73.629, 255],
  // ── Goa ──
  ["arambol", "Arambol", "goa", "Goa", 15.686, 73.704, 265, { notes: "Drum circle at sunset most evenings." }],
  ["vagator", "Vagator", "goa", "Goa", 15.601, 73.734, 270, { notes: "Watch from the Chapora Fort cliffs above." }],
  ["anjuna", "Anjuna", "goa", "Goa", 15.574, 73.74, 265],
  ["calangute", "Calangute", "goa", "Goa", 15.544, 73.755, 260, { safetyNote: "Busy; swim only between the lifeguard flags." }],
  ["miramar", "Miramar", "goa", "Goa", 15.48, 73.807, 260],
  ["colva", "Colva", "goa", "Goa", 15.279, 73.911, 255],
  ["palolem", "Palolem", "goa", "Goa", 15.01, 74.023, 250, { notes: "Crescent bay framed by palms." }],
  // ── Karnataka ──
  ["karwar", "Karwar (Tagore Beach)", "karnataka", "Karnataka", 14.804, 74.117, 255, { horizonNote: "Islands dot the western horizon." }],
  ["kudle", "Kudle Beach (Gokarna)", "karnataka", "Karnataka", 14.529, 74.313, 255],
  ["om-beach", "Om Beach (Gokarna)", "karnataka", "Karnataka", 14.519, 74.318, 250, { safetyNote: "Strong currents; don't swim near the rocks." }],
  ["murudeshwar", "Murudeshwar", "karnataka", "Karnataka", 14.094, 74.484, 265, { notes: "Giant Shiva statue on the headland." }],
  ["maravanthe", "Maravanthe", "karnataka", "Karnataka", 13.704, 74.642, 265, { notes: "Highway between the sea and the Souparnika river." }],
  ["malpe", "Malpe", "karnataka", "Karnataka", 13.35, 74.701, 260, { horizonNote: "St Mary's Islands offshore." }],
  ["kaup", "Kaup Lighthouse", "karnataka", "Karnataka", 13.227, 74.742, 260],
  ["panambur", "Panambur (Mangaluru)", "karnataka", "Karnataka", 12.937, 74.8, 265, { horizonNote: "Ships waiting for New Mangalore Port." }],
  // ── Kerala ──
  ["bekal", "Bekal Fort", "kerala", "Kerala", 12.392, 75.033, 245, { notes: "Watch from the fort ramparts." }],
  ["payyambalam", "Payyambalam (Kannur)", "kerala", "Kerala", 11.88, 75.356, 245],
  ["kappad", "Kappad", "kerala", "Kerala", 11.381, 75.719, 245],
  ["kozhikode", "Kozhikode Beach", "kerala", "Kerala", 11.262, 75.768, 250],
  ["cherai", "Cherai", "kerala", "Kerala", 10.142, 76.178, 265, { notes: "Backwaters on one side, sea on the other." }],
  ["fort-kochi", "Fort Kochi", "kerala", "Kerala", 9.966, 76.242, 265, { notes: "Chinese fishing nets against the sunset." }],
  ["marari", "Marari", "kerala", "Kerala", 9.601, 76.298, 260],
  ["alappuzha", "Alappuzha Beach", "kerala", "Kerala", 9.493, 76.317, 260, { horizonNote: "Old pier ruins in the view." }],
  ["varkala", "Varkala Cliff", "kerala", "Kerala", 8.733, 76.703, 250, { safetyNote: "Unfenced cliff edge: stay back after dark." }],
  ["kovalam", "Kovalam", "kerala", "Kerala", 8.399, 76.978, 230, { horizonNote: "Lighthouse headland to the south." }],
  ["kanyakumari-sunset", "Kanyakumari Sunset Point", "kerala", "Tamil Nadu", 8.082, 77.537, 235, { notes: "The one place in India where you can watch the sun set over the sea and rise over it the next morning." }],
];

const toSpot =
  (event: SunEvent, offset: number) =>
  ([slug, name, region, state, lat, lon, facingAz, extra]: Row, i: number): Spot => ({
    id: offset + i + 1,
    slug,
    name,
    region,
    state,
    lat,
    lon,
    facingAz,
    events: [event],
    ...extra,
    verified: false,
  });

/** IDs are stable: east coast spots keep 1–48, west coast spots start at 49. */
export const SPOTS: Spot[] = [...ROWS.map(toSpot("sunrise", 0)), ...WEST_ROWS.map(toSpot("sunset", ROWS.length))];

export const spotsFor = (event: SunEvent) => SPOTS.filter((s) => s.events.includes(event));

export const SPOTS_BY_SLUG = new Map(SPOTS.map((s) => [s.slug, s]));

export const REGION_LABEL: Record<Region, string> = {
  north: "West Bengal & Odisha",
  central: "Andhra Pradesh",
  south: "Tamil Nadu & Puducherry",
  konkan: "Mumbai & Konkan",
  goa: "Goa",
  karnataka: "Karnataka",
  kerala: "Kerala & Kanyakumari",
};
