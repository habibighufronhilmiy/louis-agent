export const env = {
  geminiKey: process.env.GEMINI_API_KEY || '',
  geminiPrimary: process.env.GEMINI_MODEL_PRIMARY || 'gemini-3.5-flash-lite',
  geminiFallback: process.env.GEMINI_MODEL_FALLBACK || 'gemini-3.5-flash',
  brevoKey: process.env.BREVO_API_KEY || '',
  brevoFrom: process.env.BREVO_FROM || 'Louis <louis@example.com>',
  cronSecret: process.env.CRON_SECRET || '',
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '',
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
  demoPmEmail: (process.env.DEMO_PM_EMAIL || 'juri@louis.test').toLowerCase(),
  demoPmPassword: process.env.DEMO_PM_PASSWORD || 'juri-louis-2027',
  digestEmail: process.env.DIGEST_EMAIL || '',
};
