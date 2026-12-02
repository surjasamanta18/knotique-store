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
  let currentUser = null;
  let editingProduct = null;
  let sellerProducts = [];

  let pendingPhone='';
  $('sellerPhoneForm').addEventListener('submit',sendSellerOtp);
  $('sellerOtpForm').addEventListener('submit',verifySellerOtp);
  $('sellerResendOtpBtn').addEventListener('click',sendSellerOtp);
  $('sellerChangePhoneBtn').addEventListener('click',()=>{$('sellerOtpForm').hidden=true;$('sellerPhoneForm').hidden=false;setMessage('authMessage','');});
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

  async function sendSellerOtp(e){
    e?.preventDefault();const b=$('sellerSendOtpBtn');b.disabled=true;
    try{pendingPhone=normalizePhone($('sellerPhone').value);const {error}=await db.auth.signInWithOtp({phone:pendingPhone,options:{shouldCreateUser:true}});if(error)throw error;$('sellerPhoneForm').hidden=true;$('sellerOtpForm').hidden=false;$('sellerOtp').focus();setMessage('authMessage','OTP sent. Check your SMS messages.');}
    catch(x){setMessage('authMessage',friendlyError(x),'error');}finally{b.disabled=false;}
  }
  async function verifySellerOtp(e){
    e.preventDefault();const b=$('sellerVerifyOtpBtn'),token=$('sellerOtp').value.trim();if(!/^\\d{6}$/.test(token))return setMessage('authMessage','Enter the 6-digit code.','error');b.disabled=true;
    try{const {data,error}=await db.auth.verifyOtp({phone:pendingPhone,token,type:'sms'});if(error)throw error;if(!data.user)throw new Error('No account returned. Please try again.');const {error:roleError}=await db.from('account_roles').insert({user_id:data.user.id,role:'seller'});if(roleError&&roleError.code!=='23505')throw roleError;currentUser=data.user;await renderAccountState();setMessage('authMessage','Seller Studio is ready.','success');}
    catch(x){setMessage('authMessage',friendlyError(x),'error');}finally{b.disabled=false;}
  }
  function normalizePhone(v){let p=v.trim().replace(/[\\s()-]/g,'');if(/^\\d{10}$/.test(p))p='+91'+p;if(!/^\\+[1-9]\\d{7,14}$/.test(p))throw new Error('Enter a valid number with country code, e.g. +91 98765 43210.');return p;}
  async function renderAccountState() {
    $('authPanel').hidden = Boolean(currentUser);
    $('dashboardPanel').hidden = !currentUser;
    if (!currentUser) return;
    $('sellerEmailLabel').textContent = currentUser.phone || 'Phone verified';
    const { error: roleError } = await db.from('account_roles').insert({ user_id: currentUser.id, role: 'seller' });
    if (roleError && roleError.code !== '23505') setMessage('authMessage', 'Seller profile setup failed.', 'error');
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
    if (/rate limit|too many requests/i.test(message)) return 'Too many OTP requests. Please wait before trying again.';
    if (/sms provider|twilio|messagebird|vonage|textlocal/i.test(message)) return 'SMS provider is not configured in Supabase yet.';
    if (/invalid.*otp|token has expired|otp expired/i.test(message)) return 'Incorrect or expired code. Request a new OTP.';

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