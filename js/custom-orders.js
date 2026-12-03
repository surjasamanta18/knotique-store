document.addEventListener('DOMContentLoaded', async () => {
  const db = window.knotiqueSupabase;
  const $ = id => document.getElementById(id);
  const form = $('bespokeForm');
  const sellerSelect = $('sellerId');
  const status = $('customRequestStatus');

  if (!db || !form) return;

  let user = null;
  const { data: { session } } = await db.auth.getSession();
  user = session?.user || null;

  if (user) {
    status.textContent = '';
    $('clientEmail').value = user.email || '';
    $('clientEmail').readOnly = true;

    const { data: profile } = await db
      .from('customer_profiles')
      .select('full_name,phone')
      .eq('user_id', user.id)
      .maybeSingle();

    $('clientName').value = profile?.full_name || user.user_metadata?.full_name || user.user_metadata?.name || '';
    $('clientPhone').value = profile?.phone || '';
  }

  const [productsResult, profilesResult] = await Promise.all([
    db.from('seller_products').select('seller_id,name').eq('is_published', true),
    db.from('seller_profiles').select('seller_id,display_name')
  ]);

  if (productsResult.error || profilesResult.error) {
    sellerSelect.innerHTML = '<option value="">Maker list unavailable</option>';
    return;
  }

  const profiles = new Map((profilesResult.data || []).map(p => [p.seller_id, p.display_name]));
  const sellers = new Map();

  (productsResult.data || []).forEach(product => {
    if (!sellers.has(product.seller_id)) sellers.set(product.seller_id, []);
    sellers.get(product.seller_id).push(product.name);
  });

  sellerSelect.replaceChildren();
  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = sellers.size ? 'Choose a maker…' : 'No makers have published products yet';
  sellerSelect.append(placeholder);

  sellers.forEach((names, id) => {
    const option = document.createElement('option');
    option.value = id;
    option.textContent = (profiles.get(id) || 'Knotique Maker') + ' · ' + names.length + ' listed product(s)';
    sellerSelect.append(option);
  });

  form.addEventListener('submit', submit);

  async function submit(event) {
    event.preventDefault();

    const messageNode = $('customRequestStatus');
    if (!user) {
      messageNode.textContent = 'Please sign in to your customer account before sending a custom request.';
      messageNode.className = 'account-message is-error';
      return;
    }

    const required = ['clientName', 'clientEmail', 'itemCategory', 'colorPreference', 'sellerId'];
    for (const id of required) {
      if (!$(id).value.trim()) {
        $(id).focus();
        messageNode.textContent = 'Please complete all required fields.';
        messageNode.className = 'account-message is-error';
        return;
      }
    }

    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    messageNode.textContent = 'Sending your request…';

    const contactName = $('clientName').value.trim();
    const contactEmail = user.email || $('clientEmail').value.trim();
    const contactPhone = $('clientPhone').value.trim();

    const row = {
      customer_id: user.id,
      seller_id: sellerSelect.value,
      item_category: $('itemCategory').value,
      dimensions: $('itemDimensions').value.trim(),
      color_preference: $('colorPreference').value.trim(),
      occasion: $('itemOccasion').value,
      budget_range: $('budgetRange').value,
      timeline: $('timeline').value,
      notes: $('specialNotes').value.trim(),
      contact_name: contactName,
      contact_email: contactEmail,
      contact_phone: contactPhone
    };

    try {
      const { error } = await db.from('custom_order_requests').insert(row);
      if (error) throw error;

      const { error: profileError } = await db.from('customer_profiles').upsert({
        user_id: user.id,
        full_name: contactName,
        phone: contactPhone,
        updated_at: new Date().toISOString()
      }, { onConflict: 'user_id' });

      if (profileError) console.warn('Request saved; customer profile update failed:', profileError.message);

      form.hidden = true;
      const successBox = $('bespokeSuccessBox');
      successBox.classList.add('show');
      successBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
      messageNode.textContent = 'Request sent to the selected maker.';
    } catch (error) {
      messageNode.textContent = error.message || 'Could not send your request. Please try again.';
      messageNode.className = 'account-message is-error';
      button.disabled = false;
    }
  }
});