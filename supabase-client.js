/* Shared Supabase client. Load after config.js and the Supabase SDK. */
(function () {
  const config = window.SITE_CONFIG;
  const sdk = window.supabase;

  if (!config?.SUPABASE_URL || !config?.SUPABASE_ANON_KEY || !sdk?.createClient) {
    console.error("Thunder: Supabase is not configured.");
    return;
  }

  if (!window.sb) {
    window.sb = sdk.createClient(
      config.SUPABASE_URL,
      config.SUPABASE_ANON_KEY,
      {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      }
    );
  }
})();
