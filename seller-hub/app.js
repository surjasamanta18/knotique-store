(() => {
  const SUPABASE_URL = 'https://ojifpxhukjfcpabtmskx.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_ZaRE8R_pSPbidjR0dVlAow_qU96KFw1';
  const db = window.supabase?.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
  const $ = id => document.getElementById(id);
  const state = { user:null, products:[], orders:[], requests:[], view:'overview', toastTimer:null };
  const statusLabels = {pending:'Pending',accepted:'Accepted',processing:'In progress',shipped:'Shipped',completed:'Completed',cancelled:'Cancelled',new:'New',reviewing:'Reviewing',quoted:'Quoted',declined:'Declined'};
  const orderStatuses = ['pending','accepted','processing','shipped','completed','cancelled'];
  const requestStatuses = ['new','reviewing','quoted','accepted','declined','completed'];
  if (!db) { $('authMessage').textContent = 'The account service did not load. Please refresh.'; return; }

  $('loginForm').addEventListener('submit', signIn);
  $('googleButton').addEventListener('click', googleSignIn);
  $('signOutButton').addEventListener('click', async () => { await db.auth.signOut(); });
  $('unauthorizedSignOut').addEventListener('click', async () => { await db.auth.signOut(); });
  document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => showView(b.dataset.view)));
  document.querySelectorAll('[data-jump]').forEach(b => b.addEventListener('click', () => showView(b.dataset.jump)));
  $('addProductButton').addEventListener('click', () => openProductForm());
  $('closeProductForm').addEventListener('click', closeProductForm);
  $('cancelProduct').addEventListener('click', closeProductForm);
  $('productForm').addEventListener('submit', saveProduct);
  $('studioForm').addEventListener('submit', saveStudio);
  $('refreshOrders').addEventListener('click', loadOrders);
  $('refreshRequests').addEventListener('click', loadRequests);

  db.auth.onAuthStateChange((_event, session) => {
    if (session?.user) { state.user = session.user; void boot(); }
    else { state.user = null; $('appShell').hidden = true; $('authShell').hidden = false; $('loginForm').hidden = false; $('googleButton').hidden = false; $('unauthorizedSignOut').hidden = true; authMessage(''); }
  });
  db.auth.getSession().then(({data,error}) => {
    if (error) return authMessage(error.message,true);
    if (data.session?.user) { state.user = data.session.user; void boot(); }
  });

  async function signIn(e) {
    e.preventDefault(); const button=$('loginButton'); button.disabled=true; authMessage('Signing in…');
    try { const {data,error}=await db.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value}); if(error) throw error; state.user=data.user; await boot(); }
    catch(err) { authMessage(err.message,true); }
    finally { button.disabled=false; }
  }
  async function googleSignIn() {
    $('googleButton').disabled=true; authMessage('Opening Google sign-in…');
    sessionStorage.setItem('knotique_seller_hub_return','1');
    const {error}=await db.auth.signInWithOAuth({provider:'google',options:{redirectTo:new URL('../pages/account.html',location.href).toString(),queryParams:{prompt:'select_account'}}});
    if(error) { sessionStorage.removeItem('knotique_seller_hub_return'); authMessage(error.message,true); $('googleButton').disabled=false; }
  }
  function authMessage(message,error=false) { const el=$('authMessage'); el.textContent=message||''; el.classList.toggle('error',!!error); }

  async function boot() {
    if (!state.user) return;
    $('authShell').hidden=true; $('appShell').hidden=false;
    try {
      const {data:role,error}=await db.from('account_roles').select('role').eq('user_id',state.user.id).eq('role','seller').maybeSingle();
      if(error) throw error;
      if(!role) { $('appShell').hidden=true; $('authShell').hidden=false; $('loginForm').hidden=true; $('googleButton').hidden=true; $('unauthorizedSignOut').hidden=false; authMessage('This account does not have seller access yet. Sign out and use your existing approved seller account, or contact the Knotique team.',true); return; }
      $('loginForm').hidden=false; $('googleButton').hidden=false; $('unauthorizedSignOut').hidden=true;
      const fallback=state.user.user_metadata?.full_name||state.user.user_metadata?.name||state.user.email?.split('@')[0]||'Maker';
      const {data:profile,error:profileError}=await db.from('seller_profiles').select('*').eq('seller_id',state.user.id).maybeSingle();
      if(profileError) throw profileError;
      if(!profile) {
        const {error:insertError}=await db.from('seller_profiles').insert({seller_id:state.user.id,display_name:fallback});
        if(insertError && insertError.code!=='23505') throw insertError;
      }
      const {data:currentProfile,error:currentError}=await db.from('seller_profiles').select('*').eq('seller_id',state.user.id).single();
      if(currentError) throw currentError;
      fillProfile(currentProfile);
      await Promise.all([loadProducts(),loadOrders(),loadRequests()]);
      const name=currentProfile.display_name||fallback;
      $('welcomeName').textContent=name; $('sideSellerName').textContent=name; $('overviewStudioName').textContent=name;
      $('avatarInitial').textContent=name.charAt(0).toUpperCase(); $('topAvatar').textContent=name.charAt(0).toUpperCase();
    } catch(err) { toast('Could not load seller data: '+err.message); }
  }

  function showView(name) {
    state.view=name;
    document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.id==='view-'+name));
    document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===name));
    const titles={overview:'Overview',products:'My products',orders:'Orders',requests:'Custom requests',studio:'Studio profile'};
    $('pageTitle').textContent=titles[name]||'Seller Hub';
    if(name==='orders') void loadOrders();
    if(name==='requests') void loadRequests();
    if(name==='products') void loadProducts();
  }
  function fillProfile(p) { $('studioName').value=p.display_name||''; $('studioBio').value=p.bio||''; $('overviewStudioName').textContent=p.display_name||'Your studio'; $('overviewBio').textContent=p.bio||'Add a short introduction so customers can get to know the maker behind the work.'; }
  async function saveStudio(e) {
    e.preventDefault(); const b=$('saveStudio'); b.disabled=true; notice('studioMessage','Saving…');
    try {
      const row={seller_id:state.user.id,display_name:$('studioName').value.trim(),bio:$('studioBio').value.trim(),updated_at:new Date().toISOString()};
      const {error}=await db.from('seller_profiles').upsert(row,{onConflict:'seller_id'}); if(error) throw error;
      fillProfile(row); $('welcomeName').textContent=row.display_name; $('sideSellerName').textContent=row.display_name;
      $('avatarInitial').textContent=row.display_name.charAt(0).toUpperCase(); $('topAvatar').textContent=row.display_name.charAt(0).toUpperCase();
      notice('studioMessage','Studio profile saved.'); toast('Studio profile updated.');
    } catch(err) { notice('studioMessage',err.message,true); }
    finally { b.disabled=false; }
  }

  async function loadProducts() {
    const grid=$('productGrid'); grid.textContent='Loading your products…';
    const {data,error}=await db.from('seller_products').select('id,name,price,description,category,image_path,is_published,created_at').eq('seller_id',state.user.id).order('created_at',{ascending:false});
    if(error) { grid.textContent='Could not load products: '+error.message; return; }
    state.products=data||[]; $('statProducts').textContent=state.products.filter(p=>p.is_published).length;
    grid.replaceChildren();
    if(!state.products.length) { grid.append(empty('Your product shelf is waiting. Add your first handmade product to get started.')); return; }
    state.products.forEach(p=>{
      const card=document.createElement('article'); card.className='product-card';
      const media=document.createElement('div'); media.className='product-image';
      const url=publicImage(p.image_path);
      if(url) { const img=document.createElement('img'); img.src=url; img.alt=p.name; img.loading='lazy'; media.append(img); }
      else { const mark=document.createElement('span'); mark.className='product-placeholder'; mark.textContent='✳'; media.append(mark); }
      const info=document.createElement('div'); info.className='product-info';
      const title=document.createElement('h3'); title.textContent=p.name;
      const price=document.createElement('div'); price.className='product-price'; price.textContent=money(p.price);
      const meta=document.createElement('div'); meta.className='product-meta';
      const pill=document.createElement('span'); pill.className='pill'+(p.is_published?'':' off'); pill.textContent=p.is_published?'Published':'Hidden';
      const actions=document.createElement('div'); actions.className='card-actions';
      const edit=document.createElement('button'); edit.className='mini-button'; edit.textContent='Edit'; edit.addEventListener('click',()=>openProductForm(p));
      const remove=document.createElement('button'); remove.className='mini-button danger'; remove.textContent='Delete'; remove.addEventListener('click',()=>deleteProduct(p));
      actions.append(edit,remove); meta.append(pill,actions); info.append(title,price,meta); card.append(media,info); grid.append(card);
    });
  }
  function openProductForm(p=null) {
    $('productForm').reset(); $('productId').value=p?.id||''; $('productFormTitle').textContent=p?'Edit product':'Add a product';
    $('productName').value=p?.name||''; $('productPrice').value=p?.price||''; $('productCategory').value=p?.category||'other';
    $('productDescription').value=p?.description||''; $('productPublished').checked=p?.is_published??true;
    $('productFormPanel').hidden=false; $('productFormPanel').scrollIntoView({behavior:'smooth',block:'start'});
    notice('productMessage','');
  }
  function closeProductForm() { $('productFormPanel').hidden=true; $('productForm').reset(); $('productId').value=''; }
  async function saveProduct(e) {
    e.preventDefault(); const b=$('saveProduct'); b.disabled=true; notice('productMessage','Saving product…');
    try {
      const id=$('productId').value; const old=state.products.find(p=>p.id===id);
      let imagePath=old?.image_path||'';
      const file=$('productImage').files[0];
      if(file) {
        if(file.size>5*1024*1024) throw new Error('Choose an image smaller than 5 MB.');
        if(!['image/jpeg','image/png','image/webp','image/avif'].includes(file.type)) throw new Error('Use a JPG, PNG, WebP or AVIF image.');
        const ext=({ 'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/avif':'avif' })[file.type];
        const path=state.user.id+'/'+crypto.randomUUID()+'.'+ext;
        const {error:uploadError}=await db.storage.from('product-images').upload(path,file,{contentType:file.type,upsert:false});
        if(uploadError) throw uploadError; imagePath=path;
      }
      if(!imagePath) throw new Error('Please add a product photo.');
      const row={seller_id:state.user.id,name:$('productName').value.trim(),price:Number($('productPrice').value),description:$('productDescription').value.trim(),category:$('productCategory').value,image_path:imagePath,is_published:$('productPublished').checked,updated_at:new Date().toISOString()};
      const result=id?await db.from('seller_products').update(row).eq('id',id).eq('seller_id',state.user.id):await db.from('seller_products').insert(row);
      if(result.error) throw result.error;
      if(file && old?.image_path && old.image_path!==imagePath) await db.storage.from('product-images').remove([old.image_path]);
      closeProductForm(); await loadProducts(); toast(id?'Product updated.':'Product added to your catalogue.');
    } catch(err) { notice('productMessage',err.message,true); }
    finally { b.disabled=false; }
  }
  async function deleteProduct(p) {
    if(!confirm('Delete “'+p.name+'” from your catalogue? This cannot be undone.')) return;
    const {error}=await db.from('seller_products').delete().eq('id',p.id).eq('seller_id',state.user.id);
    if(error) { toast('Could not delete product: '+error.message); return; }
    if(p.image_path) await db.storage.from('product-images').remove([p.image_path]);
    await loadProducts(); toast('Product deleted.');
  }
  function publicImage(path) {
    if(!path) return '';
    if(/^https?:\/\//i.test(path)) return path;
    return db.storage.from('product-images').getPublicUrl(path).data.publicUrl;
  }

  async function loadOrders() {
    const box=$('ordersList'); box.textContent='Loading orders…';
    const {data:items,error}=await db.from('order_items').select('id,order_id,product_id,product_name,unit_price,quantity,variant_label,status,image_url,created_at').eq('seller_id',state.user.id).order('created_at',{ascending:false});
    if(error) { box.textContent='Could not load orders: '+error.message; return; }
    const ids=[...new Set((items||[]).map(i=>i.order_id))];
    let orders=[];
    if(ids.length) { const r=await db.from('orders').select('id,order_number,customer_id,status,subtotal,shipping_address,payment_method,payment_status,customer_note,created_at').in('id',ids).order('created_at',{ascending:false}); if(r.error) { box.textContent='Order details unavailable: '+r.error.message; return; } orders=r.data||[]; }
    state.orders=orders.map(o=>({...o,items:items.filter(i=>i.order_id===o.id)}));
    $('orderNavCount').textContent=state.orders.filter(o=>!['completed','cancelled'].includes(o.status)).length;
    $('statOrders').textContent=state.orders.filter(o=>!['completed','cancelled'].includes(o.status)).length;
    box.replaceChildren();
    if(!state.orders.length) { box.append(empty('No orders for your products yet. When a customer checks out, the order will appear here.')); return; }
    state.orders.forEach(renderOrder);
  }
  function renderOrder(o) {
    const card=document.createElement('article'); card.className='order-card';
    const head=document.createElement('div'); head.className='record-head';
    const left=document.createElement('div'); const title=document.createElement('h3'); title.textContent=o.order_number||'Knotique order';
    const sub=document.createElement('div'); sub.className='record-sub'; sub.textContent=new Date(o.created_at).toLocaleString('en-IN');
    left.append(title,sub); const pill=document.createElement('span'); pill.className='pill'; pill.textContent=statusLabels[o.status]||o.status; head.append(left,pill);
    const grid=document.createElement('div'); grid.className='record-grid';
    const customer=document.createElement('p'); customer.innerHTML='<strong>Deliver to</strong>';
    const a=o.shipping_address||{}; customer.append(document.createTextNode([a.full_name,a.phone,a.address_line1,a.address_line2,a.city,a.state,a.postal_code].filter(Boolean).join(' · ')||'No delivery details'));
    const payment=document.createElement('p'); payment.innerHTML='<strong>Payment arrangement</strong>';
    payment.append(document.createTextNode((o.payment_method==='cash_on_delivery'?'Cash on delivery requested':'Arrange payment with seller')+' · '+(o.payment_status||'pending')));
    grid.append(customer,payment);
    const ul=document.createElement('ul'); ul.className='record-items';
    o.items.forEach(i=>{const li=document.createElement('li'); li.textContent=i.product_name+' × '+i.quantity+' · '+money(Number(i.unit_price)*Number(i.quantity))+' · '+(i.variant_label||'Standard'); ul.append(li);});
    const note=document.createElement('p'); note.className='record-sub'; note.textContent=o.customer_note?'Customer note: '+o.customer_note:'';
    const row=document.createElement('div'); row.className='status-row'; const label=document.createElement('small'); label.textContent='Update item status:';
    const select=document.createElement('select'); orderStatuses.forEach(s=>{const opt=document.createElement('option'); opt.value=s; opt.textContent=statusLabels[s]; select.append(opt);});
    select.value=o.items.length===1?o.items[0].status:'pending';
    const save=document.createElement('button'); save.className='mini-button'; save.textContent='Save status'; save.addEventListener('click',async()=>{save.disabled=true;try{const {error}=await db.from('order_items').update({status:select.value}).eq('order_id',o.id).eq('seller_id',state.user.id);if(error)throw error;await loadOrders();toast('Order status updated.');}catch(err){toast(err.message);}finally{save.disabled=false;}});
    row.append(label,select,save); card.append(head,grid,ul); if(o.customer_note)card.append(note); card.append(row); $('ordersList').append(card);
  }

  async function loadRequests() {
    const box=$('requestsList'); box.textContent='Loading custom requests…';
    const {data,error}=await db.from('custom_order_requests').select('id,customer_id,contact_name,contact_email,item_category,dimensions,color_preference,occasion,budget_range,timeline,notes,contact_phone,status,created_at').eq('seller_id',state.user.id).order('created_at',{ascending:false});
    if(error) { box.textContent='Could not load custom requests: '+error.message; return; }
    state.requests=data||[]; $('requestNavCount').textContent=state.requests.filter(r=>['new','reviewing','quoted'].includes(r.status)).length;
    $('statRequests').textContent=state.requests.filter(r=>['new','reviewing'].includes(r.status)).length;
    box.replaceChildren();
    if(!state.requests.length) { box.append(empty('No custom requests yet. Customers can choose your studio when they send a bespoke request.')); return; }
    state.requests.forEach(r=>{
      const card=document.createElement('article'); card.className='request-card';
      const head=document.createElement('div'); head.className='record-head'; const left=document.createElement('div');
      const title=document.createElement('h3'); title.textContent=r.item_category; const sub=document.createElement('div'); sub.className='record-sub'; sub.textContent=new Date(r.created_at).toLocaleString('en-IN'); left.append(title,sub);
      const pill=document.createElement('span'); pill.className='pill'; pill.textContent=statusLabels[r.status]||r.status; head.append(left,pill);
      const grid=document.createElement('div'); grid.className='record-grid';
      grid.append(infoBlock('Preferences',[r.dimensions,r.color_preference,r.occasion].filter(Boolean).join(' · ')||'Not specified'),infoBlock('Budget & timing',[r.budget_range,r.timeline].filter(Boolean).join(' · ')||'Not specified'),infoBlock('Customer contact',[r.contact_name,r.contact_email,r.contact_phone].filter(Boolean).join(' · ')||'Not provided'),infoBlock('Notes',r.notes||'No additional notes'));
      const row=document.createElement('div'); row.className='status-row'; const label=document.createElement('small'); label.textContent='Request status:';
      const select=document.createElement('select'); requestStatuses.forEach(s=>{const o=document.createElement('option');o.value=s;o.textContent=statusLabels[s]||s;select.append(o);});select.value=r.status;
      const save=document.createElement('button');save.className='mini-button';save.textContent='Save status';save.addEventListener('click',async()=>{save.disabled=true;try{const {error}=await db.from('custom_order_requests').update({status:select.value,updated_at:new Date().toISOString()}).eq('id',r.id).eq('seller_id',state.user.id);if(error)throw error;await loadRequests();toast('Custom request updated.');}catch(err){toast(err.message);}finally{save.disabled=false;}});
      row.append(label,select,save);card.append(head,grid,row);box.append(card);
    });
  }
  function infoBlock(label,value){const p=document.createElement('p');const strong=document.createElement('strong');strong.textContent=label;p.append(strong,document.createTextNode(value));return p;}
  function empty(message){const d=document.createElement('div');d.className='empty-state';d.textContent=message;return d;}
  function money(value){return '₹'+new Intl.NumberFormat('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2}).format(Number(value)||0);}
  function notice(id,message,error=false){const el=$(id);el.textContent=message;el.classList.toggle('error',!!error);}
  function toast(message){const el=$('toast');el.textContent=message;el.classList.add('show');clearTimeout(state.toastTimer);state.toastTimer=setTimeout(()=>el.classList.remove('show'),2800);}
})();