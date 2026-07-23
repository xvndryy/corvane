export interface CityCoord {
  lat: number;
  lng: number;
}

export const CITY_COORDINATES: Record<string, CityCoord> = {
  milan: { lat: 45.4642, lng: 9.1900 },
  milano: { lat: 45.4642, lng: 9.1900 },
  boston: { lat: 42.3601, lng: -71.0589 },
  london: { lat: 51.5074, lng: -0.1278 },
  paris: { lat: 48.8566, lng: 2.3522 },
  tokyo: { lat: 35.6762, lng: 139.6503 },
  rome: { lat: 41.9028, lng: 12.4964 },
  roma: { lat: 41.9028, lng: 12.4964 },
  "new york": { lat: 40.7128, lng: -74.0060 },
  ny: { lat: 40.7128, lng: -74.0060 },
  nyc: { lat: 40.7128, lng: -74.0060 },
  "san francisco": { lat: 37.7749, lng: -122.4194 },
  sf: { lat: 37.7749, lng: -122.4194 },
  "los angeles": { lat: 34.0522, lng: -118.2437 },
  la: { lat: 34.0522, lng: -118.2437 },
  chicago: { lat: 41.8781, lng: -87.6298 },
  sydney: { lat: -33.8688, lng: 151.2093 },
  berlin: { lat: 52.5200, lng: 13.4050 },
  madrid: { lat: 40.4168, lng: -3.7038 },
  barcelona: { lat: 41.3851, lng: 2.1734 },
  toronto: { lat: 43.6532, lng: -79.3832 },
};

export const MOCK_ADDRESSES_BY_CITY: Record<string, string[]> = {
  milan: [
    "Via Monte Napoleone 12, Milan, Italy",
    "Corso Buenos Aires 45, Milan, Italy",
    "Via Dante 8, Milan, Italy",
    "Piazza del Duomo 3, Milan, Italy",
    "Corso Como 10, Milan, Italy"
  ],
  london: [
    "221B Baker St, London, UK",
    "45 Piccadilly, London, UK",
    "12 Wardour St, London, UK",
    "88 Regent St, London, UK",
    "104 Shoreditch High St, London, UK"
  ],
  paris: [
    "15 Rue de Rivoli, Paris, France",
    "82 Avenue des Champs-Élysées, Paris, France",
    "4 Boulevard Saint-Germain, Paris, France",
    "29 Rue de Belleville, Paris, France",
    "12 Rue Vieille-du-Temple, Paris, France"
  ],
  tokyo: [
    "3-12-4 Minami-Aoyama, Tokyo, Japan",
    "1-21-1 Shibuya, Tokyo, Japan",
    "5-10-1 Ginza, Tokyo, Japan",
    "2-4-8 Shinjuku, Tokyo, Japan",
    "1-1-2 Roppongi, Tokyo, Japan"
  ],
  rome: [
    "Via del Corso 112, Rome, Italy",
    "Piazza di Spagna 45, Rome, Italy",
    "Via Veneto 88, Rome, Italy",
    "Via dei Condotti 12, Rome, Italy",
    "Viale di Trastevere 204, Rome, Italy"
  ]
};

export const MOCK_PHONES_BY_CITY: Record<string, string[]> = {
  milan: [
    "+39 02 555 0143",
    "+39 02 555 0982",
    "+39 02 555 1211",
    "+39 02 555 4422",
    "+39 02 555 9988"
  ],
  london: [
    "+44 20 7946 0143",
    "+44 20 7946 0982",
    "+44 20 7946 1211",
    "+44 20 7946 4422",
    "+44 20 7946 9988"
  ],
  paris: [
    "+33 1 42 27 01 43",
    "+33 1 42 27 09 82",
    "+33 1 42 27 12 11",
    "+33 1 42 27 44 22",
    "+33 1 42 27 99 88"
  ],
  tokyo: [
    "+81 3 5555 0143",
    "+81 3 5555 0982",
    "+81 3 5555 1211",
    "+81 3 5555 4422",
    "+81 3 5555 9988"
  ]
};

export function getMockAddresses(city: string): string[] {
  const norm = city.toLowerCase();
  for (const [key, addresses] of Object.entries(MOCK_ADDRESSES_BY_CITY)) {
    if (norm.includes(key)) {
      return addresses;
    }
  }
  return [
    `294 Broadway, ${city}, USA`,
    `42 Main Street, ${city}, USA`,
    `128 Oak Avenue, ${city}, USA`,
    `12 Commonwealth Road, ${city}, USA`,
    `220 Pine Street, ${city}, USA`
  ];
}

export function getMockPhones(city: string): string[] {
  const norm = city.toLowerCase();
  for (const [key, phones] of Object.entries(MOCK_PHONES_BY_CITY)) {
    if (norm.includes(key)) {
      return phones;
    }
  }
  return [
    "(617) 555-0143",
    "(617) 555-0982",
    "(617) 555-1211",
    "(617) 555-4422",
    "(617) 555-9988"
  ];
}

export const GENERATION_STEPS = [
  "Analyzing brand requirements...",
  "Selecting premium typography and color pairings...",
  "Synthesizing persuasive copy blocks...",
  "Structuring responsive visual sections...",
  "Assembling code blocks..."
];

export async function getCityCoordinates(city: string): Promise<{ lat: number; lng: number }> {
  const normalized = city.trim().toLowerCase();
  
  if (CITY_COORDINATES[normalized]) {
    return CITY_COORDINATES[normalized];
  }

  try {
    const response = await fetch('/api/geocode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ city })
    });
    if (response.ok) {
      const data = await response.json();
      if (data.results && data.results[0]?.geometry?.location) {
        const loc = data.results[0].geometry.location;
        return { lat: loc.lat, lng: loc.lng };
      }
    }
  } catch (err) {
    console.error("Geocoding fetch failed:", err);
  }

  // Deterministic hashing fallback for other cities
  let hash = 0;
  for (let i = 0; i < city.length; i++) {
    hash = city.charCodeAt(i) + ((hash << 5) - hash);
  }
  const lat = 35 + (Math.abs(hash % 200) / 10);
  const lng = -10 + (Math.abs((hash >> 3) % 400) / 10);
  return { lat, lng };
}

export const INITIAL_INVOICES = [
  { id: "inv-1", client: "Sora Kyoto Stay", date: "2026-06-28", amount: 1800, status: "paid" },
  { id: "inv-2", client: "Lumina Co", date: "2026-06-15", amount: 2400, status: "paid" },
  { id: "inv-3", client: "Kalon Ceramics", date: "2026-07-01", amount: 1200, status: "pending" }
];
