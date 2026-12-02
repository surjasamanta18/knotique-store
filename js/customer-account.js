document.addEventListener('DOMContentLoaded', () => {
 const db=window.knotiqueSupabase,$=id=>document.getElementById(id);
 const auth=$('customerAuthPanel'),panel=$('customerAccountPanel'),emailForm=$('customerEmailForm'),otpForm=$('customerOtpForm'),msg=$('customerAuthMessage');let email='';
 if(!db){say('Account service unavailable. Refresh and try again.','error');return;}
 emailForm.addEventListener('submit',send);otpForm.addEventListener('submit',verify);
 $('customerResendOtpBtn').addEventListener('click',send);
 $('customerChangeEmailBtn').addEventListener('click',()=>{otpForm.hidden=true;emailForm.hidden=false;say('');});
 $('customerSignOutBtn').addEventListener('click',async()=>{const {error}=await db.auth.signOut();if(error)say(error.message,'error');});
 db.auth.onAuthStateChange((_e,s)=>render(s?.user||null));
 db.auth.getSession().then(({data,error})=>{if(error)say(error.message,'error');render(data?.session?.user||null);});
 async function send(e){e?.preventDefault();const b=$('customerSendOtpBtn');b.disabled=true;try{email=normalizeEmail($('customerEmail').value);const {error}=await db.auth.signInWithOtp({email,options:{shouldCreateUser:true}});if(error)throw error;emailForm.hidden=true;otpForm.hidden=false;$('customerOtp').focus();say('Code sent. Check your email inbox and spam folder.','success');}catch(x){say(friendly(x),'error');}finally{b.disabled=false;}}
 async function verify(e){e.preventDefault();const b=$('customerVerifyOtpBtn'),token=$('customerOtp').value.trim();if(!/^\d{6}$/.test(token))return say('Enter the 6-digit code.','error');b.disabled=true;try{const {data,error}=await db.auth.verifyOtp({email,token,type:'email'});if(error)throw error;if(!data.user)throw new Error('No account returned. Please try again.');await role(data.user.id);render(data.user);say('Customer account ready.','success');}catch(x){say(friendly(x),'error');}finally{b.disabled=false;}}
 async function role(id){const {error}=await db.from('account_roles').insert({user_id:id,role:'customer'});if(error&&error.code!=='23505')throw error;}
 async function render(user){auth.hidden=!!user;panel.hidden=!user;if(user){$('customerEmailLabel').textContent=user.email||'Email verified';try{await role(user.id);}catch(_){say('Signed in, but account profile setup failed.','error');}}}
 function normalizeEmail(v){const e=v.trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))throw new Error('Enter a valid email address.');return e;}
 function friendly(x){const m=String(x?.message||'Something went wrong.');if(/rate limit|too many requests/i.test(m))return 'Too many OTP requests. Please wait before trying again.';if(/email rate limit|smtp|email provider|sending email/i.test(m))return 'Email delivery is not configured for public signups yet. Supabase may only send test emails to authorised team addresses until SMTP is configured.';if(/invalid.*otp|token has expired|otp expired/i.test(m))return 'Incorrect or expired code. Request a new OTP.';return m;}
 function say(v,t){msg.textContent=v||'';msg.classList.toggle('is-error',t==='error');msg.classList.toggle('is-success',t==='success');}
});