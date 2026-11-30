const e = process.env;

export const env = {
  siteUrl: (e.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  appName: e.NEXT_PUBLIC_APP_NAME || "Sitewell",
  sessionSecret: e.SESSION_SECRET || "",
  supabaseUrl: e.NEXT_PUBLIC_SUPABASE_URL || "",
  supabaseAnon: e.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
  supabaseService: e.SUPABASE_SERVICE_ROLE_KEY || "",
  databaseUrl: e.DATABASE_URL || "",
  adminEmails: (e.ADMIN_EMAILS || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean),
  googleKey: e.GOOGLE_PLACES_API_KEY || "",
  appleTeam: e.APPLE_TEAM_ID || "",
  appleKeyId: e.APPLE_MAPS_KEY_ID || "",
  appleKey: (e.APPLE_MAPS_PRIVATE_KEY || "").replace(/\\n/g, "\n"),
  azureKey: e.AZURE_MAPS_KEY || "",
  osmContact: e.OSM_CONTACT_EMAIL || "",
  psiKey: e.PAGESPEED_API_KEY || "",
  allowPrivate: e.AUDIT_ALLOW_PRIVATE === "true" && e.NODE_ENV !== "production",
  indexNowKey: e.INDEXNOW_KEY || "",
  cronSecret: e.CRON_SECRET || "",
};

/** Demo mode: no Supabase configured. Local PGlite database, demo sign-in, labeled demo data. */
export const isDemo = !(env.supabaseUrl && env.supabaseAnon && env.databaseUrl);

export function secret(): string {
  if (env.sessionSecret.length >= 32) return env.sessionSecret;
  if (process.env.NODE_ENV === "production" && !isDemo) {
    throw new Error("SESSION_SECRET (32+ chars) is required in production");
  }
  return "sitewell-demo-secret-not-for-production-use-0000";
}

export const providers = {
  osm: true,
  google: !!env.googleKey,
  apple: !!(env.appleTeam && env.appleKeyId && env.appleKey),
  azure: !!env.azureKey,
};
