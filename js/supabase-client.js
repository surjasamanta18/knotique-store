/**
 * Knotique public Supabase client.
 * The publishable key is designed for browser use; row-level security protects data.
 * Never place a Supabase service-role/secret key in this file.
 */
(function () {
  const SUPABASE_URL = 'https://ojifpxhukjfcpabtmskx.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_ZaRE8R_pSPbidjR0dVlAow_qU96KFw1';

  if (!window.supabase || typeof window.supabase.createClient !== 'function') {
    console.error('Supabase SDK failed to load.');
    return;
  }

  window.knotiqueSupabase = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
  );
})();