// Shared by the live preview page and the on-device video renderer, so both show the same design.
export const CTA_BY_CATEGORY: Record<string, string> = {
  bakery: "Order for pickup", cafe: "See the menu", restaurant: "Book a table", salon: "Book a visit", barber: "Book a cut",
  dentist: "Book a check-up", car_repair: "Get a quote", trades: "Get a quote", retail: "Visit the shop", fitness: "Try a class", professional: "Book a consult",
};
export const SERVICES_BY_CATEGORY: Record<string, string[]> = {
  bakery: ["Sourdough, daily", "Pastry and morning buns", "Cakes to order"], cafe: ["Espresso and filter", "Breakfast all day", "Beans to take home"],
  restaurant: ["Lunch and dinner", "Takeout", "Private events"], salon: ["Cuts and colour", "Treatments", "Walk-ins welcome"],
  barber: ["Fades and trims", "Hot towel shave", "Beard care"], dentist: ["Check-ups and cleaning", "Family care", "Emergency visits"],
  car_repair: ["Diagnostics", "Brakes and tires", "Seasonal service"], trades: ["Repairs", "Installations", "Free estimates"],
  retail: ["New arrivals", "Gift ideas", "Local makers"], fitness: ["Classes", "Open gym", "Personal training"], professional: ["Consultations", "Ongoing support", "Clear pricing"],
};
export const TAGLINE_BY_CATEGORY: Record<string, string> = {
  bakery: "Baked this morning, a short walk from home.", cafe: "Good coffee and a seat by the window.", restaurant: "Made from scratch, every day.",
  salon: "Unhurried appointments, honest advice.", barber: "Clean cuts, hot towels, no rush.", dentist: "Gentle care for the whole family.",
  car_repair: "Honest repairs, explained in plain words.", trades: "On time, tidy, and clearly priced.", retail: "Chosen by hand, sold by people who care.",
  fitness: "Show up, feel better, come back.", professional: "Straight answers from people who know your town.",
};

export function readableOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return L > 0.36 ? "#111015" : "#ffffff";
}

/** Darkens a brand colour until white text on it passes WCAG AA, so CTAs stay readable. */
export function aaBrand(hex: string) {
  let [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const lum = () => [r, g, b].map((c) => c / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0);
  if (readableOn(hex) === "#111015") return hex;
  for (let i = 0; i < 20 && 1.05 / (lum() + 0.05) < 4.6; i++) [r, g, b] = [r, g, b].map((c) => Math.round(c * 0.9));
  return `#${[r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

export interface DemoView {
  name: string; category: string; city: string; address: string; mapsUrl: string | null;
  layout: "editorial" | "split" | "centered"; brand: string; accent: string; tagline: string; services: string[]; cta: string;
  heroUrl: string | null; heroIsStock: boolean; heroCredit: string;
}
export function demoView(lead: any, config: any, heroUrl: string | null): DemoView {
  const cat = lead.category in CTA_BY_CATEGORY ? lead.category : "retail";
  return {
    name: lead.name, category: lead.category, city: lead.city ?? "", address: lead.address && lead.address !== lead.city ? lead.address : "", mapsUrl: lead.maps_url ?? null,
    layout: config.layout ?? "editorial", brand: aaBrand(config.brand ?? "#2f4a3a"), accent: config.accent ?? "#e7b85c",
    tagline: config.tagline || TAGLINE_BY_CATEGORY[cat], services: config.services?.length ? config.services : SERVICES_BY_CATEGORY[cat],
    cta: config.cta || CTA_BY_CATEGORY[cat], heroUrl, heroIsStock: !!config.heroIsStock, heroCredit: config.heroCredit ?? "",
  };
}
