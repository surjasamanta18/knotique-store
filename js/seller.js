/**
 * Knotique Seller Studio — Supabase Auth, Storage and seller-owned product CRUD.
 */
document.addEventListener('DOMContentLoaded', () => {
  const db = window.knotiqueSupabase;
  if (!db) {
    setMessage('authMessage', 'The seller service could not load. Refresh the page and try again.', 'error');
    return;
  }

  const $ = id => document.getElementById(id);
  let authMode = 'login';
  let currentUser = null;
  let editingProduct = null;
  let sellerProducts = [];

  $('showLoginBtn').addEventListener('click', () => setAuthMode('login'));
  $('showSignupBtn').addEventListener('click', () => setAuthMode('signup'));
  $('authForm').addEventListener('submit', handleAuth);
  $('googleSignInBtn').addEventListener('click', handleGoogleSignIn);
  $('signOutBtn').addEventListener('click', async () => {
    const { error } = await db.auth.signOut();
    if (error) setMessage('productMessage', error.message, 'error');
  });
  $('productForm').addEventListener('submit', saveProduct);
  $('cancelEditBtn').addEventListener('click', resetProductForm);
  $('sellerProductsList').addEventListener('click', handleProductAction);

  db.auth.onAuthStateChange((_event, session) => {
    currentUser = session?.user || null;
    window.setTimeout(() => renderAccountState(), 0);
  });

  db.auth.getSession().then(({ data, error }) => {
    if (error) setMessage('authMessage', error.message, 'error');
    currentUser = data?.session?.user || null;
    renderAccountState();
  });

  function setAuthMode(mode) {
    authMode = mode;
    $('showLoginBtn').classList.toggle('active', mode === 'login');
    $('showSignupBtn').classList.toggle('active', mode === 'signup');
    $('authHeading').textContent = mode === 'login' ? 'Welcome back' : 'Create your seller account';
    $('authDescription').textContent = mode === 'login'
      ? 'Sign in to manage your products.'
      : 'Create an account to start listing your handmade products.';
    $('authSubmitBtn').textContent = mode === 'login' ? 'Sign in' : 'Create seller account';
    $('authPassword').autocomplete = mode === 'login' ? 'current-password' : 'new-password';
    setMessage('authMessage', '');
  }

  async function handleGoogleSignIn() {
    const button = $('googleSignInBtn');
    button.disabled = true;
    button.classList.add('is-loading');
    setMessage('authMessage', 'Connecting to Google…');

    try {
      const { error } = await db.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin + window.location.pathname,
          queryParams: { prompt: 'select_account' }
        }
      });
      if (error) throw error;
      // Supabase redirects the browser to Google when OAuth starts successfully.
    } catch (error) {
      setMessage('authMessage', friendlyError(error), 'error');
      button.disabled = false;
      button.classList.remove('is-loading');
    }
  }

  async function handleAuth(event) {
    event.preventDefault();
    const email = $('authEmail').value.trim();
    const password = $('authPassword').value;
    const button = $('authSubmitBtn');
    button.disabled = true;
    button.textContent = authMode === 'login' ? 'Signing in…' : 'Creating account…';
    setMessage('authMessage', '');

    try {
      if (authMode === 'login') {
        const { error } = await db.auth.signInWithPassword({ email, password });
        if (error) throw error;
        setMessage('authMessage', 'Signed in successfully.', 'success');
      } else {
        const { data, error } = await db.auth.signUp({ email, password, options: { emailRedirectTo: window.location.href } });
        if (error) throw error;
        if (!data.session) {
          setMessage('authMessage', 'Account created. Check your email for the confirmation link, then return here to sign in.', 'success');
        } else {
          setMessage('authMessage', 'Your seller account is ready.', 'success');
        }
      }
    } catch (error) {
      setMessage('authMessage', friendlyError(error), 'error');
    } finally {
      button.disabled = false;
      button.textContent = authMode === 'login' ? 'Sign in' : 'Create seller account';
    }
  }

  async function renderAccountState() {
    $('authPanel').hidden = Boolean(currentUser);
    $('dashboardPanel').hidden = !currentUser;
    if (!currentUser) return;
    $('sellerEmailLabel').textContent = currentUser.email || 'Signed in';
    await loadSellerProducts();
  }

  async function loadSellerProducts() {
    $('sellerProductsList').innerHTML = '<p class="seller-muted">Loading your products…</p>';
    const { data, error } = await db.from('seller_products')
      .select('id,name,price,description,category,image_path,is_published,created_at')
      .eq('seller_id', currentUser.id)
      .order('created_at', { ascending: false });
    if (error) {
      $('sellerProductsList').innerHTML = '<p class="seller-message is-error">Could not load your listings. Please refresh and try again.</p>';
      console.error('Seller product load failed:', error);
      return;
    }
    sellerProducts = data || [];
    renderSellerProducts();
  }

  function renderSellerProducts() {
    $('productCount').textContent = sellerProducts.length + (sellerProducts.length === 1 ? ' product' : ' products');
    if (!sellerProducts.length) {
      $('sellerProductsList').innerHTML = '<div class="seller-empty"><strong>Your studio is ready.</strong><p>Add your first handmade product using the form.</p></div>';
      return;
    }
    $('sellerProductsList').innerHTML = sellerProducts.map(product => {
      const imageUrl = publicImageUrl(product.image_path);
      return `<article class="seller-product-row">
        <img src="${escapeHTML(imageUrl)}" alt="" loading="lazy">
        <div class="seller-product-info">
          <strong>${escapeHTML(product.name)}</strong>
          <small>₹${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(product.price))} · ${escapeHTML(categoryLabel(product.category))}</small>
          <span class="seller-product-status">${product.is_published ? 'Published' : 'Draft'}</span>
        </div>
        <div class="seller-product-actions">
          <button type="button" data-action="edit" data-id="${product.id}">Edit</button>
          <button type="button" data-action="delete" data-id="${product.id}">Delete</button>
        </div>
      </article>`;
    }).join('');
  }

  async function saveProduct(event) {
    event.preventDefault();
    if (!currentUser) return;
    const name = $('productName').value.trim();
    const price = Number($('productPrice').value);
    const description = $('productDescription').value.trim();
    const category = $('productCategory').value;
    const file = $('productImage').files[0];
    const isPublished = $('productPublished').checked;
    const wasEditing = Boolean(editingProduct);

    if (name.length < 2 || name.length > 100) return setMessage('productMessage', 'Product name must be between 2 and 100 characters.', 'error');
    if (!Number.isFinite(price) || price <= 0) return setMessage('productMessage', 'Enter a valid price greater than zero.', 'error');
    if (description.length > 2000) return setMessage('productMessage', 'Description must be 2,000 characters or fewer.', 'error');
    if (file && !['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type)) return setMessage('productMessage', 'Use a JPEG, PNG, WebP or AVIF image.', 'error');
    if (file && file.size > 5 * 1024 * 1024) return setMessage('productMessage', 'Image must be 5 MB or smaller.', 'error');
    if (!editingProduct && !file) return setMessage('productMessage', 'Choose a product photo before publishing.', 'error');

    const button = $('saveProductBtn');
    button.disabled = true;
    button.textContent = 'Saving…';
    setMessage('productMessage', '');
    let uploadedPath = editingProduct?.image_path || null;

    try {
      if (file) {
        const safeName = file.name.toLowerCase().replace(/[^a-z0-9.-]+/g, '-').slice(-80);
        uploadedPath = currentUser.id + '/' + crypto.randomUUID() + '-' + safeName;
        const { error: uploadError } = await db.storage.from('product-images').upload(uploadedPath, file, {
          cacheControl: '3600',
          upsert: false,
          contentType: file.type
        });
        if (uploadError) throw uploadError;
      }

      const payload = {
        seller_id: currentUser.id,
        name,
        price,
        description,
        category,
        image_path: uploadedPath,
        is_published: isPublished,
        updated_at: new Date().toISOString()
      };

      let result;
      if (editingProduct) {
        result = await db.from('seller_products').update(payload).eq('id', editingProduct.id).select().single();
      } else {
        result = await db.from('seller_products').insert(payload).select().single();
      }
      if (result.error) {
        if (file && uploadedPath) await db.storage.from('product-images').remove([uploadedPath]);
        throw result.error;
      }

      if (editingProduct?.image_path && file && editingProduct.image_path !== uploadedPath) {
        await db.storage.from('product-images').remove([editingProduct.image_path]);
      }
      resetProductForm();
      setMessage('productMessage', wasEditing ? 'Product updated.' : 'Product saved.', 'success');
      await loadSellerProducts();
    } catch (error) {
      setMessage('productMessage', friendlyError(error), 'error');
    } finally {
      button.disabled = false;
      button.textContent = wasEditing ? 'Save changes' : 'Publish product';
    }
  }

  async function handleProductAction(event) {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const product = sellerProducts.find(item => item.id === button.dataset.id);
    if (!product) return;
    if (button.dataset.action === 'edit') {
      editingProduct = product;
      $('productFormHeading').textContent = 'Edit product';
      $('productName').value = product.name;
      $('productPrice').value = product.price;
      $('productDescription').value = product.description || '';
      $('productCategory').value = product.category;
      $('productPublished').checked = product.is_published;
      $('imageHelp').textContent = 'Leave the photo empty to keep the current image, or choose a replacement.';
      $('saveProductBtn').textContent = 'Save changes';
      $('cancelEditBtn').hidden = false;
      $('productForm').scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (button.dataset.action === 'delete') {
      if (!window.confirm('Delete "' + product.name + '"? This cannot be undone.')) return;
      button.disabled = true;
      const { error } = await db.from('seller_products').delete().eq('id', product.id);
      if (error) {
        setMessage('productMessage', friendlyError(error), 'error');
        button.disabled = false;
        return;
      }
      await db.storage.from('product-images').remove([product.image_path]);
      sellerProducts = sellerProducts.filter(item => item.id !== product.id);
      renderSellerProducts();
      setMessage('productMessage', 'Product deleted.', 'success');
    }
  }

  function resetProductForm() {
    editingProduct = null;
    $('productForm').reset();
    $('productPublished').checked = true;
    $('productFormHeading').textContent = 'Add a product';
    $('saveProductBtn').textContent = 'Publish product';
    $('cancelEditBtn').hidden = true;
    $('imageHelp').textContent = 'Choose one clear product photo. A photo is required for new products.';
    $('productImage').value = '';
  }

  function publicImageUrl(path) {
    return db.storage.from('product-images').getPublicUrl(path).data.publicUrl;
  }

  function categoryLabel(category) {
    return ({ bows: 'Bows', keychains: 'Keychains', bouquets: 'Bouquets', garlands: 'Garlands', other: 'Other handmade' })[category] || 'Other handmade';
  }

  function friendlyError(error) {
    const message = String(error?.message || 'Something went wrong.');
    if (/invalid login credentials/i.test(message)) return 'Email or password is incorrect.';
    if (/user already registered/i.test(message)) return 'An account with this email already exists. Sign in instead.';
    if (/email not confirmed/i.test(message)) return 'Please confirm your email using the link we sent you.';
    if (/row-level security|permission denied/i.test(message)) return 'This action was blocked by account permissions. Sign out and sign in again.';
    return message;
  }

  function setMessage(id, message, type) {
    const node = $(id);
    if (!node) return;
    node.textContent = message || '';
    node.classList.toggle('is-error', type === 'error');
    node.classList.toggle('is-success', type === 'success');
  }

  function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>'"]/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
    })[char]);
  }
});