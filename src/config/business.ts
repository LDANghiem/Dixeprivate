// business.ts — src/config/business.ts
// A.T. edits this file to change prices, destinations and payment details.

export type VehicleId = "sedan" | "suv" | "van";

export const BUSINESS = {
  name: "DiXe",
  domain: "DixePrivate.com",
  taglineVi: "Đi xe riêng. Trọn đường an tâm.",
  taglineEn: "Private rides, quiet confidence.",
  phone: "+17147464896",
  phoneDisplay: "(714) 746-4896",
  zaloPhone: "", // e.g. "17140000000"; "" hides the Zalo button
  bookingPrefix: "DX",
  minNoticeHours: 12,
  timeZone: "America/Los_Angeles",
  baseAreaVi: "Little Saigon, Orange County",
  baseAreaEn: "Little Saigon, Orange County",
  // Where the car starts and ends its day. Used for distance pricing (garage → pickup → drop-off → garage).
  baseAddress: "Westminster, CA 92683",
};

export const PAYMENTS = {
  zelle: { enabled: true, name: "Thanh Luu", handle: "(714) 746-4896", qrImage: "/zelle-qr.png" },
  venmo: { enabled: true, username: "dixeprivate" }, // Venmo Business profile "Dixeprivate" (@dixeprivate)
  // Card payment shows only when STRIPE_SECRET_KEY is set.
};

export const VEHICLES: { id: VehicleId; vi: string; en: string; seatsVi: string; seatsEn: string }[] = [
  { id: "sedan", vi: "Sedan", en: "Sedan", seatsVi: "1–3 khách · 3 vali", seatsEn: "1–3 guests · 3 bags" },
  { id: "suv", vi: "SUV", en: "SUV", seatsVi: "1–6 khách · 6 vali", seatsEn: "1–6 guests · 6 bags" },
  { id: "van", vi: "Van", en: "Van", seatsVi: "7–12 khách · nhiều hành lý", seatsEn: "7–12 guests · lots of luggage" },
];

// Pricing rules. Distance pricing: base + loop miles × perMile, where loop miles =
// garage → pickup → (stops) → drop-off → garage. This charges for the empty driving too.
// If only the trip distance is known, loop miles ≈ trip miles × 2.
export const PRICING = {
  minimumFare: { sedan: 75, suv: 95, van: 140 } as Record<VehicleId, number>,
  base: { sedan: 50, suv: 60, van: 90 } as Record<VehicleId, number>,
  perMile: { sedan: 1.7, suv: 2.1, van: 2.8 } as Record<VehicleId, number>,
  hourly: { minHours: 3, rate: { sedan: 90, suv: 115, van: 150 } as Record<VehicleId, number> },
  roundTripDiscount: 0.1, // 10% off the second leg total
  childSeat: 15,
  roundTo: 5,
};

// Popular destinations from Little Saigon: flat one-way prices.
// The flat price applies when the pickup is near home base (loop distance close to 2 × `miles`).
export const DESTINATIONS: {
  id: string;
  vi: string;
  en: string;
  address: string;
  miles: number;
  prices: Record<VehicleId, number>;
}[] = [
  { id: "sna", vi: "Sân bay SNA", en: "SNA airport", address: "John Wayne Airport (SNA), 18601 Airport Way, Santa Ana, CA 92707", miles: 12, prices: { sedan: 90, suv: 110, van: 160 } },
  { id: "disneyland", vi: "Disneyland", en: "Disneyland", address: "Disneyland Park, 1313 Disneyland Dr, Anaheim, CA 92802", miles: 10, prices: { sedan: 85, suv: 100, van: 150 } },
  { id: "lax", vi: "Sân bay LAX", en: "LAX airport", address: "Los Angeles International Airport (LAX), 1 World Way, Los Angeles, CA 90045", miles: 35, prices: { sedan: 170, suv: 210, van: 290 } },
  { id: "lgb", vi: "Sân bay Long Beach", en: "Long Beach airport", address: "Long Beach Airport (LGB), 4100 Donald Douglas Dr, Long Beach, CA 90808", miles: 15, prices: { sedan: 100, suv: 125, van: 180 } },
  { id: "universal", vi: "Universal Studios", en: "Universal Studios", address: "Universal Studios Hollywood, 100 Universal City Plaza, Universal City, CA 91608", miles: 45, prices: { sedan: 200, suv: 250, van: 340 } },
  { id: "sandiego", vi: "San Diego", en: "San Diego", address: "Downtown San Diego, CA", miles: 90, prices: { sedan: 350, suv: 430, van: 590 } },
  { id: "santabarbara", vi: "Santa Barbara", en: "Santa Barbara", address: "Downtown Santa Barbara, CA", miles: 140, prices: { sedan: 525, suv: 650, van: 870 } },
  { id: "lasvegas", vi: "Las Vegas", en: "Las Vegas", address: "Las Vegas Strip, Las Vegas, NV", miles: 260, prices: { sedan: 890, suv: 1100, van: 1550 } },
  { id: "sanfrancisco", vi: "San Francisco", en: "San Francisco", address: "Downtown San Francisco, CA", miles: 410, prices: { sedan: 1450, suv: 1780, van: 2400 } },
];

export const POLICY = {
  vi: "Thanh toán trước để giữ chỗ. Huỷ miễn phí trước 24 giờ. Giá đã gồm phí cầu đường, đỗ xe sân bay và tiền tip.",
  en: "Payment in advance holds your ride. Free cancellation up to 24 hours before. Tolls, airport parking and gratuity included.",
};