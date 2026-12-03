document.addEventListener('DOMContentLoaded', () => {
  const db = window.knotiqueSupabase, $ = id => document.getElementById(id);
  const auth = $('customerAuthPanel'), panel = $('customerAccountPanel'), form = $('customerAuthForm'), message = $('customerAuthMessage');
  let mode = 'signup';
  if (!db) { say('Account service unavailable. Refresh and try again.', 'error'); return; }
  form.addEventListener('submit', submitAuth);
  $('customerGoogleBtn').addEventListener('click', signInWithGoogle);
  $('customerAuthToggleBtn').addEventListener('click', () => {
    mode = mode === 'signup' ? 'signin' : 'signup';
    $('customerAuthHeading').textContent = mode === 'signup' ? 'Create your account' : 'Welcome back';
    $('customerAuthDescription').textContent = mode === 'signup' ? 'Create a Knotique account using your email address and a password.' : 'Sign in with the email address and password you registered with.';
    $('customerPassword').autocomplete = mode === 'signup' ? 'new-password' : 'current-password';
    $('customerAuthSubmitBtn').textContent = mode === 'signup' ? 'Create account' : 'Sign in';
    $('customerAuthToggleBtn').textContent = mode === 'signup' ? 'Already have an account? Sign in' : 'New to Knotique? Create an account';
    $('customerPassword').value = ''; say('');
  });
  $('customerSignOutBtn').addEventListener('click', async () => { const { error } = await db.auth.signOut(); if (error) say(error.message, 'error'); });
  db.auth.onAuthStateChange((_e, session) => render(session?.user || null));
  db.auth.getSession().then(({ data, error }) => { if (error) say(error.message, 'error'); render(data?.session?.user || null); });
  window.addEventListener('storage', updateCartCount);
  updateCartCount();

  async function signInWithGoogle() {
    const button = $('customerGoogleBtn'); button.disabled = true; say('Redirecting to Google…');
    try {
      const { error } = await db.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin + window.location.pathname, queryParams: { prompt: 'select_account' } } });
      if (error) throw error;
    } catch (error) { say(error.message || 'Google sign-in could not start.', 'error'); button.disabled = false; }
  }
  async function submitAuth(event) {
    event.preventDefault();
    const button = $('customerAuthSubmitBtn'), email = $('customerEmail').value.trim().toLowerCase(), password = $('customerPassword').value;
    if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) return say('Enter a valid email address.', 'error');
    if (password.length < 8) return say('Use a password with at least 8 characters.', 'error');
    button.disabled = true;
    try {
      const result = mode === 'signup' ? await db.auth.signUp({ email, password }) : await db.auth.signInWithPassword({ email, password });
      if (result.error) throw result.error;
      if (mode === 'signup' && !result.data.session) { say('Account created. Check your email if confirmation is enabled.', 'success'); return; }
      if (!result.data.user) throw new Error('No account was returned. Please try again.');
      await ensureRole(result.data.user.id); render(result.data.user); say(mode === 'signup' ? 'Customer account created.' : 'Welcome back.', 'success');
    } catch (error) { say(friendly(error), 'error'); }
    finally { button.disabled = false; }
  }
  async function ensureRole(id) { const { error } = await db.from('account_roles').insert({ user_id: id, role: 'customer' }); if (error && error.code !== '23505') throw error; }
  async function render(user) {
    auth.hidden = !!user; panel.hidden = !user; if (!user) return;
    const name = user.user_metadata?.full_name || user.user_metadata?.name || user.user_metadata?.display_name || 'Welcome back';
    $('customerDisplayName').textContent = name;
    $('customerProfileName').textContent = name === 'Welcome back' ? 'Not provided' : name;
    $('customerEmailLabel').textContent = user.email || 'Signed in';
    $('customerProfileEmail').textContent = user.email || '';
    updateCartCount();
    try { await ensureRole(user.id); } catch (_) { say('Signed in, but customer profile setup failed.', 'error'); }
  }
  function updateCartCount() {
    let count = 0;
    try { const items = JSON.parse(localStorage.getItem('knotique_cart_v1') || '[]'); count = Array.isArray(items) ? items.reduce((sum, item) => sum + Math.max(0, Number(item.quantity) || 0), 0) : 0; } catch (_) {}
    $('customerCartCount').textContent = String(count);
  }
  function friendly(error) {
    const m = String(error?.message || 'Something went wrong.');
    if (/already registered|user already exists/i.test(m)) return 'This email already has an account. Choose Sign in instead.';
    if (/invalid login credentials/i.test(m)) return 'Email or password is incorrect.';
    return m;
  }
  function say(value, type) { message.textContent = value || ''; message.classList.toggle('is-error', type === 'error'); message.classList.toggle('is-success', type === 'success'); }
});