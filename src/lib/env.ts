export const env = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  resendKey: process.env.RESEND_API_KEY ?? "",
  mailFrom: process.env.MAIL_FROM ?? "Miss Guinée-Ghana <onboarding@resend.dev>",
  otpSecret: process.env.OTP_SECRET ?? "dev-otp-secret-changez-moi",
  cinetpayApiKey: process.env.CINETPAY_API_KEY ?? "",
  cinetpaySiteId: process.env.CINETPAY_SITE_ID ?? "",
  appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "",
};

export const isSupabaseConfigured =
  env.supabaseUrl.length > 0 && env.supabaseAnonKey.length > 0;

export const isCinetPayConfigured =
  env.cinetpayApiKey.length > 0 && env.cinetpaySiteId.length > 0;
