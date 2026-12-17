export const env = {
  geminiKey: process.env.GEMINI_API_KEY || '',
  geminiPrimary: process.env.GEMINI_MODEL_PRIMARY || 'gemini-3.5-flash-lite',
  geminiFallback: process.env.GEMINI_MODEL_FALLBACK || 'gemini-3.5-flash',
  resendKey: process.env.RESEND_API_KEY || '',
  resendFrom: process.env.RESEND_FROM || 'Louis <louis@example.com>',
  cronSecret: process.env.CRON_SECRET || '',
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
  supabasePublicUrl: process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
};
