document.addEventListener('DOMContentLoaded', () => {
 const db=window.knotiqueSupabase,$=id=>document.getElementById(id);
 const auth=$('customerAuthPanel'),panel=$('customerAccountPanel'),phoneForm=$('customerPhoneForm'),otpForm=$('customerOtpForm'),msg=$('customerAuthMessage');let phone='';
 if(!db){say('Account service unavailable. Refresh and try again.','error');return;}
 phoneForm.addEventListener('submit',send);otpForm.addEventListener('submit',verify);
 $('customerResendOtpBtn').addEventListener('click',send);
 $('customerChangePhoneBtn').addEventListener('click',()=>{otpForm.hidden=true;phoneForm.hidden=false;say('');});
 $('customerSignOutBtn').addEventListener('click',async()=>{const {error}=await db.auth.signOut();if(error)say(error.message,'error');});
 db.auth.onAuthStateChange((_e,s)=>render(s?.user||null));
 db.auth.getSession().then(({data,error})=>{if(error)say(error.message,'error');render(data?.session?.user||null);});
 async function send(e){e?.preventDefault();const b=$('customerSendOtpBtn');b.disabled=true;try{phone=normalize($('customerPhone').value);const {error}=await db.auth.signInWithOtp({phone,options:{shouldCreateUser:true}});if(error)throw error;phoneForm.hidden=true;otpForm.hidden=false;$('customerOtp').focus();say('OTP sent. Check your SMS messages.','success');}catch(x){say(friendly(x),'error');}finally{b.disabled=false;}}
 async function verify(e){e.preventDefault();const b=$('customerVerifyOtpBtn'),token=$('customerOtp').value.trim();if(!/^\d{6}$/.test(token))return say('Enter the 6-digit code.','error');b.disabled=true;try{const {data,error}=await db.auth.verifyOtp({phone,token,type:'sms'});if(error)throw error;if(!data.user)throw new Error('No account returned. Please try again.');await role(data.user.id);render(data.user);say('Customer account ready.','success');}catch(x){say(friendly(x),'error');}finally{b.disabled=false;}}
 async function role(id){const {error}=await db.from('account_roles').insert({user_id:id,role:'customer'});if(error&&error.code!=='23505')throw error;}
 async function render(user){auth.hidden=!!user;panel.hidden=!user;if(user){$('customerEmailLabel').textContent=user.phone||'Phone verified';try{await role(user.id);}catch(_){say('Signed in, but account profile setup failed.','error');}}}
 function normalize(v){let p=v.trim().replace(/[\s()-]/g,'');if(/^\d{10}$/.test(p))p='+91'+p;if(!/^\+[1-9]\d{7,14}$/.test(p))throw new Error('Enter a valid number with country code, e.g. +91 98765 43210.');return p;}
 function friendly(x){const m=String(x?.message||'Something went wrong.');if(/rate limit|too many requests/i.test(m))return 'Too many OTP requests. Please wait before trying again.';if(/sms provider|twilio|messagebird|vonage|textlocal/i.test(m))return 'SMS provider is not configured in Supabase yet.';if(/invalid.*otp|token has expired|otp expired/i.test(m))return 'Incorrect or expired code. Request a new OTP.';return m;}
 function say(v,t){msg.textContent=v||'';msg.classList.toggle('is-error',t==='error');msg.classList.toggle('is-success',t==='success');}
});
