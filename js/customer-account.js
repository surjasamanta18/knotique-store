/**
 * Knotique customer Google authentication.
 * Phone verification is intentionally a later onboarding step.
 */
document.addEventListener('DOMContentLoaded', () => {
  const db = window.knotiqueSupabase;
  const authPanel = document.getElementById('customerAuthPanel');
  const accountPanel = document.getElementById('customerAccountPanel');
  const googleButton = document.getElementById('customerGoogleBtn');
  const message = document.getElementById('customerAuthMessage');
  const emailLabel = document.getElementById('customerEmailLabel');

  if (!db) {
    setMessage('The account service could not load. Refresh the page and try again.', 'error');
    return;
  }

  googleButton.addEventListener('click', async () => {
    googleButton.disabled = true;
    googleButton.classList.add('is-loading');
    setMessage('Connecting to Google…');
    try {
      const { error } = await db.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin + window.location.pathname,
          queryParams: { prompt: 'select_account' }
        }
      });
      if (error) throw error;
    } catch (error) {
      setMessage(friendlyError(error), 'error');
      googleButton.disabled = false;
      googleButton.classList.remove('is-loading');
    }
  });

  document.getElementById('customerSignOutBtn').addEventListener('click', async () => {
    const { error } = await db.auth.signOut();
    if (error) setMessage(friendlyError(error), 'error');
  });

  db.auth.onAuthStateChange((_event, session) => {
    render(session?.user || null);
  });

  db.auth.getSession().then(({ data, error }) => {
    if (error) setMessage(friendlyError(error), 'error');
    render(data?.session?.user || null);
  });

  function render(user) {
    authPanel.hidden = Boolean(user);
    accountPanel.hidden = !user;
    if (user) emailLabel.textContent = user.email || 'Google account connected';
  }

  function friendlyError(error) {
    const message = String(error?.message || 'Something went wrong.');
    if (/provider is not enabled|unsupported provider/i.test(message)) {
      return 'Google sign-in is not enabled yet. Please finish Google provider setup in Supabase.';
    }
    return message;
  }

  function setMessage(value, type) {
    message.textContent = value || '';
    message.classList.toggle('is-error', type === 'error');
    message.classList.toggle('is-success', type === 'success');
  }
});
