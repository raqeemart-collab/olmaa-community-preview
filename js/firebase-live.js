import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {getAuth,onAuthStateChanged,createUserWithEmailAndPassword,signInWithEmailAndPassword,signOut,updateProfile} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {getFirestore,collection,doc,getDoc,getDocs,addDoc,setDoc,updateDoc,deleteDoc,query,where,serverTimestamp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';

const firebaseConfig={
 apiKey:'AIzaSyDCOCeSc1V2L4omevZ04ZVmVnU-ynoSWBA',
 authDomain:'olmaa-community.firebaseapp.com',
 projectId:'olmaa-community',
 storageBucket:'olmaa-community.firebasestorage.app',
 messagingSenderId:'436678951929',
 appId:'1:436678951929:web:87ccccd47e74f10c3f3328'
};
const app=initializeApp(firebaseConfig);
const auth=getAuth(app);
const db=getFirestore(app);
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const msg=(el,text,bad=false)=>{if(el){el.textContent=text;el.dataset.state=bad?'error':'success';}};
const page=document.body.dataset.page||location.pathname.split('/').pop().split('.')[0]||'index';
const publicFooter=document.querySelector('.footer .wrap');
if(publicFooter&&!document.querySelector('.admin-entry')){const adminEntry=document.createElement('a');adminEntry.className='admin-entry';adminEntry.href='admin.html';adminEntry.textContent='إدارة المجتمع';adminEntry.setAttribute('aria-label','دخول إدارة المجتمع');publicFooter.append(adminEntry);}
const collectionNames={scientists:'العلماء والمبدعون',articles:'المقالات العلمية',applications:'التطبيقات',initiatives:'المبادرات',events:'الفعاليات',partners:'شركاء المعرفة',socialAccounts:'حسابات التواصل',ads:'الإعلانات',supportRequests:'طلبات الدعم',visionContent:'الرؤية والرسالة',siteSettings:'إعدادات الموقع'};
let currentUser=null;
onAuthStateChanged(auth,user=>{currentUser=user;document.dispatchEvent(new CustomEvent('olmaa-auth',{detail:{user}}));});

async function docs(name,filters=[]){
 let ref=collection(db,name);
 if(filters.length) ref=query(ref,...filters);
 const snap=await getDocs(ref);
 return snap.docs.map(d=>({id:d.id,...d.data()}));
}
function card(title,meta,description,links=''){
 return `<article class="card"><div class="card-body"><span class="card-kicker">${esc(meta||'مجتمع المعرفة')}</span><h3>${esc(title||'')}</h3><p>${esc(description||'')}</p>${links}</div></article>`;
}
function link(label,url){
 if(!url)return '';
 try{const u=new URL(url);if(!['http:','https:'].includes(u.protocol))return '';}catch{return '';}
 return `<a class="text-link" target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(label)} ↗</a>`;
}
function empty(text){return `<div class="empty">${esc(text)}</div>`;}
async function renderList(targetId,name,filters,renderer,noRows){
 const target=$('#'+targetId); if(!target)return;
 target.innerHTML=empty('جارٍ الاتصال بقاعدة البيانات…');
 try{const items=await docs(name,filters||[]);target.innerHTML=items.length?items.map(renderer).join(''):empty(noRows||'لا يوجد محتوى منشور حتى الآن.');}
 catch(e){console.error('Firestore read failed:',name,e);target.innerHTML=empty('تعذر تحميل البيانات. تحقق من إعداد Firestore وقواعد الوصول.');}
}
function bindForm(form,handler){
 form?.addEventListener('submit',async e=>{e.preventDefault();const button=$('button[type="submit"]',form);if(button)button.disabled=true;try{await handler(new FormData(form),form);}catch(err){console.error(err);const feedback=$('[data-feedback]',form)||$('#form-feedback');msg(feedback,friendlyError(err),true);}finally{if(button)button.disabled=false;}});
}
function friendlyError(err){
 if(err?.message==='password-mismatch')return 'كلمتا المرور غير متطابقتين.';
 if(err?.message==='يجب تسجيل الدخول أولًا.')return 'سجّل الدخول أولًا ثم أرسل المشاركة.';
 const code=err?.code||'';
 if(code.includes('auth/email-already-in-use'))return 'هذا البريد مسجل مسبقًا. استخدم تسجيل الدخول.';
 if(code.includes('auth/weak-password'))return 'كلمة المرور ضعيفة؛ استخدم 8 أحرف على الأقل.';
 if(code.includes('auth/invalid-credential')||code.includes('auth/invalid-login-credentials'))return 'البريد أو كلمة المرور غير صحيحة.';
 if(code.includes('auth/operation-not-allowed'))return 'تسجيل البريد وكلمة المرور غير مفعّل بعد في إعدادات Firebase Authentication.';
 if(code.includes('permission-denied'))return 'رفضت قواعد Firestore العملية. راجع قواعد الأمان وصلاحية حسابك.';
 if(code.includes('unavailable')||code.includes('network-request-failed'))return 'تعذر الاتصال بالخدمة. تحقق من الإنترنت وإعدادات Firebase.';
 return 'تعذر إكمال العملية. راجع إعداد Firebase وقواعد Firestore.';
}
function formMessage(formId,text,bad=false){const f=$('#'+formId);msg(f?.querySelector('[data-feedback]'),text,bad);}
bindForm($('#register-form'),async(fd,form)=>{
 const name=String(fd.get('displayName')||'').trim(),email=String(fd.get('email')||'').trim(),password=String(fd.get('password')||''),confirm=String(fd.get('confirmPassword')||'');
 if(password.length<8)throw new Error('auth/weak-password');
 if(password!==confirm)throw new Error('password-mismatch');
 const cred=await createUserWithEmailAndPassword(auth,email,password);
 try{
  await updateProfile(cred.user,{displayName:name});
  await setDoc(doc(db,'users',cred.user.uid),{displayName:name,role:'member',createdAt:serverTimestamp()});
 }catch(err){throw err;}
 form.reset();formMessage('register-form','تم إنشاء العضوية وحفظ ملفك في قاعدة البيانات.');
 setTimeout(()=>location.href='submit-article.html',700);
});
bindForm($('#login-form'),async(fd,form)=>{
 const credential=await signInWithEmailAndPassword(auth,String(fd.get('email')||'').trim(),String(fd.get('password')||''));
 const profile=await getDoc(doc(db,'users',credential.user.uid));
 if(!profile.exists())await setDoc(doc(db,'users',credential.user.uid),{displayName:credential.user.displayName||credential.user.email.split('@')[0],role:'member',createdAt:serverTimestamp()});
 form.reset();formMessage('login-form','تم تسجيل الدخول بنجاح.');
 const next=new URLSearchParams(location.search).get('next');
 setTimeout(()=>location.href=next&&/^(submit-article|submit-app)\.html$/.test(next)?next:'articles.html',400);
});
$('#logout-button')?.addEventListener('click',async()=>{await signOut(auth);location.href='index.html';});
bindForm($('#article-submit-form'),async(fd,form)=>{
 if(!currentUser)throw new Error('يجب تسجيل الدخول أولًا.');
 const data={title:String(fd.get('title')||'').trim(),category:String(fd.get('category')||''),authorName:String(fd.get('authorName')||'').trim(),abstract:String(fd.get('abstract')||'').trim(),content:String(fd.get('content')||'').trim(),authorUid:currentUser.uid,status:'pending',createdAt:serverTimestamp()};
 if(data.content.length<100)throw new Error('المقال يحتاج إلى 100 حرف على الأقل.');
 await addDoc(collection(db,'articles'),data);form.reset();formMessage('article-submit-form','وصل المقال إلى قاعدة البيانات بحالة «قيد المراجعة». لن يظهر للعامة قبل اعتماد الإدارة.');
});
bindForm($('#app-submit-form'),async(fd,form)=>{
 if(!currentUser)throw new Error('يجب تسجيل الدخول أولًا.');
 const data={appName:String(fd.get('appName')||'').trim(),category:String(fd.get('category')||'').trim(),developerName:String(fd.get('developerName')||'').trim(),description:String(fd.get('description')||'').trim(),androidUrl:String(fd.get('androidUrl')||'').trim(),iosUrl:String(fd.get('iosUrl')||'').trim(),webUrl:String(fd.get('webUrl')||'').trim(),websiteUrl:String(fd.get('websiteUrl')||'').trim(),authorUid:currentUser.uid,status:'pending',createdAt:serverTimestamp()};
 await addDoc(collection(db,'applications'),data);form.reset();formMessage('app-submit-form','تم حفظ طلب التطبيق في قاعدة البيانات وأُرسل للمراجعة.');
});
bindForm($('#support-request-form'),async(fd,form)=>{
 const data={organization:String(fd.get('organization')||'').trim(),contactName:String(fd.get('contactName')||'').trim(),email:String(fd.get('email')||'').trim(),phone:String(fd.get('phone')||'').trim(),requestType:String(fd.get('requestType')||''),details:String(fd.get('details')||'').trim(),status:'new',createdAt:serverTimestamp()};
 await addDoc(collection(db,'supportRequests'),data);form.reset();formMessage('support-request-form','تم حفظ طلبكم في قاعدة البيانات بنجاح.');
});

if(page==='articles')renderList('articles-list','articles',[where('status','==','published')],x=>card(x.title,x.category,x.abstract||x.content?.slice(0,180)), 'لا توجد مقالات معتمدة منشورة حتى الآن.');
if(page==='applications'){
 renderList('applications-list','applications',[where('status','==','published')],x=>card(x.appName,x.category,x.description,[link('Android',x.androidUrl),link('iPhone',x.iosUrl),link('نسخة الويب',x.webUrl),link('معلومات التطبيق',x.websiteUrl)].filter(Boolean).join(' · ')),'لا توجد تطبيقات معتمدة منشورة حتى الآن.');
 (async()=>{
  const pairs=[['ramadanAndroidUrl','ramadan-android-link','ramadan-android-status','تنزيل Android'],['ramadanIOSUrl','ramadan-ios-link','ramadan-ios-status','فتح iPhone'],['ramadanWebUrl','ramadan-web-link','ramadan-web-status','فتح الإمساكية']];
  try{
   const snap=await getDoc(doc(db,'siteSettings','main'));
   if(!snap.exists())return;
   const data=snap.data();
   for(const [field,linkId,statusId,label] of pairs){
    const url=data[field],a=$('#'+linkId),status=$('#'+statusId);
    if(!a||!url)continue;
    try{const parsed=new URL(url);if(!['http:','https:'].includes(parsed.protocol))continue;a.href=parsed.href;a.textContent=label;a.hidden=false;if(status)status.textContent='الرابط متاح';}
    catch(e){console.warn('Invalid Ramadan app URL',field);}
   }
  }catch(e){console.error('Ramadan application settings read failed',e);}
 })();
}
if(page==='scientists')renderList('scientists-list','scientists',[where('status','==','published')],x=>card(x.name,x.specialty,x.bio,link('الملف أو الموقع',x.website)),'لا توجد ملفات علماء منشورة حتى الآن.');
if(page==='initiatives')renderList('initiatives-list','initiatives',null,x=>card(x.title,x.statusLabel,x.summary||x.description,link('المزيد',x.url)),'لا توجد مبادرات مضافة حتى الآن.');
if(page==='events')renderList('events-list','events',null,x=>card(x.title,x.date||'فعالية',x.summary||x.description,link('رابط الفعالية',x.url)),'لا توجد فعاليات مضافة حتى الآن.');
if(page==='partners')renderList('partners-list','partners',null,x=>card(x.name,x.level,x.description,link('موقع الشريك',x.website)),'لم تتم إضافة شركاء بعد.');
if(page==='social-media'){
 const target=$('#social-accounts-list');
 if(target)(async()=>{try{let items=await docs('socialAccounts',[where('status','==','active')]);if(!items.some(x=>(x.platform||'').toLowerCase()==='x'))items.unshift({platform:'X',displayName:'علماء ومبدعون معاصرون',handle:'@olmaa1',url:'https://x.com/olmaa1?s=20',description:'الحساب الرسمي للمجتمع'});target.innerHTML=items.length?items.map(x=>card(x.displayName||x.platform,x.handle||x.platform,x.description,link('زيارة الحساب',x.url))).join(''):empty('لا توجد حسابات مضافة.');}catch(e){console.error(e);target.innerHTML=empty('تعذر تحميل حسابات التواصل من قاعدة البيانات.');}})();
}
if(page==='vision'){
 const target=$('#vision-live-content');
 if(target)(async()=>{try{const items=await docs('visionContent',[where('status','==','published')]);const v=items.sort((a,b)=>(b.updatedAt?.seconds||0)-(a.updatedAt?.seconds||0))[0];if(!v){target.innerHTML=empty('لم تُعتمد نصوص الرؤية والرسالة بعد.');return;}target.innerHTML=[['الرؤية',v.visionText],['الرسالة',v.missionText],['الأهداف',v.goalsText],['القيم',v.valuesText],['كلمة المؤسس',v.founderWordText]].filter(x=>x[1]).map(x=>`<section class="vision-slot"><h3>${esc(x[0])}</h3><p>${esc(x[1])}</p></section>`).join('')+(v.founderName? `<p class="muted">${esc(v.founderName)} ${esc(v.founderTitle||'')}</p>`:'');}catch(e){console.error(e);target.innerHTML=empty('تعذر تحميل النص المعتمد.');}})();
}
if(page==='ads-support'){
 const target=$('#active-ads');
 if(target)(async()=>{try{const items=await docs('ads',[where('status','==','active')]);target.innerHTML=items.length?items.map(x=>card(x.title,x.advertiser,x.placement,link('التفاصيل',x.linkUrl))).join(''):empty('لا توجد إعلانات نشطة حاليًا.');}catch(e){console.error(e);target.innerHTML=empty('تعذر تحميل الإعلانات.');}})();
}

const schema={
 scientists:{title:'العلماء والمبدعون',collection:'scientists',fields:[['name','الاسم','text',true],['specialty','التخصص','text',true],['affiliation','الجهة','text',false],['bio','نبذة','textarea',true],['website','الرابط','url',false],['status','الحالة','select',true,['published','draft']]]},
 articles:{title:'المقالات العلمية',collection:'articles',fields:[['title','العنوان','text',true],['authorName','المؤلف','text',true],['category','المجال','text',true],['abstract','الملخص','textarea',true],['content','نص المقال','textarea',true],['status','الحالة','select',true,['pending','published','rejected']]]},
 applications:{title:'التطبيقات',collection:'applications',fields:[['appName','اسم التطبيق','text',true],['developerName','المطور','text',true],['category','المجال','text',true],['description','الوصف','textarea',true],['androidUrl','Android URL','url',false],['iosUrl','iPhone URL','url',false],['webUrl','Web URL','url',false],['websiteUrl','موقع التطبيق','url',false],['status','الحالة','select',true,['pending','published','rejected']]]},
 initiatives:{title:'المبادرات',collection:'initiatives',fields:[['title','العنوان','text',true],['summary','الملخص','textarea',true],['description','التفاصيل','textarea',false],['statusLabel','التصنيف','text',false]]},
 events:{title:'الفعاليات',collection:'events',fields:[['title','العنوان','text',true],['date','التاريخ','date',false],['location','المكان','text',false],['summary','الملخص','textarea',true],['description','التفاصيل','textarea',false]]},
 partners:{title:'شركاء المعرفة',collection:'partners',fields:[['name','الاسم','text',true],['level','مستوى الشراكة','select',true,['الراعي الرئيس','شريك المعرفة','داعم المبادرات']],['description','الوصف','textarea',false],['website','الموقع','url',false],['logoUrl','رابط الشعار','url',false]]},
 socialAccounts:{title:'حسابات التواصل',collection:'socialAccounts',fields:[['platform','المنصة','text',true],['displayName','اسم الحساب','text',true],['handle','المعرّف','text',false],['url','الرابط','url',true],['description','الوصف','textarea',false],['status','الحالة','select',true,['active','hidden']]]},
 ads:{title:'الإعلانات',collection:'ads',fields:[['title','عنوان الإعلان','text',true],['advertiser','المعلن','text',true],['placement','الموضع','text',true],['imageUrl','الصورة','url',false],['linkUrl','الرابط','url',false],['status','الحالة','select',true,['active','paused']]]},
 visionContent:{title:'الرؤية والرسالة والأهداف',collection:'visionContent',fields:[['status','الحالة','select',true,['draft','published']],['visionText','الرؤية','textarea',false],['missionText','الرسالة','textarea',false],['goalsText','الأهداف','textarea',false],['valuesText','القيم','textarea',false],['founderWordText','كلمة المؤسس','textarea',false],['founderName','الاسم بعد الموافقة','text',false],['founderTitle','الصفة بعد الموافقة','text',false]]},
 siteSettings:{title:'إعدادات الموقع',collection:'siteSettings',fields:[['siteTitle','اسم الموقع','text',true],['about','نبذة','textarea',false],['contactEmail','البريد','email',false],['footerText','الفوتر','textarea',false],['announcement','الشريط الإعلاني','text',false],['ramadanAndroidUrl','رابط Android','url',false],['ramadanIOSUrl','رابط iPhone','url',false],['ramadanWebUrl','رابط الويب','url',false]]},
 supportRequests:{title:'طلبات الرعاية والدعم',collection:'supportRequests',fields:[['organization','الجهة','text',true],['contactName','مقدم الطلب','text',true],['email','البريد','email',true],['phone','الجوال','text',true],['requestType','نوع الطلب','text',true],['details','التفاصيل','textarea',true],['status','الحالة','select',true,['new','reviewing','closed']]]}
};
let adminUid=null,active='overview';
function adminLoginView(message=''){
 const p=$('#admin-panel');p.innerHTML=`<section class="page-hero"><p class="eyebrow">صلاحيات محمية</p><h1>دخول الإدارة</h1><p>لا يفتح هذا القسم إلا لحساب يحمل role = admin في users.</p></section><form id="admin-login-form" class="form-card"><label>البريد<input name="email" type="email" required></label><label>كلمة المرور<input name="password" type="password" required></label><button class="btn gold" type="submit">دخول لوحة التحكم</button><p data-feedback class="hint">${esc(message)}</p></form>`;
 $('#admin-login-form')?.addEventListener('submit',async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.currentTarget));try{await signInWithEmailAndPassword(auth,d.email,d.password);await checkAdmin();}catch(err){console.error(err);msg($('[data-feedback]',e.currentTarget),friendlyError(err),true);}});
}
async function checkAdmin(){
 const p=$('#admin-panel');if(!currentUser){adminLoginView();return;}
 try{const u=await getDoc(doc(db,'users',currentUser.uid));if(!u.exists()||u.data().role!=='admin'){await signOut(auth);adminUid=null;adminLoginView('هذا الحساب ليس مخولًا للإدارة.');return;}adminUid=currentUser.uid;$('#admin-user-label')&&($('#admin-user-label').textContent=u.data().displayName||currentUser.email);renderAdmin();}
 catch(e){console.error(e);adminLoginView(friendlyError(e));}
}
function renderAdmin(){
 const p=$('#admin-panel');p.innerHTML=`<section class="page-hero"><p class="eyebrow">لوحة الإدارة</p><h1>إدارة مجتمع علماء ومبدعون</h1><p>اختر قسمًا من القائمة اليمنى؛ ستظهر السجلات وأدوات تعديلها هنا.</p></section><div id="admin-stage"></div>`;
 $$('.admin-nav[data-section]').forEach(b=>b.classList.toggle('active',b.dataset.section===active));
 if(active==='overview')renderStats();else renderAdminSection(active);
}
async function renderStats(){
 const t=$('#admin-stage');t.innerHTML=empty('جارٍ قراءة إحصاءات قواعد البيانات…');
 const names=Object.keys(schema);
 try{const nums=await Promise.all(names.map(async k=>(await getDocs(collection(db,schema[k].collection))).size));t.innerHTML=`<div class="cards">${names.map((k,i)=>`<div class="card"><div class="card-body"><h3>${esc(schema[k].title)}</h3><p style="font:700 26px var(--serif);color:#e4c17d">${nums[i]}</p></div></div>`).join('')}</div>`;}
 catch(e){console.error(e);t.innerHTML=empty('تعذر قراءة الإحصاءات؛ راجع قواعد Firestore.');}
}
async function renderAdminSection(key){
 const s=schema[key],t=$('#admin-stage');if(!s)return;t.innerHTML=`<div class="admin-panel-head"><h2>${esc(s.title)}</h2><button id="admin-add" class="btn gold">إضافة جديد +</button></div><div class="admin-layout"><aside id="admin-records" class="admin-menu">جارٍ تحميل السجلات...</aside><section id="admin-edit" class="panel"><div class="empty">اختر سجلًا أو أضف سجلًا جديدًا.</div></section></div>`;
 $('#admin-add').onclick=()=>renderEditor(key,null,{});
 await loadAdminRecords(key);
}
async function loadAdminRecords(key){
 const s=schema[key],aside=$('#admin-records');if(!aside)return;
 try{
  let rows;
  if(key==='siteSettings'){const d=await getDoc(doc(db,'siteSettings','main'));rows=d.exists()?[{id:'main',...d.data()}]:[];}
  else rows=await docs(s.collection);
  rows.sort((a,b)=>{const rank=x=>x.status==='pending'||x.status==='new'?0:x.status==='published'||x.status==='active'?1:x.status==='rejected'?3:2;return rank(a)-rank(b);});
  aside.innerHTML=rows.length?rows.map(x=>`<button type="button" class="admin-nav" data-id="${esc(x.id)}"><b>${esc(x.title||x.appName||x.name||x.organization||x.displayName||x.platform||'سجل')}</b><small>${esc(x.status||x.level||'')}</small></button>`).join(''):empty('لا توجد سجلات بعد.');
  $$('[data-id]',aside).forEach(b=>b.onclick=()=>renderEditor(key,b.dataset.id,rows.find(x=>x.id===b.dataset.id)));
  if(key==='supportRequests')$$('[data-id]',aside).forEach(b=>b.onclick=()=>renderEditor(key,b.dataset.id,rows.find(x=>x.id===b.dataset.id)));
 }catch(e){console.error(e);aside.innerHTML=empty(friendlyError(e));}
}
function renderEditor(key,id,data){
 const s=schema[key],t=$('#admin-edit');if(!s||!t)return;
 t.innerHTML=`<form id="admin-record-form" class="form-card"><h3>${id?'تعديل':'إضافة'} · ${esc(s.title)}</h3>${s.fields.map(([name,label,type,required,opts])=>{let val=data[name]??'';if(type==='textarea')return `<label>${esc(label)}<textarea name="${name}" rows="4" ${required?'required':''}>${esc(val)}</textarea></label>`;if(type==='select')return `<label>${esc(label)}<select name="${name}" ${required?'required':''}>${opts.map(o=>`<option value="${esc(o)}" ${val===o?'selected':''}>${esc(o)}</option>`).join('')}</select></label>`;return `<label>${esc(label)}<input name="${name}" type="${type}" value="${esc(val)}" ${required?'required':''}></label>`;}).join('')}<button class="btn gold" type="submit">حفظ</button><button class="btn outline" type="button" id="admin-delete" ${id?'':'hidden'}>حذف</button><p data-feedback class="hint"></p></form>`;
 $('#admin-record-form').onsubmit=async e=>{e.preventDefault();const values=Object.fromEntries(new FormData(e.currentTarget));values.updatedAt=serverTimestamp();try{if(key==='siteSettings')await setDoc(doc(db,'siteSettings','main'),{...values,publicStatus:'published',updatedAt:serverTimestamp()},{merge:true});else if(id)await updateDoc(doc(db,s.collection,id),values);else{if(key==='articles'||key==='applications'){values.status=values.status||'pending';}await addDoc(collection(db,s.collection),{...values,createdAt:serverTimestamp()});}msg($('[data-feedback]',e.currentTarget),'تم حفظ السجل في '+s.collection);await loadAdminRecords(key);}catch(err){console.error(err);msg($('[data-feedback]',e.currentTarget),friendlyError(err),true);}};
 $('#admin-delete')?.addEventListener('click',async()=>{if(!confirm('تأكيد حذف السجل نهائيًا؟'))return;try{if(key==='siteSettings')await deleteDoc(doc(db,'siteSettings','main'));else await deleteDoc(doc(db,s.collection,id));await loadAdminRecords(key);t.innerHTML=empty('تم حذف السجل.');}catch(e){console.error(e);alert(friendlyError(e));}});
}
if(page==='admin'){
 $('#admin-logout')?.addEventListener('click',()=>signOut(auth));
 $$('.admin-nav[data-section]').forEach(b=>b.addEventListener('click',()=>{active=b.dataset.section;renderAdmin();}));
 document.addEventListener('olmaa-auth',e=>{currentUser=e.detail.user;checkAdmin();});
 if(currentUser)checkAdmin();else adminLoginView();
}
