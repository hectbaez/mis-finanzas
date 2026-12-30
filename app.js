{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
/* id, nombre, tipo (e esencial, f flexible, k no se recorta), % orientativo del ingreso, consejo */
const CATS=[
['viv','Vivienda','e',30,'Negocia la renta al renovar o comparte gastos.'],
['super','Supermercado','e',15,'Compra con lista, una vez por semana, y cambia a marcas propias.'],
['serv','Luz, agua, internet y teléfono','e',8,'Compara planes y pide a tu proveedor una tarifa menor.'],
['trans','Transporte','e',12,'Junta trayectos y compara transporte público contra apps y gasolina.'],
['salud','Salud','k',0,''],['edu','Educación','k',0,''],
['fam','Familia y mascotas','e',8,'Compra al por mayor lo que usas siempre.'],
['rest','Restaurantes y delivery','f',5,'Fija un número de salidas por semana y cocina para dos días.'],
['subs','Suscripciones','f',2,'Cancela las que no usaste este mes y rota las de video.'],
['ropa','Compras y ropa','f',4,'Espera 48 horas antes de cada compra que no sea urgente.'],
['ocio','Entretenimiento','f',4,'Alterna planes pagados con planes gratis.'],
['viaje','Viajes','f',4,'Aplázalo hasta cerrar la deuda más cara.'],
['otros','Otros','f',4,'Anota en qué se va; lo que no tiene nombre es lo primero que sobra.']];
const ICO={viv:'M4 11l8-7 8 7v9H4zM10 20v-6h4v6',super:'M3 5h3l2 11h10l2-8H7M9 20h.01M17 20h.01',serv:'M13 3L5 14h6l-1 7 8-11h-6z',trans:'M5 16V9l2-4h10l2 4v7zM5 11h14M7 16v3M17 16v3',salud:'M12 20S4 15 4 9a4 4 0 018-1 4 4 0 018 1c0 6-8 11-8 11z',edu:'M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5',fam:'M9 11a3 3 0 100-6 3 3 0 000 6zM3 20c0-4 3-6 6-6s6 2 6 6M17 12a2.500 2.500 0 100-5M18 15c2 1 3 3 3 5',rest:'M7 3v18M4 3v5a3 3 0 006 0V3M17 21v-8c-3 0-3-8 0-10z',subs:'M4 5h16v11H4zM9 20h6M11 8l3 2.500-3 2.500z',ropa:'M6 8h12l1 12H5zM9 8a3 3 0 016 0',ocio:'M4 7h16v3a2 2 0 000 4v3H4v-3a2 2 0 000-4zM14 7v10',viaje:'M3 13l18-8-6 15-3-6z',otros:'M6 12h.01M12 12h.01M18 12h.01',in:'M12 4v15m0 0l-6-6m6 6l6-6',deuda:'M3 6h18v12H3zM3 10h18M7 15h3',loan:'M4 9l8-5 8 5zM6 9v8M10 9v8M14 9v8M18 9v8M4 20h16'};
const ic=c=>`<span class="ic"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICO[c]||ICO.otros}"/></svg></span>`;
const CAT=Object.fromEntries(CATS.map(c=>[c[0],c])),cname=c=>c==='deuda'?'Pago de deudas':CAT[c]?.[1]||'Otros';
const CUR={USD:'es-US',MXN:'es-MX',DOP:'es-DO',COP:'es-CO',EUR:'es-ES',PEN:'es-PE',CLP:'es-CL',ARS:'es-AR',GTQ:'es-GT',HNL:'es-HN',CRC:'es-CR',NIO:'es-NI',BOB:'es-BO',UYU:'es-UY',PYG:'es-PY',BRL:'pt-BR',VES:'es-VE'};
let S={movs:{},debts:{},fijos:{},cfg:{}},demo=false,ready=false,tab='resumen',edit=null,sel='';
const vals=k=>Object.entries(S[k]).map(([id,o])=>({...o,id})),sum=(a,f)=>a.reduce((t,x)=>t+f(x),0);
const pad=n=>String(n).padStart(2,'0'),today=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())},cur=()=>today().slice(0,7);
const addM=(m,n)=>{const d=new Date(+m.slice(0,4),+m.slice(5)-1+n,1);return d.getFullYear()+'-'+pad(d.getMonth()+1)};
const mname=(m,s)=>new Date(+m.slice(0,4),+m.slice(5)-1,1).toLocaleDateString('es',s?{month:'short'}:{month:'long',year:'numeric'});
const mon=()=>CUR[S.cfg.cur]?S.cfg.cur:'USD',r2=n=>Math.round(n*100)/100;
const fmt=(n,d,c=mon())=>{d??=Math.abs(n)<100&&n%1?2:0;return new Intl.NumberFormat(CUR[mon()],{style:'currency',currency:c,currencyDisplay:'symbol',minimumFractionDigits:d,maximumFractionDigits:d}).format(Math.abs(n)<.005?0:n)};
/* Monedas. Los movimientos y cálculos van en la moneda principal; cada deuda guarda la suya en d.cur.
   cfg.tc[X] = cuánto vale 1 X en la moneda principal. 0 = falta la tasa. */
const tc=c=>!c||c===mon()?1:S.cfg.tc?.[c]||0,dcur=d=>d?.cur||mon();
const conTasa=()=>[mon(),...Object.keys(S.cfg.tc||{}).filter(c=>c!==mon()&&tc(c)>0)];
const hermanas=d=>d?.grp?vals('debts').filter(x=>x.grp===d.grp):[d],cabeza=d=>hermanas(d)[0]||d;
const nom=d=>!d?'deuda':d.name+(dcur(d)!==mon()||hermanas(d).length>1?' en '+dcur(d):'');
const enMoneda=(id,c)=>{const d=S.debts[id];return d&&dcur(d)!==c?hermanas({...d,id}).find(x=>dcur(x)===c)?.id||id:id};
const aDeuda=(v,c,d)=>r2(c===dcur(d)?v:v*tc(c)/(tc(dcur(d))||1));
/* deudas llevadas a la moneda principal, para comparar y planificar; t = tasa, nbal = saldo en su moneda */
const deudas=()=>vals('debts').filter(d=>tc(d.cur)).map(d=>{const t=tc(d.cur);return{...d,t,nbal:d.bal,bal:d.bal*t,min:d.min*t}});
/* Historial de tasas de una deuda: d.rh=[{f:'aaaa-mm-dd',r:tasa anual,m:cuota}], ordenado por fecha; f:'' es la inicial.
   La cuota solo se guarda en préstamos: en tarjetas el mínimo cambia cada mes. d.rate y d.min son siempre los vigentes. */
const pct=v=>(+(+v).toFixed(2))+'%',histo=d=>d.rh?.length?d.rh:[{f:'',r:+d.rate,...(d.type==='loan'&&{m:+d.min})}];
const ponTasa=(h,e)=>[...h.filter(x=>x.f!==e.f),e].sort((x,y)=>x.f<y.f?-1:1).slice(-200);
const conTasas=(d,h)=>{const u=h.at(-1);return{...d,rate:u.r,...(d.type==='loan'&&u.m!=null&&{min:u.m}),rh:h}};
// al editar la deuda completa: si cambió la tasa (o la cuota del préstamo), queda anotado con fecha de hoy
function guardaTasa(old,o){if(!old||dcur(old)!==dcur(o)||old.type!==o.type)return o;const l=o.type==='loan';if(+old.rate===o.rate&&(!l||+old.min===o.min))return old.rh?{...o,rh:old.rh}:o;
  return{...o,rh:ponTasa(histo(old),{f:today(),r:o.rate,...(l&&{m:o.min})})}}
const fdia=x=>x?(+x.slice(8))+' '+mname(x.slice(0,7),1)+' '+x.slice(0,4):'';
const dinero=(v,c)=>c===mon()?{amt:r2(v)}:{amt:r2(v*tc(c)),mo:c,ao:v};
const dur=n=>n<12?n+(n===1?' mes':' meses'):Math.floor(n/12)+(n<24?' año':' años')+(n%12?' y '+n%12+(n%12===1?' mes':' meses'):'');
const num=i=>{const v=parseFloat($(i).value);return isFinite(v)?v:0};
const lastDay=m=>new Date(+m.slice(0,4),+m.slice(5),0).getDate();

/* ---- cálculos ---- */
// ds: [{id,b,rate,min,paid}]; estrategia a = tasa, b = saldo; roll=false: solo mínimos
function sim(ds,extra,extra0,st,roll){
  const a=ds.map(d=>({...d})),out={int:0,rows:[],bal:[sum(a,d=>d.b)],end:{},months:null},pool=sum(a,d=>d.min);
  for(let m=0;m<600&&a.some(d=>d.b>.005);m++){
    const pay={};let left=pool+(m?extra:extra0);
    for(const d of a){if(d.b<=.005)continue;const i=d.b*d.rate/1200;d.b+=i;out.int+=i;
      const p=Math.min(d.b,m?d.min:Math.max(d.min,d.paid||0));d.b-=p;left-=p;pay[d.id]=p}
    if(roll)for(const d of a.filter(d=>d.b>.005).sort((x,y)=>st==='b'?x.b-y.b||y.rate-x.rate:y.rate-x.rate||x.b-y.b)){
      const p=Math.min(d.b,Math.max(0,left));d.b-=p;left-=p;pay[d.id]+=p}
    for(const d of a)if(d.b<=.005&&pay[d.id]!=null)out.end[d.id]=m;
    out.rows.push(pay);out.bal.push(sum(a,d=>Math.max(0,d.b)));
  }
  if(!a.some(d=>d.b>.005))out.months=out.rows.length;
  return out}
const inM=m=>vals('movs').filter(x=>x.date.slice(0,7)===m),spend=a=>a.filter(x=>x.t==='out'&&x.cat!=='deuda');
function base(){
  const by=[1,2,3].map(n=>inM(addM(cur(),-n))).filter(a=>a.length>=5),src=by.length?by:[inM(cur())],n=src.length,f=vals('fijos'),cats={};
  for(const [c] of CATS){const v=Math.max(sum(src,a=>sum(spend(a).filter(x=>(CAT[x.cat]?x.cat:'otros')===c),x=>x.amt))/n,sum(f.filter(x=>x.t==='out'&&x.cat===c),x=>x.amt));if(v)cats[c]=v}
  const inc=Math.max(sum(src,a=>sum(a.filter(x=>x.t==='in'),x=>x.amt))/n,sum(f.filter(x=>x.t==='in'),x=>x.amt));
  const mins=sum(deudas().filter(d=>d.bal>0),d=>d.min),sp=sum(Object.values(cats),x=>x);
  return{cats,inc,mins,sp,sur:inc-sp-mins,n:by.length}}
function advice(b){
  const caro=deudas().some(d=>d.bal>0&&d.rate>=20),bud=S.cfg.bud||{},r=[];
  for(const [c,s] of Object.entries(b.cats)){
    const [,n,k,g,tip]=CAT[c],ref=b.inc*g/100;let t=s,why='',own=false;
    if(bud[c]>0){if(s>bud[c]){t=bud[c];own=true;why='Tu tope es '+fmt(bud[c])+' y gastas '+fmt(s)+'.'}}
    else if(k==='k')continue;
    else if(b.inc&&s>ref){t=Math.max(ref,s*(k==='f'?.6:.9));why='Se lleva '+Math.round(s/b.inc*100)+'% de tu ingreso; como guía, intenta acercarte a '+g+'%.'}
    else if(k==='f'&&b.inc&&b.sur<0){t=s*.85;why='Hoy sale más dinero del que entra, y este gasto es flexible.'}
    else if(k==='f'&&caro){t=s*.85;why='Este dinero rinde más bajando tu deuda cara.'}
    if(!own){const u=10**(Math.floor(Math.log10(s))-1);t=Math.ceil(t/u-1e-9)*u;if(s-t<u*.5)continue}
    if(s-t>.5)r.push({c,n,s,t,why,tip,own,save:s-t})}
  return r.sort((x,y)=>y.save-x.save)}
// dinero libre este mes, tras fijos y mínimos pendientes
function freeNow(){const mv=inM(cur()),done=new Set(mv.map(x=>x.fijo)),s=(a,t)=>sum(a.filter(x=>x.t===t&&!x.card),x=>x.amt),fp=vals('fijos').filter(f=>!done.has(f.id));
  const need=sum(deudas().filter(d=>d.bal>.005),d=>Math.min(d.bal,Math.max(0,d.min-sum(mv.filter(x=>x.cat==='deuda'&&x.debt===d.id),x=>x.amt))));
  return s(mv,'in')+s(fp,'in')-s(mv,'out')-s(fp,'out')-need}
function plan(b,adv){
  const c=cur(),mv=inM(c),all=deudas(),cut=S.cfg.cuts?sum(adv,x=>x.save):0,st=S.cfg.st||'a';
  const paid=id=>sum(mv.filter(x=>x.cat==='deuda'&&x.debt===id),x=>x.amt),app=id=>sum(mv.filter(x=>x.cat==='deuda'&&x.debt===id),x=>x.app??x.amt);
  const ds=all.filter(d=>d.bal>.005).map(d=>({...d,b:d.bal+app(d.id)*d.t,paid:paid(d.id)}));
  const ex=k=>S.cfg.extra!=null?S.cfg.extra+k:Math.floor(.8*Math.max(0,b.sur+k)),extra=ex(cut);
  const used=sum(all.filter(d=>d.bal<=.005),d=>Math.max(0,paid(d.id)-d.min)),lim=S.cfg.extra!=null?Infinity:Math.max(0,freeNow())+sum(all,d=>Math.max(0,paid(d.id)-d.min)),e0=Math.max(0,Math.min(extra,lim)-used);
  const p=sim(ds,extra,e0,st,true),order=[...ds].sort((x,y)=>st==='b'?x.b-y.b||y.rate-x.rate:y.rate-x.rate||x.b-y.b);
  const nc=ex(0),wc=cut?sim(ds,nc,Math.max(0,nc-used),st,true):p;
  return{ds,extra,cut,st,p,order,min:sim(ds,0,0,st,false),wc}}

/* ---- guardar ---- */
let chain=Promise.resolve(),sucio=false;const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
function put(k,id,o){
  if(!ready){toast('Espera a que carguen tus datos');return false}
  if(!callar)apunta(k,k==='cfg'?S.cfg:S[k][id],o,id);
  if(k==='cfg')S.cfg=o;else if(o)S[k][id]=o;else delete S[k][id];
  return persiste()}
function persiste(){
  later();
  if(!demo&&!sucio){sucio=true;const d=S;chain=chain.then(()=>{sucio=false;return guardar(sess,d)}).catch(e=>{console.error(e);toast('No se pudo guardar en este dispositivo. Descarga una copia desde Ajustes.')})}
  return true}
/* ---- bitácora ----
   Vive dentro de los datos cifrados de cada cuenta: solo se lee entrando con su contraseña. */
let callar=0;const LOGMAX=2000,enSilencio=fn=>{callar++;try{return fn()}finally{callar--}};
function anota(g,a,d=''){(S.log||=[]).push({t:Date.now(),g,a,d:String(d).slice(0,240)});if(S.log.length>LOGMAX)S.log=S.log.slice(-LOGMAX)}
const evento=(a,d)=>{if(demo||!sess)return;anota('acceso',a,d);persiste()};
const PINTA={
  movs:(x,id)=>[x.cat==='deuda'?'Pago a '+(S.debts[x.debt]?nom({...S.debts[x.debt],id:x.debt}):'deuda'):x.note||(x.t==='in'?'Ingreso':cname(x.cat)),(x.t==='in'?'+':'−')+fmt(x.ao??x.amt,undefined,x.mo||mon()),x.t==='in'?'ingreso':x.cat==='deuda'?'':cname(x.cat),+x.date.slice(8)+' '+mname(x.date.slice(0,7),1),x.card&&S.debts[x.card]?'con '+S.debts[x.card].name:''],
  debts:x=>[x.name,'saldo '+fmt(x.bal,undefined,dcur(x)),(+(+x.rate).toFixed(2))+'% anual','mínimo '+fmt(x.min,undefined,dcur(x)),'día '+x.day,x.limit?'límite '+fmt(x.limit,undefined,dcur(x)):''],
  fijos:x=>[x.name,fmt(x.amt),x.t==='in'?'ingreso':cname(x.cat),'día '+x.day]};
const QUE={movs:'movimiento',debts:'deuda',fijos:'fijo'};
function apunta(k,a,b){
  if(k!=='cfg'){if(!a&&!b)return;const p=PINTA[k],x=a&&p(a),y=b&&p(b);
    if(x&&y){const c=x.map((v,i)=>v===y[i]?'':(v||'nada')+' → '+(y[i]||'nada')).filter(Boolean);if(c.length)anota(k,'Editó '+QUE[k],(x[0]===y[0]?y[0]+': ':'')+c.join(', '))}
    else anota(k,(b?'Agregó ':'Borró ')+QUE[k],(y||x).filter(Boolean).join(', '));return}
  a||={};const cam=(n,t)=>JSON.stringify(a[n]??null)!==JSON.stringify(b[n]??null)&&anota('cfg',...t());
  cam('cur',()=>['Cambió la moneda principal',(a.cur||'USD')+' → '+(b.cur||'USD')]);
  if((a.cur||'USD')===(b.cur||'USD'))cam('tc',()=>['Cambió las tasas de cambio',Object.entries(b.tc||{}).map(([c,v])=>'1 '+c+' = '+(+(+v).toPrecision(6))+' '+(b.cur||'USD')).join(', ')||'ninguna']),
    cam('bud',()=>['Cambió los topes de gasto',CATS.filter(([c])=>(a.bud?.[c]||0)!==(b.bud?.[c]||0)).map(([c,n])=>n+': '+(b.bud?.[c]>0?fmt(b.bud[c]):'sin tope')).join(', ')]),
    cam('extra',()=>['Cambió el pago extra a deudas',b.extra==null?'automático':fmt(b.extra)]);
  cam('st',()=>['Cambió la estrategia de pago',b.st==='b'?'primero el saldo más chico':'primero la tasa más alta']);
  cam('cuts',()=>[b.cuts?'Incluyó los recortes en el plan':'Quitó los recortes del plan']);
  cam('bank',()=>['Cambió los remitentes del banco',b.bank||'ninguno']);
  cam('inv',()=>['Creó una invitación','para '+(b.inv||[]).at(-1)?.u])}
const cfg=(o,todo)=>put('cfg','cfg',todo?o:{...S.cfg,...o});
let pend=0;const later=()=>{if(!pend){pend=1;queueMicrotask(()=>{pend=0;render()})}};
// Compras con tarjeta suben su saldo; pagos lo bajan.
const eff=(m,s)=>{if(m?.nb)return;const id=m?.cat==='deuda'?m.debt:m?.card,d=id&&S.debts[id];if(!d)return;const v=m.cat==='deuda'?-(m.app??m.amt):m.ad??m.amt;enSilencio(()=>put('debts',id,{...d,bal:Math.max(0,Math.round((d.bal+v*s)*100)/100)}))};
function setMov(id,o){if(!ready)return put();const old=S.movs[id];if(old)eff(old,-1);if(o)eff(o,1);put('movs',id,o)}
let tid,undo;function toast(t,u){$('tt').textContent=t;undo=u;$('tu').hidden=!u;$('toast').hidden=false;clearTimeout(tid);tid=setTimeout(()=>$('toast').hidden=true,u?8000:5000)}
$('tu').onclick=()=>{$('toast').hidden=true;undo?.()};

/* ---- vistas ---- */
const html=(i,h)=>{$(i).innerHTML=h},txt=(i,t)=>{$(i).textContent=t};
const bar=(n,v,max,hot,mark,ex,i)=>`<div class="bar"><span>${i?ic(i):''}${esc(n)}</span><b>${fmt(v)}</b><i><s class="${hot?'hot':''}" style="width:${max?Math.min(100,v/max*100):0}%"></s>${mark?`<u style="left:${Math.min(99,mark/max*100)}%"></u>`:''}</i>${ex?`<small class="mute">${esc(ex)}</small>`:''}</div>`;
const li=(t,s,amt,btn,i)=>`<li class="li">${i?ic(i):''}<div class="t"><h3>${t}</h3><p class="mute sm">${s}</p></div>${amt?`<span class="amt">${amt}</span>`:''}${btn||''}</li>`;
const B=(a,id,t,c='')=>`<button class="${c}" data-act="${a}" data-id="${esc(id)}">${t}</button>`;
let series=null;
/* ---- cuenta: usuario y contraseña ----
   La contraseña nunca se guarda. De ella sale la clave (PBKDF2) que cifra todo (AES-GCM).
   Sin la contraseña no hay forma de leer ni de recuperar los datos. */
const ITER=600000,PRE='mf.v1.',te=new TextEncoder(),td=new TextDecoder();
const b64=b=>{let s='';for(const x of new Uint8Array(b))s+=String.fromCharCode(x);return btoa(s)},ub64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
let sess=null,modo='entrar',locked=true,away=0,seenAt=Date.now();
const userId=async u=>b64(await crypto.subtle.digest('SHA-256',te.encode('mis-finanzas:'+u.trim().toLowerCase()))).replace(/[^A-Za-z0-9]/g,'').slice(0,32);
async function derive(pass,salt,iter){const k=await crypto.subtle.importKey('raw',te.encode(pass.normalize('NFKC')),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:iter},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function cerrar(se,data){const iv=crypto.getRandomValues(new Uint8Array(12)),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:te.encode(se.id)},se.key,te.encode(JSON.stringify(data)));
  return JSON.stringify({v:2,iter:se.iter,salt:b64(se.salt),iv:b64(iv),ct:b64(ct),w:se.w,...(se.rec&&{rec:se.rec})})}
/* Los datos se cifran con una clave al azar. Esa clave se guarda envuelta: por la contraseña (w) y por la recuperación (rec). */
const azar=n=>crypto.getRandomValues(new Uint8Array(n)),claveDatos=raw=>crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
const sellar=async(k,raw,aad)=>{const iv=azar(12);return{iv:b64(iv),ct:b64(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:te.encode(aad)},k,raw))}};
const abrirSello=async(k,o,aad)=>new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:ub64(o.iv),additionalData:te.encode(aad)},k,ub64(o.ct)));
async function envolver(id,pass,raw){const salt=azar(16);return{salt,iter:ITER,w:await sellar(await derive(pass,salt,ITER),raw,id+':w')}}
/* abre una cuenta con su contraseña; las cajas v1 se convierten (viejo) */
async function abrirCon(id,box,pass){const k=await derive(pass,ub64(box.salt),box.iter);
  if(box.w){const raw=await abrirSello(k,box.w,id+':w'),key=await claveDatos(raw);return{raw,d:await abrir(id,key,box),se:{id,key,salt:ub64(box.salt),iter:box.iter,w:box.w,rec:box.rec}}}
  const d=await abrir(id,k,box),raw=azar(32);return{raw,d,viejo:true,se:{id,key:await claveDatos(raw),...await envolver(id,pass,raw)}}}

/* ---- recuperación ----
   Hacen falta dos cosas a la vez: las tres respuestas y la aprobación del dueño.
   R es un secreto al azar cifrado para el dueño; sin R no se pueden ni probar respuestas,
   y el dueño nunca recibe las respuestas ni los datos. */
const PREG=['¿Cómo se llamaba tu primera mascota?','¿En qué calle viviste de niño o niña?','¿Cómo se llamaba tu primera escuela?','¿Qué apodo tenías en la infancia?','¿Cómo se llama tu mejor amistad de la infancia?','¿Cuál fue tu primer trabajo?','¿Cuál es el segundo nombre de tu abuela materna?','¿Qué plato te preparaban de niño o niña?','¿A qué lugar fue tu primer viaje?','¿Cuál fue tu primer carro o el de tu familia?','¿Qué canción te recuerda a alguien especial?','¿Cómo se llamaba tu docente favorito?'];
const llano=t=>String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const ECDH={name:'ECDH',namedCurve:'P-256'},junta=(a,b)=>{const c=new Uint8Array(a.length+b.length);c.set(a);c.set(b,a.length);return c};
const hkdf=async(ikm,salt,info)=>crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt,info:te.encode(info)},await crypto.subtle.importKey('raw',ikm,'HKDF',false,['deriveKey']),{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
async function sellarPara(pub,raw,aad){const e=await crypto.subtle.generateKey(ECDH,true,['deriveBits']),p=new Uint8Array(await crypto.subtle.exportKey('raw',e.publicKey)),
  z=new Uint8Array(await crypto.subtle.deriveBits({name:'ECDH',public:await crypto.subtle.importKey('raw',ub64(pub),ECDH,false,[])},e.privateKey,256));return{p:b64(p),...await sellar(await hkdf(z,p,'mf-ecdh:'+aad),raw,aad)}}
async function abrirPara(llave,o,aad){const k=await crypto.subtle.importKey('pkcs8',ub64(llave),ECDH,false,['deriveBits']),p=ub64(o.p),
  z=new Uint8Array(await crypto.subtle.deriveBits({name:'ECDH',public:await crypto.subtle.importKey('raw',p,ECDH,false,[])},k,256));return abrirSello(await hkdf(z,p,'mf-ecdh:'+aad),o,aad)}
async function claveRec(id,resp,salt,iter,secreto){const k=await crypto.subtle.importKey('raw',te.encode(JSON.stringify(resp.map(llano))),'PBKDF2',false,['deriveBits']),
  b=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:iter},k,256));return hkdf(junta(b,secreto),salt,'mf-rec:'+id)}
async function hacerRec(id,raw,{q,a},acc){const secreto=azar(32),salt=azar(16);return{q,...(acc&&{a:acc}),salt:b64(salt),iter:ITER,e:await sellarPara(ACC.pub,secreto,'esc:'+id),...await sellar(await claveRec(id,a,salt,ITER,secreto),raw,id+':r')}}
/* tres preguntas con respuesta dentro de un contenedor */
function pintaPreg(c,q){html(c,[0,1,2].map(i=>`<label>Pregunta ${i+1}<select data-q>${PREG.map((p,n)=>`<option value="${n}"${n===(q?.[i]??i)?' selected':''}>${p}</option>`).join('')}</select></label><label>Respuesta ${i+1}<input data-r autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="100"></label>`).join(''))}
function leePreg(c,usuario){const q=[...$(c).querySelectorAll('[data-q]')].map(x=>+x.value),a=[...$(c).querySelectorAll('[data-r]')].map(x=>x.value),l=a.map(llano);
  if(new Set(q).size<3)return'Elige tres preguntas distintas.';if(l.some(x=>x.length<3))return'Cada respuesta debe tener al menos 3 letras o números.';if(new Set(l).size<3)return'Las tres respuestas deben ser distintas.';
  if(l.some(x=>x===llano(usuario)))return'No uses tu usuario como respuesta.';return{q,a}}
const abrir=async(id,key,box)=>JSON.parse(td.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:ub64(box.iv),additionalData:te.encode(id)},key,ub64(box.ct))));
const leerCaja=id=>{try{return JSON.parse(localStorage.getItem(PRE+id))}catch{return null}};
const cuentas=()=>Object.keys(localStorage).filter(k=>k.startsWith(PRE));
async function guardar(se,data){localStorage.setItem(PRE+se.id,await cerrar(se,data))}
const limpio=d=>({movs:d?.movs||{},debts:d?.debts||{},fijos:d?.fijos||{},cfg:d?.cfg||{},log:Array.isArray(d?.log)?d.log:[]});
function entrarCon(se,data){sess=se;S=limpio(data);ready=true;sel=cur();seenAt=Date.now();for(const i of['lk-pass','lk-rep','lk-cod'])$(i).value='';txt('cta-u',se.user);say('');render()}
/* ---- autorización ----
   Toda cuenta necesita un pase firmado para su usuario. Solo el código de dueño abre la llave que firma.
   config.js trae la llave pública y la privada cifrada con ese código (130 bits al azar). */
const ACC=window.CONFIG?.acceso,FIRMA={name:'ECDSA',hash:'SHA-256'},EC={name:'ECDSA',namedCurve:'P-256'};
const url64=b=>b64(b).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),deUrl=t=>ub64(t.replace(/-/g,'+').replace(/_/g,'/'));
async function firmar(llave,o){const k=await crypto.subtle.importKey('pkcs8',ub64(llave),EC,false,['sign']),p=te.encode(JSON.stringify(o));return'MF1.'+url64(p)+'.'+url64(await crypto.subtle.sign(FIRMA,k,p))}
/* Todo pase va firmado por el dueño y sirve para un solo usuario. */
async function leerPase(t){try{const z=String(t).split('.');if(z.length!==3||z[0]!=='MF1')return null;const k=await crypto.subtle.importKey('raw',ub64(ACC.pub),EC,false,['verify']),b=deUrl(z[1]);
  return await crypto.subtle.verify(FIRMA,k,deUrl(z[2]),b)?JSON.parse(td.decode(b)):null}catch{return null}}
const esCuenta=(p,id)=>!!p&&p.u===id&&(p.r==='i'||p.r==='d');
const autorizada=async(id,d)=>esCuenta(await leerPase(d?.cfg?.acc),id);
/* canjea un código por lo que se guarda en la cuenta; devuelve texto si no sirve */
async function canjear(t,id){t=t.trim();if(!t)return'Escribe el código que te dieron.';
  const m=t.match(/MF1\.[\w-]+\.[\w-]+/);
  if(m){const p=await leerPase(m[0]);if(!p||p.r!=='i')return'Ese código no es válido.';if(p.u!==id)return'Esa invitación es para otro usuario. Escribe el usuario exacto que te dieron.';if(p.x&&p.x<Date.now())return'Esa invitación ya venció. Pide otra.';return{acc:m[0]}}
  try{const k=await crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',te.encode('mf-dueno:'+t.toUpperCase().replace(/[^A-Z2-7]/g,''))),'AES-GCM',false,['decrypt']),
    llave=b64(await crypto.subtle.decrypt({name:'AES-GCM',iv:ub64(ACC.iv)},k,ub64(ACC.llave)));return{llave,acc:await firmar(llave,{u:id,r:'d'})}}
  catch{return'Ese código no es válido.'}}
/* intentos hechos con la cuenta cerrada: solo la hora; pasan a su bitácora cifrada al entrar */
const FALLO='mf.f.',pendientes=id=>{try{const l=JSON.parse(localStorage.getItem(FALLO+id));return Array.isArray(l)?l:[]}catch{return[]}};
const apuntaFuera=(id,k)=>{try{localStorage.setItem(FALLO+id,JSON.stringify([...pendientes(id),{t:Date.now(),k}].slice(-50)))}catch{}};
const FUERA={f:['Intento fallido de entrar','contraseña incorrecta'],r:['Se restauró una copia'],c:['Se pidió recuperar la contraseña'],x:['Intento fallido de recuperar la cuenta','respuestas incorrectas']};
function alEntrar(a){for(const x of pendientes(sess.id))S.log.push({t:+x.t||Date.now(),g:'acceso',a:FUERA[x.k]?.[0]||FUERA.f[0],d:FUERA[x.k]?.[1]||''});
  localStorage.removeItem(FALLO+sess.id);evento(a)}
/* --- lado del usuario: pedir la recuperación y usar la aprobación --- */
const PIDE='mf.p.',RATO=24*36e5,huella=async t=>b64(await crypto.subtle.digest('SHA-256',te.encode(t)));
const numero=async t=>{const b=new Uint8Array(await crypto.subtle.digest('SHA-256',te.encode('numero:'+t)));return(new DataView(b.buffer).getBigUint64(0)%1000000000n).toString().padStart(9,'0').replace(/(...)(?=.)/g,'$1 ')};
const leePide=id=>{try{const p=JSON.parse(localStorage.getItem(PIDE+id));return p?.x>Date.now()?p:null}catch{return null}};
let recu=null;
function verRec(on){$('f-lock').hidden=on;$('f-rec').hidden=!on;$('rc-2').hidden=true;$('rc-1').hidden=false;recu=null;txt('rc-m','');for(const i of['rc-ap','rc-p','rc-p2'])$(i).value='';html('rc-preg','')}
$('lk-olv').onclick=()=>{const u=$('lk-user').value;verRec(true);$('rc-u').value=u};$('rc-no').onclick=()=>{verRec(false);modoCuenta('entrar')};
async function pedirRec(u){const id=await userId(u),box=leerCaja(id);
  if(!box)return'Esa cuenta no está en este dispositivo.';
  if(!box.rec)return'Esa cuenta no tiene preguntas de seguridad, así que no se puede recuperar.';
  let p=leePide(id);if(!p||p.e!==box.rec.e.ct){const k=await crypto.subtle.generateKey(ECDH,true,['deriveBits']),
      req='MP1.'+url64(te.encode(JSON.stringify({n:u,u:id,k:b64(await crypto.subtle.exportKey('raw',k.publicKey)),e:box.rec.e,...(box.rec.a&&{a:box.rec.a})})));
    p={req,llave:b64(await crypto.subtle.exportKey('pkcs8',k.privateKey)),x:Date.now()+RATO,n:0,e:box.rec.e.ct};localStorage.setItem(PIDE+id,JSON.stringify(p));apuntaFuera(id,'c')}
  recu={id,u};$('rc-req').value=p.req;txt('rc-num',await numero(p.req));html('rc-preg',box.rec.q.map((n,i)=>'<label>'+esc(PREG[n]||'Pregunta '+(i+1))+'<input data-r autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="100"></label>').join(''));
  $('rc-1').hidden=true;$('rc-2').hidden=false;return''}
/* secreto R a partir de la aprobación firmada, o del código de dueño para su propia cuenta */
async function secretoDe(t,id,p,box){const m=t.match(/MR1\.[\w-]+\.[\w-]+/);
  if(m){const a=await leerPase(m[0].replace('MR1.','MF1.'));if(a?.r!=='rec'||a.u!==id)return'Esa aprobación no es válida para esta cuenta.';if(a.h!==await huella(p.req))return'Esa aprobación es de otra solicitud. Envía la solicitud actual.';if(a.x<Date.now())return'Esa aprobación ya venció. Pide otra.';
    try{return await abrirPara(p.llave,a.e,'apr:'+id)}catch{return'Esa aprobación está dañada.'}}
  if(!t.trim())return'Pega el código de aprobación.';
  const c=await canjear(t,id);if(typeof c==='string'||!c.llave)return'Ese código de aprobación no es válido.';try{return await abrirPara(c.llave,box.rec.e,'esc:'+id)}catch{return'Ese código no sirve para esta cuenta.'}}
async function usarRec(){const{id,u}=recu,box=leerCaja(id),p=leePide(id),n=$('rc-p').value,a=[...$('rc-preg').querySelectorAll('[data-r]')].map(x=>x.value);
  if(!box?.rec||!p){verRec(true);$('rc-u').value=u;return'La solicitud venció. Haz una nueva.'}
  const no=mala(n,u);if(no)return no;if(n!==$('rc-p2').value)return'Las contraseñas no coinciden.';if(a.some(x=>!llano(x)))return'Responde las tres preguntas.';
  const secreto=await secretoDe($('rc-ap').value,id,p,box);if(typeof secreto==='string')return secreto;
  let raw,d,key;try{raw=await abrirSello(await claveRec(id,a,ub64(box.rec.salt),box.rec.iter,secreto),box.rec,id+':r');key=await claveDatos(raw);d=await abrir(id,key,box)}
  catch{apuntaFuera(id,'x');p.n++;const q=5-p.n;if(q<=0){localStorage.removeItem(PIDE+id);verRec(true);$('rc-u').value=u;return'Demasiados intentos. Haz una solicitud nueva y pide otra aprobación.'}
    localStorage.setItem(PIDE+id,JSON.stringify(p));return'Alguna respuesta no es correcta. Te '+(q===1?'queda 1 intento.':'quedan '+q+' intentos.')}
  if(!await autorizada(id,d))return'Esta cuenta no está autorizada.';
  const se={id,user:u,key,...await envolver(id,n,raw),rec:await hacerRec(id,raw,{q:box.rec.q,a},d.cfg.acc)};d=limpio(d);await guardar(se,d);localStorage.removeItem(PIDE+id);
  verRec(false);entrarCon(se,d);alEntrar('Restableció la contraseña con aprobación');return''}
$('f-rec').onsubmit=async e=>{e.preventDefault();const b=[$('rc-go'),$('rc-ok')];b.forEach(x=>x.disabled=true);txt('rc-m','Un momento…');
  try{txt('rc-m',recu?await usarRec():$('rc-u').value.trim().length<3?'Escribe tu usuario.':await pedirRec($('rc-u').value.trim()))}catch(x){console.error(x);txt('rc-m','No se pudo completar. Intenta otra vez.')}finally{b.forEach(x=>x.disabled=false)}};
async function mandar(t,campo,aviso){if(matchMedia('(pointer:coarse)').matches&&navigator.share){try{await navigator.share({text:t});return}catch(e){if(e.name==='AbortError')return}}
  try{await navigator.clipboard.writeText(t);txt(aviso,'Mensaje copiado. Pégalo donde quieras enviarlo.')}catch{$(campo).select();txt(aviso,'Copia el código seleccionado.')}}
$('rc-env').onclick=()=>mandar('Olvidé mi contraseña de Mis finanzas (usuario '+recu.u+'). Llámame para comparar el número de verificación antes de aprobar.\n\nSolicitud:\n'+$('rc-req').value,'rc-req','rc-m');
/* --- lado del dueño: revisar y aprobar --- */
let soli=null;
$('ap-ver').onclick=async()=>{soli=null;$('ap-2').hidden=$('ap-3').hidden=true;$('ap-c').checked=false;try{const m=$('ap-req').value.match(/M([PI])1\.[\w-]+/);if(!m)throw 0;const inv=m[1]==='I',x=JSON.parse(td.decode(deUrl(m[0].slice(4))));if(typeof x.n!=='string'||x.n.length>60||x.u!==await userId(x.n)||(inv?typeof x.to!=='string'||x.to!==x.to.trim()||x.to.length<3||x.to.length>60:typeof x.k!=='string'||!x.e?.ct))throw 0;
    if(x.u===sess.id)return txt('ap-m',inv?'Tú puedes invitar sin pedir permiso.':'Para tu propia cuenta usa el código de dueño en la pantalla de entrada.');
    const p=x.a?await leerPase(x.a):null,ok=esCuenta(p,x.u),mia=(S.cfg.inv||[]).some(i=>i.u.trim().toLowerCase()===x.n.trim().toLowerCase());
    if(!ok&&(inv||!mia))return txt('ap-m','No hay constancia de que «'+x.n+'» tenga una cuenta autorizada. No se puede aprobar.');
    if(inv){x.t=await userId(x.to);if(x.t===x.u||x.t===sess.id)return txt('ap-m','Esa solicitud invita a alguien que ya tiene cuenta.')}
    soli={...x,inv,req:m[0]};txt('ap-u',x.n);txt('ap-q',inv?'Pide invitar a «'+x.to+'», y solo a esa persona.':'Pide cambiar su contraseña olvidada.');txt('ap-por',p?.por?'Entró por invitación de '+p.por+'.':mia?'La invitaste tú.':'');txt('ap-num',await numero(m[0]));$('ap-2').hidden=false;txt('ap-m','')}catch{txt('ap-m','Esa solicitud no es válida. Pega el mensaje completo.')}};
$('ap-ok').onclick=async()=>{if(!soli)return;if(!$('ap-c').checked)return txt('ap-m','Primero confirma por llamada o en persona que el número coincide.');
  txt('ap-m','Comprobando…');await chain;const q=soli;try{await abrirCon(sess.id,leerCaja(sess.id),$('ap-p').value)}catch{evento(q.inv?'Intento fallido de dar permiso para invitar':'Intento fallido de aprobar una recuperación','para '+q.n);return txt('ap-m','Tu contraseña no es correcta.')}
  try{let t;if(q.inv){t=await firmar(S.cfg.llave,{u:q.t,r:'i',x:Date.now()+7*864e5,por:q.n});cfg({inv:[...(S.cfg.inv||[]).filter(i=>i.u.toLowerCase()!==q.to.toLowerCase()),{u:q.to,f:today(),por:q.n}]});invUI();evento('Autorizó una invitación','de '+q.n+' para '+q.to)}
    else{const secreto=await abrirPara(S.cfg.llave,q.e,'esc:'+q.u);t=(await firmar(S.cfg.llave,{u:q.u,r:'rec',h:await huella(q.req),x:Date.now()+RATO,e:await sellarPara(q.k,secreto,'apr:'+q.u)})).replace('MF1.','MR1.');evento('Aprobó recuperar una cuenta','de '+q.n)}
    $('ap-res').value=t;$('ap-res').dataset.inv=q.inv?q.to:'';$('ap-p').value='';$('ap-2').hidden=true;$('ap-3').hidden=false;txt('ap-m',q.inv?'Invitación para '+q.to+' autorizada. Envíala a '+q.n+'. Vence en 7 días.':'Aprobación lista para '+q.n+'. Vence en 24 horas.')}catch(e){console.error(e);txt('ap-m','La solicitud está dañada o no corresponde a esta app.')}};
const textoInv=(u,c)=>'Te invito a usar Mis finanzas. Ábrela en '+location.origin+location.pathname+', toca «Tengo un código» y usa este usuario: '+u+'\n\nCódigo:\n'+c;
$('ap-env').onclick=()=>{const u=$('ap-res').dataset.inv,c=$('ap-res').value;mandar(u?'Autoricé tu invitación para '+u+'. Reenvíale esto:\n\n'+textoInv(u,c):'Aprobé tu solicitud de Mis finanzas. Pega este código en la pantalla de recuperación y responde tus preguntas:\n\n'+c,'ap-res','ap-m')};
/* --- lado del usuario: pedir permiso para una invitación --- */
async function verPed(u){const req='MI1.'+url64(te.encode(JSON.stringify({n:sess.user,u:sess.id,to:u,a:S.cfg.acc})));$('pi-req').value=req;$('pi-req').dataset.u=u;txt('pi-num',await numero(req));$('pi-r').hidden=false}
$('pi-pedir').onclick=async()=>{const u=$('pi-u').value.trim();if(u.length<3)return txt('inv-m','El usuario debe tener al menos 3 caracteres.');
  try{if(await userId(u)===sess.id)return txt('inv-m','Ese es tu propio usuario.');await verPed(u);if(S.cfg.ped!==u){cfg({ped:u});evento('Pidió permiso para invitar','a '+u)}txt('inv-m','')}catch(e){console.error(e);txt('inv-m','No se pudo crear la solicitud.')}};
$('pi-u').oninput=()=>{$('pi-r').hidden=true};
$('pi-env').onclick=()=>mandar('Quiero invitar a '+$('pi-req').dataset.u+' a Mis finanzas (soy '+sess.user+'). Llámame para comparar el número de verificación antes de autorizarlo.\n\nSolicitud:\n'+$('pi-req').value,'pi-req','inv-m');
function permUI(){const d=!!S.cfg.llave;$('inv-f').hidden=!d;$('inv-p').hidden=d;$('pi-r').hidden=true;if(!d){$('pi-u').value=S.cfg.ped||'';if(S.cfg.ped)verPed(S.cfg.ped)}
  txt('inv-t',d?'La persona elige su contraseña y tendrá sus propios datos; ninguno verá los del otro. Nadie más puede invitar sin tu permiso.':'Cada invitación necesita el permiso del usuario principal y sirve para una sola persona. Tendrá sus propios datos; ninguno verá los del otro.')}
/* --- preguntas desde Ajustes --- */
function avisaPreg(){if(!sess.rec)toast('Agrega tus preguntas de seguridad en Ajustes para poder recuperar tu cuenta.')}
$('pr-ver').onclick=()=>{$('d-cfg').close();edit=null;pintaPreg('pr-preg',sess.rec?.q);$('pr-p').value='';txt('pr-m','');$('d-preg').showModal()};
$('f-preg').onsubmit=async e=>{e.preventDefault();const pq=leePreg('pr-preg',sess.user);if(typeof pq==='string')return txt('pr-m',pq);txt('pr-m','Guardando…');await chain;
  let raw;try{raw=(await abrirCon(sess.id,leerCaja(sess.id),$('pr-p').value)).raw}catch{evento('Intento fallido de cambiar las preguntas de seguridad');return txt('pr-m','Tu contraseña no es correcta.')}
  try{const se={...sess,rec:await hacerRec(sess.id,raw,pq,S.cfg.acc)};await guardar(se,S);sess=se;evento('Cambió las preguntas de seguridad');$('d-preg').close();html('pr-preg','');$('pr-p').value='';toast('Preguntas de seguridad guardadas')}catch(x){console.error(x);txt('pr-m','No se pudo guardar.')}};
function modoCuenta(m){modo=m;if(m==='crear'&&!$('lk-preg').children.length)pintaPreg('lk-preg');const n=m==='crear';txt('lk-h',n?'Activa tu cuenta':'Entra a tu cuenta');txt('lk-go',n?'Crear cuenta':'Entrar');txt('lk-sw',n?'Ya tengo cuenta':'Tengo un código');$('lk-new').hidden=!n;$('lk-lc').hidden=!n;$('lk-cod').value='';$('lk-pass').autocomplete=n?'new-password':'current-password';txt('lk-m','')}
$('lk-sw').onclick=()=>modoCuenta(modo==='crear'?'entrar':'crear');
const mala=(p,u)=>p.length<10?'La contraseña debe tener al menos 10 caracteres.':p.toLowerCase().includes(u.toLowerCase())?'La contraseña no debe contener tu usuario.':/^(.)\1+$|^(0123456789|1234567890|contraseña|password)/i.test(p)?'Esa contraseña es muy fácil de adivinar.':'';
$('f-lock').onsubmit=async e=>{e.preventDefault();const u=$('lk-user').value.trim(),p=$('lk-pass').value;
  if(u.length<3)return txt('lk-m','El usuario debe tener al menos 3 caracteres.');if(!p)return txt('lk-m','Escribe tu contraseña.');
  const id=await userId(u);$('lk-go').disabled=true;
  try{
    if(modo==='crear'){const no=mala(p,u);if(no)return txt('lk-m',no);if(p!==$('lk-rep').value)return txt('lk-m','Las contraseñas no coinciden.');
      if(leerCaja(id))return txt('lk-m','Ese usuario ya existe en este dispositivo.');
      const pq=leePreg('lk-preg',u);if(typeof pq==='string')return txt('lk-m',pq);
      txt('lk-m','Creando…');const pase=await canjear($('lk-cod').value,id);if(typeof pase==='string')return txt('lk-m',pase);const raw=azar(32),se={id,user:u,key:await claveDatos(raw),...await envolver(id,p,raw),rec:await hacerRec(id,raw,pq,pase.acc)},reg=(navigator.language||'').split('-')[1],mon={DO:'DOP',MX:'MXN',CO:'COP',ES:'EUR',PE:'PEN',CL:'CLP',AR:'ARS',GT:'GTQ',HN:'HNL',CR:'CRC'}[reg],d=limpio({cfg:{...(mon?{cur:mon}:{}),...pase}});
      await guardar(se,d);navigator.storage?.persist?.();pintaPreg('lk-preg');entrarCon(se,d);alEntrar('Creó la cuenta')}
    else{txt('lk-m','Entrando…');const box=leerCaja(id);let se,d,viejo;
      try{if(!box)throw 0;const x=await abrirCon(id,box,p);se={...x.se,user:u};d=x.d;viejo=x.viejo}
      catch{if(box)apuntaFuera(id,'f');return txt('lk-m',cuentas().length?'Usuario o contraseña incorrectos.':'No hay cuentas en este dispositivo. Actívala con tu código.')}
      if(!await autorizada(id,d)){if($('lk-lc').hidden){$('lk-lc').hidden=false;$('lk-cod').focus();return txt('lk-m','Esta cuenta aún no está autorizada. Escribe tu código; tus datos se conservan.')}
        const pase=await canjear($('lk-cod').value,id);if(typeof pase==='string')return txt('lk-m',pase);d=limpio(d);d.cfg={...d.cfg,...pase};await guardar(se,d)}
      if(viejo)await guardar(se,limpio(d));
      entrarCon(se,d);alEntrar('Entró');avisaPreg()}
  }catch(x){console.error(x);txt('lk-m','No se pudo guardar en este dispositivo. Si usas navegación privada, sal de ella.')}
  finally{$('lk-go').disabled=false}};
$('lk-demo').onclick=()=>startDemo();
/* bloquear = recargar: borra de la memoria la clave y los datos */
let saliendo=false;function lockNow(solo){if(!sess||saliendo)return;saliendo=true;if(demo){demo=false;({S,ready}=real)}evento(solo===true?'Se cerró por inactividad':'Cerró sesión');chain.finally(()=>location.reload())}
function gate(){locked=!demo&&!sess;document.body.classList.toggle('lk',locked||(!!sess&&document.hidden));return locked}
document.addEventListener('visibilitychange',()=>{if(document.hidden)away=Date.now();else if(sess&&Date.now()-away>300000)return lockNow(true);gate()});
for(const e of['pointerdown','keydown'])addEventListener(e,()=>{seenAt=Date.now()},true);
setInterval(()=>{if(sess&&Date.now()-seenAt>600000)lockNow(true)},15000);
addEventListener('storage',async e=>{if(!sess||e.key!==PRE+sess.id)return;if(!e.newValue)return location.reload();try{const b=JSON.parse(e.newValue);S=limpio(await abrir(sess.id,sess.key,b));sess={...sess,salt:ub64(b.salt),iter:b.iter,w:b.w,rec:b.rec};render()}catch{location.reload()}});
$('cta-lock').onclick=()=>lockNow();
$('cta-cambiar').onclick=async()=>{const a=$('cta-act').value,n=$('cta-new').value,no=mala(n,sess.user);if(no)return txt('cta-m',no);
  txt('cta-m','Cambiando…');await chain;const box=leerCaja(sess.id);
  let raw;try{raw=(await abrirCon(sess.id,box,a)).raw}catch{evento('Intento fallido de cambiar la contraseña');return txt('cta-m','La contraseña actual no es correcta.')}
  const se={...sess,...await envolver(sess.id,n,raw)};
  try{await guardar(se,S);sess=se;evento('Cambió la contraseña');$('cta-act').value=$('cta-new').value='';txt('cta-m','Contraseña cambiada. Descarga una copia nueva.')}catch{txt('cta-m','No se pudo guardar el cambio.')}};
async function entregar(nombre,texto,tipo){const f=new File([texto],nombre,{type:tipo});
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});return}catch(e){if(e.name==='AbortError')return}}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=nombre;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
$('cta-copia').onclick=async()=>{evento('Descargó una copia cifrada');await chain;return entregar('mis-finanzas-'+today()+'.json',JSON.stringify({app:'mis-finanzas',id:sess.id,caja:leerCaja(sess.id)}),'application/json')};
/* recuperar una copia propia, con la sesión iniciada: reemplaza los datos, conserva la contraseña y el permiso actuales */
$('co-go').onclick=async()=>{const f=$('co-file').files[0],p=$('co-p').value;if(!f)return txt('co-m','Elige el archivo de tu copia.');if(!p)return txt('co-m','Escribe la contraseña que tenías cuando la descargaste.');
  txt('co-m','Comprobando…');let x;try{if(f.size>2e7)throw 0;x=JSON.parse(await f.text());const c=x.caja;if(x.app!=='mis-finanzas'||!(c?.iter>=100000&&c.iter<=5e6)||![c.salt,c.iv,c.ct].every(s=>typeof s==='string'))throw 0}catch{return txt('co-m','Ese archivo no es una copia válida.')}
  if(x.id!==sess.id)return txt('co-m','Esa copia es de otro usuario. Solo puedes recuperar las tuyas.');
  let d;try{d=limpio((await abrirCon(sess.id,x.caja,p)).d)}catch{evento('Intento fallido de recuperar una copia');return txt('co-m','Esa contraseña no abre la copia.')}
  if(!confirm('La copia tiene '+Object.keys(d.movs).length+' movimientos y '+Object.keys(d.debts).length+' deudas. Reemplazará todo lo que tienes ahora. ¿Continuar?'))return txt('co-m','No se cambió nada.');
  await chain;const antes=S,{acc,llave}=S.cfg;d.cfg={...d.cfg,acc};if(llave)d.cfg.llave=llave;else delete d.cfg.llave;
  const vis=new Set();d.log=[...d.log,...S.log].filter(z=>{const k=z.t+z.a+z.d;return!vis.has(k)&&vis.add(k)}).sort((a,b)=>a.t-b.t).slice(-LOGMAX);
  try{await guardar(sess,d);S=d;evento('Recuperó una copia');sel=cur();render();$('co-p').value=$('co-file').value='';txt('co-m','');$('d-cfg').close();toast('Copia recuperada')}catch(z){console.error(z);S=antes;txt('co-m','No se pudo guardar en este dispositivo.')}};
function exportarCsv(){evento('Descargó sus movimientos (CSV)');const cell=v=>{v=String(v??'');if(/^[=+\-@\t]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'};
  const rows=[['Fecha','Tipo','Categoría','Monto en '+mon(),'Nota','Moneda original','Monto original'],...vals('movs').sort((x,y)=>x.date.localeCompare(y.date)).map(x=>[x.date,x.t==='in'?'Ingreso':'Gasto',x.t==='in'?'':cname(x.cat),x.amt,x.note,x.mo||mon(),x.ao??x.amt])];
  return entregar('movimientos.csv','\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\r\n'),'text/csv')}
$('csv').onclick=exportarCsv;
$('inv-go').onclick=async()=>{const u=$('inv-u').value.trim();if(u.length<3)return txt('inv-m','El usuario debe tener al menos 3 caracteres.');if(!S.cfg.llave)return;
  try{const id=await userId(u);if(id===sess.id)return txt('inv-m','Ese es tu propio usuario.');$('inv-c').value=await firmar(S.cfg.llave,{u:id,r:'i',x:Date.now()+7*864e5});$('inv-r').hidden=false;$('inv-r').dataset.u=u;
    cfg({inv:[...(S.cfg.inv||[]).filter(i=>i.u!==u),{u,f:today()}]});invUI();txt('inv-m','Invitación lista para '+u+'. Vence en 7 días.')}catch(e){console.error(e);txt('inv-m','No se pudo crear la invitación.')}};
$('inv-env').onclick=async()=>{const t=textoInv($('inv-r').dataset.u,$('inv-c').value);
  if(matchMedia('(pointer:coarse)').matches&&navigator.share){try{await navigator.share({text:t});return}catch(e){if(e.name==='AbortError')return}}
  try{await navigator.clipboard.writeText(t);txt('inv-m','Mensaje copiado. Pégalo donde quieras enviarlo.')}catch{$('inv-c').select();txt('inv-m','Copia el código seleccionado.')}};
function invUI(){const l=S.cfg.inv||[];txt('inv-l',l.length?'Invitaste a: '+l.map(i=>i.u+' ('+(+i.f.slice(8))+' '+mname(i.f.slice(0,7),1)+(i.por?', pedida por '+i.por:'')+')').join(', ')+'.':'')}
let bitN=100;
function bitUI(){const g=$('bit-g').value,b=$('bit-q').value.trim().toLowerCase(),l=(S.log||[]).filter(x=>(!g||x.g===g)&&(!b||(x.a+' '+x.d).toLowerCase().includes(b))).sort((x,y)=>y.t-x.t);
  html('bit-l',l.slice(0,bitN).map(x=>'<li class="li"><div class="t"><b>'+esc(x.a)+'</b>'+(x.d?'<p class="sm">'+esc(x.d)+'</p>':'')+'<p class="mute sm">'+esc(new Date(x.t).toLocaleString('es',{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'}))+'</p></div></li>').join('')||'<li class="mute">'+(g||b?'No hay actividad con estos filtros.':'Aún no hay actividad registrada.')+'</li>');
  $('bit-mas').hidden=l.length<=bitN}
$('bit-g').onchange=$('bit-q').oninput=()=>{bitN=100;bitUI()};$('bit-mas').onclick=()=>{bitN+=100;bitUI()};
$('f-bit').onsubmit=e=>e.preventDefault();
$('bit-ver').onclick=()=>{$('d-cfg').close();edit=null;bitN=100;$('bit-g').value=$('bit-q').value='';bitUI();$('d-bit').showModal()};
function ctaUI(){$('co-p').value=$('co-file').value='';txt('co-m','');cargaUI();$('recf').hidden=demo||!S.cfg.llave;$('ap-2').hidden=$('ap-3').hidden=true;$('ap-req').value=$('ap-p').value='';txt('ap-m','');soli=null;txt('pr-est',sess?.rec?'Configuradas.':'Sin configurar: si olvidas la contraseña no podrás recuperar la cuenta.');$('invf').hidden=demo;if(!demo)permUI();$('inv-r').hidden=true;$('inv-u').value=$('inv-c').value='';txt('inv-m','');invUI();$('ctaf').hidden=demo;txt('cta-m','')}
function render(){
  if(gate())return;
  if(!sel)sel=cur();
  const ms=[...new Set([cur(),sel,...vals('movs').map(x=>x.date.slice(0,7))])].sort().reverse(),opt=ms.map(m=>`<option value="${m}">${mname(m)}</option>`).join('');
  for(const i of['mes','mes2']){if($(i).innerHTML!==opt)html(i,opt);$(i).value=sel}
  const b=base(),adv=advice(b),pl=plan(b,adv),save=sum(adv,x=>x.save),now=sel===cur(),mv=inM(sel),day=+today().slice(8);
  const planPay=pl.ds.map(d=>{const amt=pl.p.rows[0]?.[d.id]||0;return{...d,amt,due:Math.max(0,amt-d.paid),need:Math.max(0,Math.min(d.min,amt)-d.paid),dd:Math.min(d.day,lastDay(cur()))}}).map(d=>({...d,due:d.due<.5?0:d.due})).sort((x,y)=>x.dd-y.dd);
  const nat=(d,v)=>fmt(v/d.t,undefined,dcur(d)),eq=(d,v)=>dcur(d)===mon()?'':'<br><small class="mute">≈ '+fmt(v,0)+'</small>',sinT=[...new Set(vals('debts').filter(d=>!tc(d.cur)).map(dcur))];
  const fj=vals('fijos').sort((x,y)=>x.day-y.day),done=new Set(inM(cur()).map(x=>x.fijo)),fp=fj.filter(f=>!done.has(f.id));
  const empty=!vals('movs').length&&!fj.length&&!vals('debts').length;
  $('ini-xl').hidden=$('mov-xl').hidden=!!S.cfg.carga;
  $('inicio').hidden=!(ready&&(empty||(!demo&&(!b.inc||!vals('debts').length)&&vals('movs').length<5)));

  // resumen
  const got=sum(mv.filter(x=>x.t==='in'),x=>x.amt),gin=now?sum(fp.filter(f=>f.t==='in'),f=>f.amt):0,cash=sum(spend(mv).filter(x=>!x.card),x=>x.amt),card=sum(spend(mv).filter(x=>x.card),x=>x.amt),pd=sum(mv.filter(x=>x.cat==='deuda'),x=>x.amt),falta=now?sum(fp.filter(f=>f.t==='out'),f=>f.amt)+sum(planPay,d=>d.need):0;
  const free=got+gin-cash-pd-falta;
  txt('hlab',!ready?'Cargando tus datos…':now?(free<0?'Este mes te falta':'Libre este mes'):(free<0?'Te faltó':'Te sobró'));txt('hnum',ready?fmt(Math.abs(free),0):'');
  txt('hsub',!ready?'':empty?'Aún no hay nada anotado.':now?'Ya descuenta los gastos fijos y pagos mínimos que faltan.'+(card?' Las compras con tarjeta ('+fmt(card)+') suman a tu deuda.':''):'');
  const mx=Math.max(got+gin,cash,pd,falta,1);
  html('hbars',bar(gin?'Ingresos, con '+fmt(gin)+' por recibir':'Ingresos',got+gin,mx)+bar('Gastos pagados',cash,mx)+bar('Pagos a deudas',pd,mx)+(now?bar('Falta por pagar',falta,mx):''));
  const by={};for(const x of spend(mv)){const c=CAT[x.cat]?x.cat:'otros';by[c]=(by[c]||0)+x.amt}
  const cs=Object.entries(by).sort((x,y)=>y[1]-x[1]),bud=S.cfg.bud||{},cm=Math.max(...cs.map(([c,v])=>Math.max(v,bud[c]||0)),1);
  html('cats',cs.map(([c,v])=>bar(cname(c),v,cm,bud[c]&&v>bud[c],bud[c],bud[c]?(v>bud[c]?'Te pasaste '+fmt(v-bud[c])+' de tu tope de '+fmt(bud[c]):'Tope '+fmt(bud[c])):'',c)).join('')||'<p class="mute">Cuando anotes gastos verás aquí cuáles pesan más.</p>');
  const td=[];
  for(const d of planPay.filter(d=>d.need>.5)){const l=d.dd<day;if(l||d.dd-day<=10)td.push([l?0:1,li((l?'<span class="tag">Venció</span> ':'')+'Paga '+esc(nom(d)),(l?'Vencía':'Vence')+' el día '+d.dd+'. Lo mínimo es '+nat(d,d.min)+'.',nat(d,d.due),B('pago',d.id,'Registrar'))])}
  const tg=pl.order[0],tp=tg&&planPay.find(d=>d.id===tg.id);
  if(tp&&tp.need<=.5&&tp.due>0)td.push([2,li('Abona extra a '+esc(nom(tp)),pl.st==='b'?'Es tu saldo más chico.':'Es tu deuda con la tasa más alta: '+tp.rate.toFixed(1).replace('.0','')+'% anual.',nat(tp,tp.due),B('pago',tp.id,'Registrar'))]);
  if(adv[0])td.push([3,li('Baja '+esc(adv[0].n.toLowerCase()),'De '+fmt(adv[0].s)+' a '+fmt(adv[0].t)+' al mes.',fmt(adv[0].save),'<a href="#recortes">Ver todo</a>')]);
  const lf=fp.filter(f=>f.day<=day);if(lf.length)td.push([4,li('Registra '+lf.length+(lf.length===1?' movimiento fijo':' movimientos fijos'),esc(lf.map(f=>f.name).join(', ')),'','<a href="#movimientos">Ir</a>')]);
  if(b.inc&&b.sur<0)td.push([-1,li('Cierra un hueco de '+fmt(-b.sur)+' al mes','Gastos y pagos mínimos superan tu ingreso. Recorta antes de abonar extra, y si no alcanza, pide a tu banco renegociar.','','<a href="#recortes">Qué recortar</a>')]);
  html('todo',td.sort((x,y)=>x[0]-y[0]).slice(0,5).map(x=>x[1]).join('')||'<li class="mute">Nada pendiente por ahora.</li>');
  const six=[5,4,3,2,1,0].map(n=>addM(cur(),-n)).map(m=>{const a=inM(m);return[m,sum(a.filter(x=>x.t==='in'),x=>x.amt),sum(spend(a),x=>x.amt)]}),sm=Math.max(...six.flatMap(x=>[x[1],x[2]]),1);
  html('cols',six.map(([m,i,o])=>`<div title="${mname(m)}: ingresos ${fmt(i)}, gastos ${fmt(o)}"><s style="height:${i/sm*100}%"></s><s style="height:${o/sm*100}%"></s></div>`).join(''));
  html('colx',six.map(([m,i,o])=>`<span>${mname(m,1)}<br><b>${i||o?(i-o>=0?'+':'−')+new Intl.NumberFormat(CUR[mon()],{notation:'compact',maximumFractionDigits:1}).format(Math.abs(i-o)):''}</b></span>`).join(''));

  // movimientos
  html('fijos',fj.map(f=>li(esc(f.name),(f.t==='in'?'Ingreso':esc(cname(f.cat)))+', día '+f.day,(f.t==='in'?'+':'−')+fmt(f.amt),(done.has(f.id)?'<span class="mute sm">Registrado</span>':B('fijo-ok',f.id,'Registrar'))+B('fijo-ed',f.id,'Editar','x')+B('fijo-del',f.id,'Borrar','x'),f.t==='in'?'in':f.cat)).join('')||'<li class="mute">Aún no tienes ingresos ni gastos fijos.</li>');
  const q=$('q').value.trim().toLowerCase(),fc=$('fcat').value,lst=mv.filter(x=>(!fc||(fc==='in'?x.t==='in':x.t==='out'&&x.cat===fc))&&(!q||((x.note||'')+' '+(x.t==='in'?'ingreso':cname(x.cat))+' '+(S.debts[x.debt]?.name||'')+' '+(x.mo||'')+' '+(x.ao||'')+' '+x.amt).toLowerCase().includes(q))).sort((x,y)=>y.date.localeCompare(x.date)||y.id.localeCompare(x.id));
  txt('mtot',lst.length?lst.length+(lst.length===1?' movimiento':' movimientos')+': entró '+fmt(sum(lst.filter(x=>x.t==='in'),x=>x.amt))+', salió '+fmt(sum(lst.filter(x=>x.t==='out'),x=>x.amt)):'');
  html('movs',lst.map(x=>{const n=x.t==='in'?'Ingreso':x.cat==='deuda'?'Pago a '+(S.debts[x.debt]?nom({...S.debts[x.debt],id:x.debt}):'deuda'):cname(x.cat);return li(esc(x.note||n),+x.date.slice(8)+' '+mname(x.date.slice(0,7),1)+(x.note?', '+esc(n):'')+(x.card?', con '+esc(S.debts[x.card]?nom({...S.debts[x.card],id:x.card}):'tarjeta'):''),(x.t==='in'?'+':'−')+fmt(x.amt)+(x.mo?'<br><small class="mute">'+fmt(x.ao,undefined,x.mo)+'</small>':''),(x.cat==='deuda'?'':B('mov-ed',x.id,'Editar','x'))+B('mov-del',x.id,'Borrar','x'),x.t==='in'?'in':x.cat)}).join('')||'<li class="mute">No hay movimientos con estos filtros.</li>');

  // recortes
  txt('rlab',adv.length?'Podrías liberar al mes':'Recortes sugeridos');txt('rnum',adv.length?fmt(save,0):b.sp?'Vas bien':'Sin datos aún');
  const c1=S.cfg.cuts?pl:plan0(b,adv),dif=c1.wc.months&&c1.p.months?c1.wc.months-c1.p.months:0;
  txt('rsub',adv.length?(dif>0?'Si lo pones en tus deudas, terminas '+dur(dif)+' antes y pagas '+fmt(c1.wc.int-c1.p.int,0)+' menos de intereses.':c1.p.months&&!c1.wc.months?'Con ese dinero tus deudas sí se terminan de pagar: en '+dur(c1.p.months)+'.':'Es la suma de los recortes de abajo.'):b.sp?'Con lo anotado no hay un gasto que destaque.':'Anota tus gastos e ingresos y aquí verás qué bajar.');
  txt('rbase',!b.sp?'':(b.n?'Según tu promedio de '+(b.n===1?'el último mes completo':'los últimos '+b.n+' meses')+'.':'Según lo que llevas este mes; mejora con cada mes que anotes.')+(b.inc?'':' Agrega tu ingreso para afinar las sugerencias.'));
  html('adv',adv.map(a=>`<li class="li">${ic(a.c)}<div class="t"><h3>${a.n}: de ${fmt(a.s)} a ${fmt(a.t)}</h3><p>${esc(a.why)}</p><p class="mute">${a.tip}</p></div><span class="amt">−${fmt(a.save)}</span>${a.own?'<span class="mute sm">Tope puesto</span>':`<button data-act="tope" data-id="${a.c}" data-v="${a.t}">Poner tope de ${fmt(a.t)}</button>`}</li>`).join('')||'<li class="mute">Nada que recortar por ahora.</li>');
  if(!$('tops').contains(document.activeElement))html('tops',CATS.map(([c,n])=>`<li class="li">${ic(c)}<div class="t"><label for="top-${c}">${n}</label><small class="mute">Gastas ${fmt(b.cats[c]||0)} al mes</small></div><input id="top-${c}" data-top="${c}" type="number" min="0" step="any" inputmode="decimal" placeholder="Sin tope" style="width:140px" value="${bud[c]||''}"></li>`).join(''));

  // deudas
  const porM={};for(const d of vals('debts'))if(d.bal>0)porM[dcur(d)]=(porM[dcur(d)]||0)+d.bal;const tot=sum(deudas(),d=>d.bal),has=pl.ds.length>0,p=pl.p,mi=pl.min;
  $('plan').hidden=!has;txt('dlab',has?'Debes en total':'Deudas');txt('dnum',has?fmt(tot,0):vals('debts').length?'Sin deuda':'Ninguna');
  txt('dsub',!has?'Agrega tus tarjetas y préstamos para ver cuánto pagar a cada uno.':p.months?'Con este plan terminas en '+mname(addM(cur(),p.months-1))+'. La primera en salir es '+nom([...pl.ds].sort((x,y)=>p.end[x.id]-p.end[y.id])[0])+'.':'Con estos pagos la deuda no se termina: los intereses crecen más rápido. Hace falta abonar más o bajar la tasa.');
  $('dmon').hidden=Object.keys(porM).length<2&&!sinT.length;txt('dmon',(Object.keys(porM).length>1?'Por moneda: '+Object.entries(porM).map(([c,v])=>fmt(v,undefined,c)).join(' y ')+'. El total usa tu tasa de cambio.':'')+(sinT.length?' Falta la tasa de cambio de '+sinT.join(', ')+': esas deudas no están en el plan. Escríbela en Ajustes.':''));
  txt('dwhy',!has?'':'Paga el mínimo de todas y pon todo el extra en '+nom(tg)+(pl.st==='b'?', tu saldo más chico.':', la de tasa más alta.')+(pl.extra?'':' Hoy no hay extra disponible, así que cubre los mínimos.')+(b.n||S.cfg.extra!=null||!pl.extra?'':' Es un cálculo inicial: anota todos tus gastos del mes antes de pagar el extra.'));
  html('pay',planPay.map(d=>{const t=d.id===tg.id&&d.amt>d.min+.5;return li(esc(nom(d))+(t?' <span class="tag">Prioridad</span>':''),'Vence el día '+d.dd+'. '+(d.amt>d.min+.5?'Mínimo '+nat(d,d.min)+' más '+nat(d,d.amt-d.min)+' extra.':d.amt<d.min-.5?'Con esto queda saldada.':'Solo el mínimo.')+(d.paid?' Ya pagaste '+nat(d,d.paid)+'.':''),d.due?nat(d,d.due)+eq(d,d.due):'Listo',B('pago',d.id,'Registrar pago',d.due?'':'x'),d.type==='card'?'deuda':'loan')}).join('')||'<li class="mute">No tienes pagos pendientes.</li>');
  $('st-'+pl.st).checked=true;if(document.activeElement!==$('extra'))$('extra').value=S.cfg.extra!=null?S.cfg.extra:pl.extra;
  $('auto').hidden=S.cfg.extra==null;$('cuts').checked=!!S.cfg.cuts;txt('cutst','Sumar los recortes sugeridos ('+fmt(save,0)+')');
  txt('xwhy',S.cfg.extra!=null?'Extra total del plan: '+fmt(pl.extra)+' al mes.':b.inc?(b.sur+pl.cut>0?'Recomendado: 80% de lo que te sobra al mes. El otro 20% déjalo como fondo para imprevistos.':'No sobra dinero después de gastos y mínimos, por eso el extra es cero.'):'Agrega tu ingreso para calcular un extra recomendado, o escribe el tuyo.');
  const K=(n,l)=>`<div><div class="big">${n}</div><span class="mute">${l}</span></div>`;
  html('kp',has?K(p.months?dur(p.months):'Nunca','con tu plan')+K(mi.months?dur(mi.months):'Nunca','pagando solo mínimos')+K(p.months?fmt(p.int,0):'—','de intereses con tu plan')+(p.months&&mi.months?K(fmt(Math.max(0,mi.int-p.int),0),'de intereses que te ahorras'):''):'');
  const hz=p.months?Math.min(Math.max(p.months,mi.months||600),Math.ceil(p.months*2.5),600):120;
  series=has?{a:p.bal,b:mi.bal,n:Math.max(2,hz)}:null;draw();
  html('cal',has?'<thead><tr><th>Mes</th>'+pl.ds.map(d=>`<th>${esc(nom(d))}</th>`).join('')+'<th>Queda</th></tr></thead><tbody>'+p.rows.slice(0,60).map((r,i)=>`<tr><td>${mname(addM(cur(),i))}</td>${pl.ds.map(d=>`<td>${r[d.id]?fmt(r[d.id],0):'–'}</td>`).join('')}<td><b>${fmt(p.bal[i+1],0)}</b></td></tr>`).join('')+'</tbody>':'');
  html('debts',vals('debts').sort((x,y)=>(x.grp||x.id).localeCompare(y.grp||y.id)||y.bal*tc(y.cur)-x.bal*tc(x.cur)).map(d=>{const u=d.type==='card'&&d.limit?d.bal/d.limit*100:0,i=d.bal*d.rate/1200;return li(esc(nom(d)),(d.type==='card'?'Tarjeta':'Préstamo')+', '+(+d.rate.toFixed(2))+'% anual. Te cuesta '+fmt(i,undefined,dcur(d))+' de interés al mes.'+(d.bal>0&&d.min<=i?' <b>El mínimo no cubre el interés: la deuda crece.</b>':'')+(u?' Usas '+Math.round(u)+'% del límite'+(u>30?'; conviene bajar de 30%.':'.'):'')+cambioTxt(d),fmt(d.bal,undefined,dcur(d))+(tc(d.cur)?eq(d,d.bal*tc(d.cur)):''),B('tasa',d.id,'Cambiar tasa','x')+B('deuda-ed',d.id,'Editar','x')+B('deuda-del',d.id,'Borrar','x'),d.type==='card'?'deuda':'loan')}).join('')||'<li class="mute">Aún no agregas deudas.</li>');
  renderHist()}
const cambioTxt=d=>{const h=histo(d),u=h.at(-1),a=h.at(-2);return a&&a.r!==u.r?' Pasó de '+pct(a.r)+' a '+pct(u.r)+' el '+fdia(u.f)+'.':''};
/* ---- historial: ingresos, gastos, pagos y tasas ---- */
let hs=null;
function renderHist(){
  const all=vals('movs').filter(x=>x.date.slice(0,7)<=cur()),n=+$('hper').value||60,first=all.reduce((a,x)=>x.date<a?x.date:a,today()).slice(0,7);
  let ini=addM(cur(),1-n);if(first>ini)ini=first;if(ini>addM(cur(),-2))ini=addM(cur(),-2);
  const ms=[],M={};for(let m=ini;m<=cur();m=addM(m,1)){ms.push(m);M[m]={m,i:0,g:0,p:0,t:0}}
  const pd={},ct={};for(const x of all){const o=M[x.date.slice(0,7)];if(!o)continue;
    if(x.t==='in')o.i+=x.amt;else if(x.cat==='deuda'){o.p+=x.amt;const k=S.debts[x.debt]?x.debt:'';(pd[k]||=[0,0])[0]+=x.amt;pd[k][1]++}
    else{x.card?o.t+=x.amt:o.g+=x.amt;const k=CAT[x.cat]?x.cat:'otros';ct[k]=(ct[k]||0)+x.amt}}
  const L=ms.map(m=>M[m]),T=k=>sum(L,o=>o[k]),i=T('i'),g=T('g'),p=T('p'),t=T('t'),q=i-g-p,hay=i+g+p+t>0;
  txt('hhl',hay?(q<0?'Te faltó':'Te quedó'):'Tu historial');txt('hhn',hay?fmt(Math.abs(q),0):'Sin datos aún');
  txt('hhs',hay?'Ingresos menos gastos pagados y pagos a deudas, de '+mname(ini)+' a hoy.':'Cuando anotes ingresos, gastos y pagos, aquí verás cómo cambian mes a mes.');
  const K=(v,l)=>'<div><div class="big">'+fmt(v,0)+'</div><span class="mute">'+l+'</span></div>';
  html('hkp',K(i,'de ingresos')+K(g,'de gastos pagados')+K(p,'pagados a deudas')+(t?K(t,'en compras con tarjeta'):''));
  txt('hnt',t?'Las compras con tarjeta suman a tu deuda y no salen de tu dinero hasta que las pagas; por eso van aparte.':'');
  html('htab','<thead><tr><th>Mes</th><th>Ingresos</th><th>Gastos</th><th>Pagos a deudas</th><th>Quedó</th>'+(t?'<th>Compras con tarjeta</th>':'')+'</tr></thead><tbody>'+[...L].reverse().map(o=>{const z=o.i-o.g-o.p;return'<tr><td>'+mname(o.m)+'</td>'+[o.i,o.g,o.p].map(v=>'<td>'+(v?fmt(v,0):'–')+'</td>').join('')+'<td><b>'+(z<0?'−':'')+fmt(Math.abs(z),0)+'</b></td>'+(t?'<td>'+(o.t?fmt(o.t,0):'–')+'</td>':'')+'</tr>'}).join('')+'</tbody>');
  const P=Object.entries(pd).sort((x,y)=>y[1][0]-x[1][0]),pm=Math.max(...P.map(x=>x[1][0]),1);
  html('hpag',P.map(([k,[v,c]])=>bar(k?nom({...S.debts[k],id:k}):'Deudas borradas',v,pm,0,0,c+(c===1?' pago':' pagos'))).join('')||'<p class="mute">No hay pagos a deudas en este periodo.</p>');
  const C=Object.entries(ct).sort((x,y)=>y[1]-x[1]),cm=Math.max(...C.map(x=>x[1]),1);
  html('hcat',C.map(([k,v])=>bar(cname(k),v,cm,0,0,'',k)).join('')||'<p class="mute">No hay gastos en este periodo.</p>');
  html('htas',vals('debts').sort((x,y)=>(x.grp||x.id).localeCompare(y.grp||y.id)).map(d=>{const H=histo(d);return'<li class="li"><div class="t"><h3>'+esc(nom(d))+'</h3><p class="mute sm">Hoy: '+pct(d.rate)+' anual'+(d.type==='loan'?', cuota '+fmt(d.min,undefined,dcur(d)):'')+'.'+(H.length<2?' Sin cambios registrados.':'')+'</p></div>'+B('tasa',d.id,'Cambiar tasa')+(H.length<2?'':'<svg class="hr" data-hr="'+esc(d.id)+'" role="img" aria-label="Tasa anual de '+esc(nom(d))+' en el tiempo"></svg>'+listaTasas(d,5))+'</li>'}).join('')||'<li class="mute">Aún no agregas deudas.</li>');
  hs=L;drawH()}
/* cambios de tasa, del más reciente al más viejo */
function listaTasas(d,max,borrar){const H=histo(d);return'<ul class="tl">'+H.map((e,i)=>{const a=H[i-1],n=v=>fmt(v,undefined,dcur(d)),dr=a?Math.round((e.r-a.r)*100)/100:0;
  const c=e.m==null?'':!a||a.m==null||a.m===e.m?(a&&dr?'':'cuota '+n(e.m)):'cuota de '+n(a.m)+' a '+n(e.m);
  return'<li><b>'+(!a||!dr?pct(e.r):pct(a.r)+' → '+pct(e.r))+'</b><span>'+[dr?(dr>0?'subió ':'bajó ')+String(Math.abs(dr))+(Math.abs(dr)===1?' punto':' puntos'):'',c].filter(Boolean).join(', ')+'</span><span class="mute">'+(e.f?'Desde '+esc(fdia(e.f)):'Inicial')+'</span>'+(borrar&&H.length>1?'<button type="button" class="x" data-act="tasa-del" data-id="'+esc(d.id)+'" data-f="'+esc(e.f)+'">Borrar</button>':'')+'</li>'}).reverse().slice(0,max).join('')+'</ul>'+(H.length>max?'<p class="mute sm">Hay '+(H.length-max)+' más en «Cambiar tasa».</p>':'')}
function drawH(hov){
  for(const v of document.querySelectorAll('svg[data-hr]'))drawR(v);
  const sv=$('hsvg'),w=sv.clientWidth;if(!w||!hs)return;
  const n=hs.length,H=240,l=52,r=4,t=14,bt=26,mx=Math.max(...hs.flatMap(o=>[o.i,o.g,o.p]),1)*1.04,gw=(w-l-r)/n,bw=Math.max(1.5,Math.min(18,(gw*.78-4)/3)),Y=v=>t+(1-v/mx)*(H-t-bt),cp=new Intl.NumberFormat(CUR[mon()],{notation:'compact',maximumFractionDigits:1});
  let g='';for(const k of[0,.5,1]){const v=mx/1.04*k,y=Y(v);g+='<path d="M'+l+' '+y+'H'+(w-r)+'" stroke="var(--line)"/><text x="'+(l-8)+'" y="'+(y+4)+'" text-anchor="end" style="fill:var(--mute)">'+cp.format(v)+'</text>'}
  if(hov!=null)g+='<rect x="'+(l+hov*gw)+'" y="'+t+'" width="'+gw+'" height="'+(H-t-bt)+'" fill="var(--soft)"/>';
  const k=Math.ceil((n>12?52:34)/gw);
  hs.forEach((o,i)=>{const x0=l+i*gw+(gw-bw*3-4)/2;['i','g','p'].forEach((c,j)=>{if(!(o[c]>0))return;const x=x0+j*(bw+2),y=Y(o[c]),b=Y(0),q=Math.min(4,bw/2,b-y);g+='<path d="M'+x+' '+b+'V'+(y+q)+'q0 '+-q+' '+q+' '+-q+'h'+(bw-2*q)+'q'+q+' 0 '+q+' '+q+'V'+b+'Z" fill="var(--c'+(j+1)+')"/>'});
    if((n-1-i)%k===0)g+='<text x="'+Math.min(w-r-(n>12?20:12),l+(i+.5)*gw)+'" y="'+(H-7)+'" text-anchor="middle">'+mname(o.m,1)+(n>12?' '+o.m.slice(2,4):'')+'</text>'});
  sv.innerHTML=g;const T=$('htip');T.hidden=hov==null;
  if(hov!=null){const o=hs[hov];T.innerHTML=[mname(o.m),'Ingresos '+fmt(o.i,0),'Gastos '+fmt(o.g,0),'Pagos '+fmt(o.p,0)].map(esc).join('<br>');T.style.left=Math.max(0,Math.min(l+(hov+.5)*gw-T.offsetWidth/2,w-T.offsetWidth))+'px'}}
/* una línea escalonada por deuda: la tasa vale igual hasta el siguiente cambio */
function drawR(sv){const d=S.debts[sv.dataset.hr],w=sv.clientWidth;if(!d||!w)return;const h=histo(d),D=x=>Date.parse(x+'T00:00:00'),fin=D(today()),p0=D((h.find(e=>e.f)||{f:today()}).f),sp=Math.max(fin-p0,30*864e5),a=h[0].f?p0:p0-sp*.3,b=Math.max(fin,a+30*864e5);
  const rs=h.map(e=>e.r),lo=Math.min(...rs),hi=Math.max(...rs),pa=(hi-lo)*.15||1,X=t=>4+(t-a)/(b-a)*(w-14),Y=v=>28+(1-(v-lo+pa)/(hi-lo+2*pa))*62;let g='<path d="M4 98H'+(w-10)+'" stroke="var(--line)"/>',P='',ult=-99;
  h.forEach((e,i)=>{const x=e.f?X(D(e.f)):X(a),y=Y(e.r),fx=h[i+1]?X(D(h[i+1].f)):X(b);P+=(i?'V'+y:'M'+x+' '+y)+'H'+fx;const f=i===h.length-1,tx=f&&fx-x<52?Math.max(x,fx-48):x+(i?5:0);if(f||(fx-x>50&&tx-ult>56)){g+='<text x="'+tx+'" y="'+(y-8)+'" style="font-weight:700">'+pct(e.r)+'</text>';ult=tx}});
  const ini=h[0].f||h.find(e=>e.f)?.f||'';g+='<path d="'+P+'" fill="none" stroke="var(--c1)" stroke-width="2"/><circle cx="'+X(b)+'" cy="'+Y(h.at(-1).r)+'" r="4" fill="var(--c1)" stroke="var(--card)" stroke-width="2"/><text x="'+X(p0)+'" y="116" style="fill:var(--mute)"'+(X(p0)>w-120?' text-anchor="end"':'')+'>'+esc(fdia(ini))+'</text>'+(X(p0)<w-170?'<text x="'+(w-10)+'" y="116" text-anchor="end" style="fill:var(--mute)">hoy</text>':'');sv.innerHTML=g}
function plan0(b,adv){const o=S.cfg;S.cfg={...o,cuts:true};const r=plan(b,adv);S.cfg=o;return r}
function draw(hov){
  const sv=$('chart').firstElementChild,w=sv.clientWidth;if(!w||!series)return;
  const h=270,l=4,r=12,t=26,bt=26,{a,b,n}=series,v=(s,i)=>i<s.length?s[i]:0,mx=Math.max(...a.slice(0,n+1),...b.slice(0,n+1),1)*1.05;
  const X=i=>l+i/n*(w-l-r),Y=y=>t+(1-y/mx)*(h-t-bt),P=s=>Array.from({length:n+1},(_,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(v(s,i)).toFixed(1)).join('');
  const k=Math.max(1,Math.ceil(n/Math.max(2,Math.floor(w/110))));let g='';
  for(const f of[.5,1]){const y=Y(mx/1.05*f);g+=`<path d="M${l} ${y}H${w-r}" stroke="var(--line)"/><text x="${w-r}" y="${y-5}" text-anchor="end" style="fill:var(--mute)">${fmt(mx/1.05*f,0)}</text>`}
  for(let i=0;i<=n-k*.5;i+=k){const m=addM(cur(),i);g+=`<text x="${X(i)}" y="${h-6}">${mname(m,1)} ${m.slice(2,4)}</text>`}
  const ia=Math.round(n*.16);
  sv.innerHTML=g+`<path d="${P(a)}L${X(n)} ${Y(0)}L${X(0)} ${Y(0)}Z" fill="var(--bar)" fill-opacity=".35" stroke="var(--bar)" stroke-width="2"/><path d="${P(b)}" fill="none" stroke="var(--ink)" stroke-width="2"/><path d="M${l} ${Y(0)}H${w-r}" stroke="var(--mute)"/><text x="${X(0)+10}" y="${Y(0)-12}" style="font-weight:700">Con tu plan</text>`+(hov!=null?`<path d="M${X(hov)} ${t}V${Y(0)}" stroke="var(--ink)"/>`:'');
  const T=$('tip');T.hidden=hov==null;
  if(hov!=null){T.textContent=(hov?'Tras '+dur(hov):'Hoy')+': plan '+fmt(v(a,hov),0)+', solo mínimos '+fmt(v(b,hov),0);T.style.left=Math.max(0,Math.min(X(hov)-T.offsetWidth/2,w-T.offsetWidth))+'px'}
}
{const ch=$('chart');ch.onpointermove=e=>{if(series){const q=ch.getBoundingClientRect();draw(Math.max(0,Math.min(series.n,Math.round((e.clientX-q.left-4)/(q.width-16)*series.n))))}};ch.onpointerleave=()=>draw();
const ro=new ResizeObserver(()=>draw());ro.observe(ch)}
{const ch=$('hchart');ch.onpointermove=e=>{if(hs){const q=ch.getBoundingClientRect(),i=Math.floor((e.clientX-q.left-52)/(q.width-56)*hs.length);drawH(i>=0&&i<hs.length?i:undefined)}};ch.onpointerleave=()=>drawH();new ResizeObserver(()=>drawH()).observe(ch)}
$('hper').onchange=()=>renderHist();
ch_note();function ch_note(){const p=document.createElement('p');p.className='sm';p.innerHTML='<span class="key"></span>Con tu plan &nbsp; <span class="key l"></span>Pagando solo mínimos';$('chart').before(p)}

/* ---- formularios ---- */
const catOpts=CATS.map(c=>`<option value="${c[0]}">${c[1]}</option>`).join('');
html('mov-cat',catOpts);html('fijo-cat',catOpts);html('fcat','<option value="">Todas</option><option value="in">Ingresos</option>'+catOpts+'<option value="deuda">Pago de deudas</option>');
html('cfg-cur',Object.keys(CUR).map(c=>`<option value="${c}">${c}, ${new Intl.DisplayNames('es',{type:'currency'}).of(c)}</option>`).join(''));
const fill=(p,o)=>{for(const[k,v]of Object.entries(o))$(p+'-'+k).value=v??''};
function cards(id){const l=vals('debts').filter(d=>d.type==='card'&&cabeza(d).id===d.id),d=S.debts[id];html('mov-card','<option value="">Efectivo o débito</option>'+l.map(d=>`<option value="${esc(d.id)}">${esc(d.name)}</option>`).join(''));$('mov-card').value=d?cabeza({...d,id}).id:''}
const monOpts=l=>[...new Set(l)].map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join('');
function monedaEn(i,l,v){html(i,monOpts(v&&!l.includes(v)&&tc(v)?[...l,v]:l));if(v&&tc(v))$(i).value=v;$(i).parentNode.hidden=$(i).options.length<2}
/* saldos de una deuda: uno por moneda */
let nds=0;
function addSaldo(d){const n=nds++,b=mon(),usadas=[...document.querySelectorAll('#saldos .saldo select[data-c]')].map(x=>x.value),c=d?dcur(d):!usadas.length?b:[b,'USD','EUR','DOP'].find(x=>!usadas.includes(x))||'MXN';
  const el=document.createElement('fieldset');el.className='pin saldo';el.dataset.id=d?.id||'';el.dataset.n=n;
  el.innerHTML=`<legend>Saldo</legend><div class="two"><label>Moneda<select id="ds-c-${n}" data-c>${Object.keys(CUR).map(x=>`<option${x===c?' selected':''}>${x}</option>`).join('')}</select></label><label>Lo que debes hoy<input id="ds-bal-${n}" type="number" min="0" step="any" inputmode="decimal" required value="${d?+d.bal:''}"></label></div>
<div class="two"><label>Tasa de interés (%)<input id="ds-rate-${n}" type="number" min="0" max="999" step="any" inputmode="decimal" required value="${d?+d.rate:''}"></label><label>La tasa es<select id="ds-per-${n}"><option value="1">Anual</option><option value="12">Mensual</option></select></label></div>
<div class="two"><label>Pago mínimo o cuota<input id="ds-min-${n}" type="number" min="0" step="any" inputmode="decimal" required value="${d?+d.min:''}"></label><label data-lim>Límite (opcional)<input id="ds-limit-${n}" type="number" min="0" step="any" inputmode="decimal" value="${d?.limit?+d.limit:''}"></label></div>
<label data-tc><span></span><input id="ds-tc-${n}" type="number" min="0.000001" step="any" inputmode="decimal"></label><button type="button" class="x" data-quitar>Quitar este saldo</button>`;
  $('saldos').append(el);saldoUI(el,true);sync()}
function saldoUI(el,nuevo){const n=el.dataset.n,c=$('ds-c-'+n).value,x=c!==mon(),l=el.querySelector('[data-tc]');l.hidden=!x;$('ds-tc-'+n).required=x;l.querySelector('span').textContent='¿Cuánto vale 1 '+c+' en '+mon()+'?';if(nuevo||x)$('ds-tc-'+n).value=x&&tc(c)||''}
$('saldos').addEventListener('change',e=>{if('c' in e.target.dataset)saldoUI(e.target.closest('.saldo'))});
$('saldos').addEventListener('click',e=>{if('quitar' in e.target.dataset){e.target.closest('.saldo').remove();sync()}});
$('saldo-mas').onclick=()=>addSaldo();
function sync(){const i=$('mov-t').value==='in';$('mov-lc').hidden=i;$('mov-lk').hidden=i||$('mov-card').options.length<2;{const k=$('deuda-type').value==='card',l=document.querySelectorAll('#saldos .saldo');$('deuda-l4l').hidden=$('saldo-mas').hidden=!k;l.forEach(x=>{x.querySelector('[data-lim]').hidden=!k;x.querySelector('[data-quitar]').hidden=l.length<2})}$('fijo-lc').hidden=edit?.t==='in'}
$('mov-t').onchange=$('deuda-type').onchange=sync;
function open(k,e){if(locked)return;if(!ready)return toast('Espera a que carguen tus datos');edit=e;$('f-'+k).reset();$('f-'+k).querySelector('.mal')?.remove();const o=e?.id&&S[{mov:'movs',fijo:'fijos',deuda:'debts'}[k]]?.[e.id];
  if(k==='mov'){cards(o?.card);txt('mov-h',o?'Editar movimiento':'Anotar movimiento');monedaEn('mov-cur',conTasa(),o?.mo);fill('mov',o?{t:o.t,amt:o.mo&&tc(o.mo)?o.ao:o.amt,date:o.date,cat:o.cat||'otros',note:o.note}:{date:today(),cat:'super'})}
  if(k==='fijo'){txt('fijo-h',(o?'Editar ':'Nuevo ')+(e.t==='in'?'ingreso':'gasto')+' fijo');fill('fijo',o?{name:o.name,amt:o.amt,day:o.day,cat:o.cat||'viv'}:{day:1})}
  if(k==='deuda'){txt('deuda-h',o?'Editar deuda':'Nueva deuda');$('saldos').textContent='';if(o){fill('deuda',{type:o.type,name:o.name,day:o.day,l4:o.l4||''});hermanas({...o,id:e.id}).forEach(addSaldo)}else addSaldo()}
  if(k==='pago'){{const d=S.debts[e.id];txt('pago-h','Pago a '+nom({...d,id:e.id}));monedaEn('pago-cur',[dcur(d),...conTasa()],dcur(d))}fill('pago',{amt:e.amt?Math.round(e.amt*100)/100:'',date:today()})}
  if(k==='tasa'){const d=S.debts[e.id];txt('tasa-h','Tasa de '+nom({...d,id:e.id}));$('tasa-lm').hidden=d.type!=='loan';$('tasa-date').max=today();fill('tasa',{rate:'',per:'1',date:today(),min:d.type==='loan'?+d.min:''});tasaUI()}
  if(k==='cfg'){ctaUI();$('cfg-cur').value=mon();tasasUI();let v='auto';try{v=localStorage.getItem('vista')||v}catch{}$('cfg-vista').value=v}
  if(k==='bank'){$('bank-from').value=S.cfg.bank||'';bankUI();step(null)}
  sync();$('d-'+k).showModal()}
const conTarjeta=(o,id,v,c)=>{o.card=enMoneda(id,c);const d=S.debts[o.card];if(d&&dcur(d)!==mon())o.ad=aDeuda(v,c,d)};
const onsub=(k,f,mal)=>{$('f-'+k).onsubmit=e=>{e.preventDefault();if(!ready)return toast('Espera a que carguen tus datos');const no=mal?.(),F=$('f-'+k);F.querySelector('.mal')?.remove();if(no){const p=document.createElement('p');p.className='mal';p.setAttribute('role','alert');p.textContent=no;F.append(p);p.scrollIntoView({block:'nearest'});return}f();$('d-'+k).close();$('f-'+k).reset();edit=null}};
onsub('mov',()=>{const t=$('mov-t').value,c=$('mov-cur').value||mon(),v=num('mov-amt'),old=S.movs[edit?.id],o={t,...(old&&old.mo===c&&old.ao===v?{amt:old.amt,mo:c,ao:v}:dinero(v,c)),date:$('mov-date').value,note:$('mov-note').value.trim()};if(t==='out'){o.cat=$('mov-cat').value;if($('mov-card').value)conTarjeta(o,$('mov-card').value,v,c)}for(const k of['fijo','nb','src'])if(old?.[k])o[k]=old[k];setMov(edit?.id||newId(),o);sel=o.date.slice(0,7);toast('Guardado')});
onsub('fijo',()=>{const o={t:edit.t,name:$('fijo-name').value.trim(),amt:num('fijo-amt'),day:num('fijo-day')};if(o.t==='out')o.cat=$('fijo-cat').value;put('fijos',edit.id||newId(),o)});
onsub('deuda',()=>{const y=$('deuda-type').value,filas=[...document.querySelectorAll('#saldos .saldo')].slice(0,y==='card'?99:1),g=(edit?.id&&(S.debts[edit.id].grp||edit.id))||newId(),antes=edit?.id?hermanas({...S.debts[edit.id],id:edit.id}).map(d=>d.id):[],tasas={...S.cfg.tc},ids=[];
  filas.forEach((el,i)=>{const n=el.dataset.n,c=$('ds-c-'+n).value,id=el.dataset.id||(i||S.debts[g]?newId():g),o={type:y,name:$('deuda-name').value.trim(),cur:c,grp:g,bal:num('ds-bal-'+n),rate:Math.round(num('ds-rate-'+n)*num('ds-per-'+n)*1e4)/1e4,min:num('ds-min-'+n),day:num('deuda-day')};
    if(y==='card'&&num('ds-limit-'+n))o.limit=num('ds-limit-'+n);if(y==='card'&&$('deuda-l4').value)o.l4=$('deuda-l4').value;if(c!==mon())tasas[c]=num('ds-tc-'+n);ids.push(id);put('debts',id,guardaTasa(S.debts[id],o))});
  antes.filter(i=>!ids.includes(i)).forEach(i=>put('debts',i,null));if(JSON.stringify(tasas)!==JSON.stringify(S.cfg.tc||{}))cfg({tc:tasas})},()=>{
  const l=[...document.querySelectorAll('#saldos .saldo')],c=l.map(x=>$('ds-c-'+x.dataset.n).value);if(new Set(c).size<c.length)return'Hay dos saldos en la misma moneda. Deja uno por moneda.';
  if(l.some(x=>num('ds-bal-'+x.dataset.n)>0&&!num('ds-min-'+x.dataset.n)))return'Escribe el pago mínimo de cada saldo pendiente.'});
onsub('pago',()=>{const d=S.debts[edit.id],v=num('pago-amt'),c=$('pago-cur').value||dcur(d);if(!d)return;setMov(newId(),{t:'out',cat:'deuda',debt:edit.id,...dinero(v,c),app:Math.min(aDeuda(v,c,d),d.bal),date:$('pago-date').value,note:''});toast('Pago anotado')},()=>S.debts[edit.id]&&!tc(S.debts[edit.id].cur)?'Falta la tasa de cambio de '+dcur(S.debts[edit.id])+'. Escríbela en Ajustes.':'');
/* cambio de tasa con fecha; una fecha anterior sirve para completar el historial */
const nuevaTasa=()=>Math.round(num('tasa-rate')*num('tasa-per')*1e4)/1e4;
function tasaUI(){const d=S.debts[edit?.id];if(!d)return;const l=d.type==='loan';txt('tasa-hoy','Hoy: '+pct(d.rate)+' anual'+(l?', cuota '+fmt(d.min,undefined,dcur(d)):'')+'.');
  const v=$('tasa-rate').value===''?null:nuevaTasa(),f=$('tasa-date').value,u=histo(d).at(-1),i=v==null?0:(v-d.rate)*d.bal/1200;
  txt('tasa-ef',v==null?'':f<u.f?'Hay un cambio más reciente, del '+fdia(u.f)+': este solo completa el historial.':Math.abs(i)<.005?'':'Con '+pct(v)+' anual pagarás cerca de '+fmt(Math.abs(i),undefined,dcur(d))+(i>0?' más':' menos')+' de interés al mes.'+(l&&d.bal>0&&num('tasa-min')<=d.bal*v/1200?' Ojo: esa cuota no cubre el interés.':''));
  html('tasa-l',listaTasas({...d,id:edit.id},200,true))}
$('tasa-rate').oninput=$('tasa-per').onchange=$('tasa-date').onchange=$('tasa-min').oninput=tasaUI;
const cambiaTasa=(id,h,a,t)=>{const old=S.debts[id],d=conTasas(old,h);enSilencio(()=>put('debts',id,d));anota('debts',a,t);return()=>{enSilencio(()=>put('debts',id,old));anota('debts','Deshizo un cambio de tasa','de '+nom({...old,id}))}};
onsub('tasa',()=>{const id=edit.id,d=S.debts[id],l=d.type==='loan',f=$('tasa-date').value,v=nuevaTasa(),e={f,r:v,...(l&&{m:num('tasa-min')})},a=histo(d).findLast(x=>x.f<=f);
  toast(nom({...d,id})+': '+pct(v)+' anual desde el '+fdia(f),cambiaTasa(id,ponTasa(histo(d),e),'Cambió la tasa',nom({...d,id})+': '+(a?pct(a.r)+' → ':'')+pct(v)+' anual'+(l&&a?.m!==e.m?', cuota '+fmt(e.m,undefined,dcur(d)):'')+', desde el '+fdia(f)))},()=>{
  const d=S.debts[edit?.id],f=$('tasa-date').value,l=d?.type==='loan';if(!d)return'Esa deuda ya no existe.';if(f>today())return'La fecha no puede ser futura. Regístralo el día que empiece.';if(l&&d.bal>0&&!num('tasa-min'))return'Escribe la cuota.';
  const a=histo(d).findLast(x=>x.f<=f);if(a&&a.r===nuevaTasa()&&(!l||a.m==null||a.m===num('tasa-min')))return'Esa ya era la tasa en esa fecha. No hay nada que cambiar.'});
onsub('cfg',()=>{vista($('cfg-vista').value);draw();const n=$('cfg-cur').value,o={cur:n},t={};
  for(const i of document.querySelectorAll('#tasas input[data-x]')){const v=parseFloat(i.value);if(v>0)t[i.dataset.x]=v}
  const xc=$('tc-mas').value,xv=num('tc-val');if(xc&&xc!==mon()&&xv>0)t[xc]=xv;
  if(n===mon())o.tc=t;else{o.tc={};if(t[n]){for(const c in t)if(c!==n)o.tc[c]=t[c]/t[n];o.tc[mon()]=1/t[n];enSilencio(()=>convertir(n,t[n],o))}}cfg(o)});
/* cambia la moneda principal: pasa a la nueva todo lo anotado. v = cuánto vale 1 de la nueva en la anterior */
function convertir(n,v,o){const a=mon(),x=k=>r2(k/v);
  for(const d of vals('debts'))if(!d.cur){const{id,...y}=d;put('debts',id,{...y,cur:a})}
  for(const m of vals('movs')){const{id,...y}=m,z={...y};if(m.card&&m.ad==null)z.ad=m.amt;if(m.debt&&m.app==null)z.app=m.amt;
    if(m.mo===n){z.amt=m.ao;delete z.mo;delete z.ao}else{z.amt=x(m.amt);if(!m.mo){z.mo=a;z.ao=m.amt}}put('movs',id,z)}
  for(const g of vals('fijos')){const{id,...y}=g;put('fijos',id,{...y,amt:x(g.amt)})}
  if(S.cfg.extra!=null)o.extra=x(S.cfg.extra);if(S.cfg.bud)o.bud=Object.fromEntries(Object.entries(S.cfg.bud).map(([k,b])=>[k,b>0?x(b):b]))}
function tasasUI(){const l=[...new Set([...Object.keys(S.cfg.tc||{}),...vals('debts').map(dcur)])].filter(c=>c!==mon());
  html('tasas',l.map(c=>`<label>1 ${esc(c)} en ${mon()}<input id="tc-${esc(c)}" data-x="${esc(c)}" type="number" min="0" step="any" inputmode="decimal" value="${tc(c)?+tc(c).toPrecision(8):''}"></label>`).join(''));
  html('tc-mas','<option value="">Ninguna</option>'+monOpts(Object.keys(CUR).filter(c=>c!==mon()&&!l.includes(c))));$('tc-val').value=''}
const del=(k,id,t)=>{const o=S[k][id];if(o&&put(k,id,null))toast(t,()=>put(k,id,o))};
const ACT={xl:()=>abrirCarga(),mov:()=>open('mov'),'mov-ed':id=>open('mov',{id}),'mov-del':id=>{const o=S.movs[id];if(o&&ready){setMov(id,null);toast('Movimiento borrado',()=>setMov(id,o))}},
'fijo-in':()=>open('fijo',{t:'in'}),'fijo-out':()=>open('fijo',{t:'out'}),'fijo-ed':id=>open('fijo',{id,t:S.fijos[id].t}),'fijo-del':id=>del('fijos',id,'Fijo borrado'),
'fijo-ok':id=>{const f=S.fijos[id],n=newId(),o={t:f.t,amt:f.amt,date:cur()+'-'+pad(Math.min(f.day,+today().slice(8))),note:f.name,fijo:id};if(f.cat)o.cat=f.cat;setMov(n,o);toast(f.name+' registrado',()=>setMov(n,null))},
deuda:()=>open('deuda'),'deuda-ed':id=>open('deuda',{id}),'deuda-del':id=>del('debts',id,'Deuda borrada'),
tasa:id=>open('tasa',{id}),'tasa-del':(id,e)=>{const d=S.debts[id],h=d&&histo(d),x=h?.find(y=>y.f===e.dataset.f);if(!x||h.length<2||!confirm('¿Borrar la tasa de '+pct(x.r)+(x.f?' del '+fdia(x.f):' inicial')+'? No se puede deshacer.'))return;cambiaTasa(id,h.filter(y=>y!==x),'Borró un cambio de tasa',nom({...d,id})+': '+pct(x.r)+(x.f?', del '+fdia(x.f):', inicial'));if(S.debts[id].type==='loan')$('tasa-min').value=S.debts[id].min;tasaUI()},
pago:id=>{const b=base(),p=plan(b,advice(b)),d=p.ds.find(x=>x.id===id);open('pago',{id,amt:d?Math.max(0,((p.p.rows[0][id]||0)-d.paid)/d.t):0})},
tope:(c,e)=>{const o=S.cfg.bud||{};cfg({bud:{...o,[c]:+e.dataset.v}});toast('Tope puesto',()=>cfg({bud:o}))},demo:()=>startDemo(),bank:()=>demo?toast('Sal del ejemplo para traer tus movimientos'):open('bank')};
document.addEventListener('click',e=>{const a=e.target.closest('[data-act]');if(a)ACT[a.dataset.act](a.dataset.id,a);if(e.target.closest('[data-close]')){e.target.closest('dialog').close();edit=null}});
$('badd').onclick=()=>open('mov');$('bcfg').onclick=()=>open('cfg');
$('mes').onchange=$('mes2').onchange=e=>{sel=e.target.value;render()};$('q').oninput=$('fcat').onchange=render;
$('tops').onchange=e=>{const c=e.target.dataset.top,v=parseFloat(e.target.value);cfg({bud:{...S.cfg.bud,[c]:v>0?v:0}})};
$('st-a').onchange=$('st-b').onchange=e=>cfg({st:e.target.value});$('cuts').onchange=e=>cfg({cuts:e.target.checked});
$('extra').onchange=e=>{const v=parseFloat(e.target.value);cfg({extra:v>=0?v:null})};$('auto').onclick=()=>cfg({extra:null});

/* ---- avisos del banco: correo o texto -> lector local -> revisión -> movimientos ---- */
let found=[],read=[];
const bs=t=>txt('bk-s',t),iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),NOM={google:'Gmail',microsoft:'Outlook'};
function bankUI(){const no=Object.keys(NOM).filter(p=>{const on=Correo.activo(p);$('bk-'+p).disabled=!on;return!on});txt('bk-no',no.length?'Falta activar la conexión con '+no.map(p=>NOM[p]).join(' y ')+'. Mientras tanto puedes pegar los avisos.':'')}
function step(l){found=l||[];$('bk1').hidden=!!l;$('bk2').hidden=$('bk-back').hidden=!l;$('bk-ok').hidden=!l?.length;if(!l)bs('')}
const WHY={permiso:'No se dio permiso para leer el correo, o ya venció. Intenta otra vez.',correo:'El servicio de correo no respondió bien. Intenta más tarde.'};
let ocupado=false;async function busy(fn){if(!ready||ocupado)return;ocupado=true;$('bk-paste').disabled=true;
  try{await fn()}catch(e){console.error(e);bs(WHY[e?.code]||'Algo falló al leer los avisos. Intenta de nuevo.')}finally{ocupado=false;$('bk-paste').disabled=false}}
const remitentes=()=>$('bank-from').value.toLowerCase().split(/[,;\s]+/).map(x=>x.replace(/[^a-z0-9@._+-]/g,'').replace(/^@/,'')).filter(x=>x.length>3&&x.includes('.'));
$('bk-back').onclick=()=>step(null);
for(const p in NOM)$('bk-'+p).onclick=()=>busy(async()=>{const from=remitentes();
  if(!from.length){bs('Escribe el correo o dominio de tu banco, por ejemplo mibanco.com.');return $('bank-from').focus()}
  if(from.join(', ')!==S.cfg.bank)cfg({bank:from.join(', ')});bs('Abriendo '+NOM[p]+' para pedir permiso…');await chain;await Correo.autorizar(p,+$('bank-days').value,sess)});
async function traer(r){open('bank');$('bank-days').value=String(r.dias||30);if(r.error||!r.token)return bs(WHY[r.error]||WHY.correo);
  await busy(async()=>{const seen=new Set([...(S.cfg.seen||[]),...vals('movs').map(m=>m.src)]),from=remitentes();bs('Buscando en '+NOM[r.prov]+'…');
    const {mails,mas}=await Correo.buscar({...r,from,visto:i=>seen.has(i),avance:(n,t)=>bs('Leyendo correos… '+n+(t?' de '+t:''))});
    if(!mails.length)return bs('No hay avisos nuevos de esos remitentes en esas fechas. Si esperabas alguno, revisa la dirección.');
    analizar(mails.map(m=>({id:m.id,date:iso(m.when),filas:Lector.correo(m.sub,m.body)})),mas?' Quedan más avisos: al terminar, busca otra vez.':'')})}
$('bk-paste').onclick=()=>busy(async()=>{const t=$('bank-txt').value.trim();if(!t)return bs('Pega primero el texto del aviso.');analizar([{id:'',date:today(),filas:Lector.texto(t)}],'')});
function analizar(mails,extra){const out=[],sabe={};for(const m of vals('movs'))if(m.note&&m.cat&&m.cat!=='deuda')sabe[m.note.toLowerCase()]=m.cat;
  for(const m of mails)m.filas.forEach((x,i)=>{const v=Math.round(x.monto*100)/100;if(!(v>0)||v>1e10)return;
    let d=x.fecha;if(!/^\d{4}-\d\d-\d\d$/.test(d)||isNaN(new Date(d+'T12:00'))||d>today()||d<addM(m.date.slice(0,7),-3))d=m.date;
    const note=x.nombre.slice(0,80);out.push({src:m.id,k:i+1,amt:v,date:d,kind:x.tipo,note,cat:sabe[note.toLowerCase()]||(CAT[x.cat]?x.cat:'otros'),l4:x.ult4||'',mon:x.moneda})});
  const raros=mails.filter(m=>m.id&&!m.filas.length).length;read=mails.map(m=>m.id).filter(Boolean);
  review(out.sort((a,b)=>b.date.localeCompare(a.date)),(raros?' En '+raros+(raros===1?' correo':' correos')+' no reconocí ningún movimiento.':'')+extra)}
$('bank-file').onchange=async e=>{const x=e.target.files[0];if(!x)return;if(x.size>100000)return bs('El archivo es muy grande. Usa uno de hasta 100 KB.');$('bank-txt').value=await x.text();bs('Archivo cargado. Toca «Leer texto».')};
const gap=(a,b)=>Math.abs(new Date(a+'T12:00')-new Date(b+'T12:00'))/864e5;
function review(l,extra){
  const cur1=mon(),ds=vals('debts'),used=new Set();
  for(const x of l){x.t=x.kind==='ingreso'?'in':'out';x.warn='';x.on=true;x.c=x.mon||cur1;x.base=x.amt*tc(x.c);const own0=ds.find(d=>d.l4&&d.l4===x.l4),own=own0&&S.debts[enMoneda(own0.id,x.c)]&&{...S.debts[enMoneda(own0.id,x.c)],id:enMoneda(own0.id,x.c)};
    x.val=x.t==='in'?'in':'c:'+x.cat;x.card=x.kind==='gasto'&&own?.type==='card'?cabeza(own).id:'';
    if(x.kind==='pago_deuda'){const d=own||(ds.length===1?ds[0]:null);if(d)x.val='d:'+d.id;else{x.on=false;x.warn=ds.length?'Elige a qué deuda corresponde.':'Pago de deuda: agrega primero esa deuda.'}}
    const f=vals('fijos').find(f=>f.t===x.t&&Math.abs(f.amt-x.base)<=f.amt*.01),reg=f&&(vals('movs').some(m=>m.fijo===f.id&&m.date.slice(0,7)===x.date.slice(0,7))||used.has(f.id+x.date.slice(0,7)));
    if(vals('movs').some(m=>m.t===x.t&&(Math.abs(m.amt-x.base)<.01||m.mo===x.c&&Math.abs(m.ao-x.amt)<.01)&&gap(m.date,x.date)<=3)||reg){x.on=false;x.warn='Parece que ya está anotado.'}
    else if(f&&x.kind!=='pago_deuda'){x.fijo=f.id;used.add(f.id+x.date.slice(0,7));if(f.cat)x.val='c:'+f.cat;x.warn='Corresponde a tu fijo '+f.name+'.'}
    if(!tc(x.c)){x.on=false;x.sin=true;x.warn='Está en '+x.c+'. Escribe su tasa de cambio en Ajustes para poder agregarlo.'}}
  step(l);txt('bk-h',(l.length?'Encontré '+l.length+(l.length===1?' movimiento':' movimientos')+'. Desmarca lo que no quieras y corrige lo que haga falta.':'Leí los avisos y no hay movimientos nuevos.')+extra);bs('');$('bk-nbl').hidden=!l.length||!ds.length;
  const co=CATS.map(c=>[`c:${c[0]}`,c[1]]),dop=ds.map(d=>['d:'+d.id,'Pago a '+nom(d)]),cd=[['','Efectivo o débito'],...ds.filter(d=>d.type==='card'&&cabeza(d).id===d.id).map(d=>[d.id,d.name])];
  const op=(o,v)=>o.map(([a,b])=>`<option value="${esc(a)}"${a===v?' selected':''}>${esc(b)}</option>`).join('');
  html('bk-l',l.map((x,n)=>`<div class="bk"><input type="checkbox" id="bk-c${n}" aria-label="Agregar ${esc(x.note||'movimiento')}"${x.on?' checked':''}${x.sin?' disabled':''}><div><b>${esc(x.note||'Sin nombre')}</b><br><span class="mute sm">${+x.date.slice(8)} ${mname(x.date.slice(0,7),1)}${x.l4?', terminada en '+x.l4:''}${x.c!==cur1?', en '+x.c+(x.base?' (≈ '+fmt(x.base)+')':''):''}</span>${x.warn?`<br><span class="sm">${esc(x.warn)}</span>`:''}</div><input id="bk-a${n}" type="number" min="0.01" step="any" inputmode="decimal" aria-label="Monto" value="${x.amt}" style="width:116px"><div class="two"><select id="bk-v${n}" aria-label="Categoría">${op([['in','Ingreso'],...co,...dop],x.val)}</select>${cd.length>1?`<select id="bk-p${n}" aria-label="Pagado con">${op(cd,x.card)}</select>`:''}</div></div>`).join(''));
  if(!l.length&&read.length){cfg({seen:[...(S.cfg.seen||[]),...read].slice(-3000)});read=[]}}
function importar(){
  const nb=$('bank-nb').checked,old=S.cfg.seen||[],ids=[];
  found.forEach((x,n)=>{if(!$('bk-c'+n).checked)return;const v=$('bk-v'+n).value,amt=num('bk-a'+n);if(!(amt>0))return;
    const o={t:v==='in'?'in':'out',...dinero(amt,x.c),date:x.date,note:x.note};
    if(v[0]==='c'){o.cat=v.slice(2);const c=$('bk-p'+n)?.value;if(c)conTarjeta(o,c,amt,x.c)}
    if(v[0]==='d'){o.cat='deuda';o.debt=v.slice(2);{const d=S.debts[o.debt],a=aDeuda(amt,x.c,d);o.app=nb?a:Math.min(a,d?.bal||0)};o.note=''}
    if((o.card||o.debt)&&nb)o.nb=true;if(x.fijo&&!o.debt)o.fijo=x.fijo;if(x.src)o.src=x.src;
    const id=x.src?'g'+x.src.replace(/[^\w-]/g,'')+'-'+x.k:newId();setMov(id,o);ids.push(id);sel=x.date.slice(0,7)});
  if(read.length)cfg({seen:[...old,...read].slice(-3000)});read=[];$('bank-txt').value='';found=[];
  toast(ids.length+(ids.length===1?' movimiento agregado':' movimientos agregados'),ids.length?()=>{ids.forEach(i=>setMov(i,null));cfg({seen:old})}:null)}
onsub('bank',()=>{if(found.length)importar()});
$('bank-from').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('bank-days').focus()}};

/* ---- carga inicial desde Excel: una sola vez por cuenta, y se puede deshacer ---- */
let xl=null;const XC=[['fecha','Fecha'],['desc','Descripción'],['monto','Monto'],['ingreso','Ingresos (si van aparte)'],['gasto','Gastos (si van aparte)'],['tipo','Tipo: ingreso o gasto'],['cat','Categoría'],['mon','Moneda']];
const opc=(l,v)=>l.map(([a,b])=>`<option value="${esc(a)}"${String(a)===String(v)?' selected':''}>${esc(b)}</option>`).join('');
function cargaUI(){const c=S.cfg.carga;$('carga').hidden=demo;$('xl-abrir').hidden=!!c;$('xl-des').hidden=!c;txt('carga-t',c?'Cargaste '+c.n+(c.n===1?' movimiento':' movimientos')+' desde «'+c.a+'». Si algo salió mal, deshaz la carga y vuelve a intentarlo.':'Si ya llevas tus registros en Excel, súbelos una sola vez para empezar con tu historial.')}
function abrirCarga(){if(demo)return toast('Estás en el ejemplo. Sal de él y entra a tu cuenta para cargar tu Excel.');if(S.cfg.carga)return toast('Ya hiciste la carga inicial. Puedes deshacerla en Ajustes.');$('d-cfg').close();edit=null;xl=null;$('xl-file').value='';$('xl-2').hidden=true;txt('xl-m','');$('d-xl').showModal()}
$('xl-abrir').onclick=abrirCarga;
/* sin acentos y con «sep=» para que Excel la abra en columnas en cualquier idioma */
$('xl-pla').onclick=()=>{const m=today().slice(0,7);entregar('plantilla-mis-finanzas.csv',['sep=,','Fecha,Descripcion,Tipo,Categoria,Monto,Moneda',m+'-01,Ejemplo: sueldo (borra esta fila),Ingreso,Sueldo,1000,'+mon(),m+'-01,Ejemplo: compra (borra esta fila),Gasto,Supermercado,50,'+mon()].join('\r\n')+'\r\n','text/csv')};
$('xl-file').onchange=async e=>{const f=e.target.files[0];xl=null;$('xl-2').hidden=true;if(!f)return;txt('xl-m','Leyendo…');
  try{const hojas=await Excel.leer(f);xl={hojas,a:f.name.slice(0,80),cats:new Map(),no:new Set()};$('xl-fil').value='';const k=Excel.cabeza(hojas[0]),ig=hojas.filter(h=>Excel.cabeza(h)===k);
    html('xl-hoja',opc([...(ig.length>1?[['*','Todas las que tienen las mismas columnas ('+ig.length+')']]:[]),...hojas.map((h,i)=>[i,h.nombre])],ig.length>1?'*':0));$('xl-lh').hidden=hojas.length<2;html('xl-mon',monOpts(conTasa()));$('xl-lm').hidden=conTasa().length<2;xl.ig=ig;txt('xl-m','');elegirHoja();$('xl-2').hidden=false}
  catch(x){if(!x.claro)console.error(x);txt('xl-m',x.claro?x.message:'No se pudo leer el archivo. Ábrelo en Excel y guárdalo otra vez como .xlsx.')}};
function elegirHoja(){const v=$('xl-hoja').value;xl.sel=v==='*'?xl.ig:[xl.hojas[+v]];const h=xl.sel[0],{cab,cols}=Excel.detecta(h.filas),n=Math.max(...h.filas.slice(0,50).map(f=>f.c.length));xl.conCab=Object.keys(cols).length>0;
  const l=Array.from({length:n},(_,i)=>[i,(xl.conCab&&String(h.filas[cab].c[i]??'').trim().slice(0,40))||'Columna '+(i+1)]);
  html('xl-cols',XC.map(([k,t])=>`<label>${t}<select data-x="${k}">${opc([['','No está'],...l],cols[k]??'')}</select></label>`).join(''));$('xl-dc').open=!('fecha'in cols)||!('monto'in cols||'ingreso'in cols||'gasto'in cols);xl.ord=undefined;verCarga()}
function verCarga(){const cols={};for(const x of $('xl-cols').querySelectorAll('select'))if(x.value!=='')cols[x.dataset.x]=+x.value;xl.res=null;xl.vista=null;$('xl-ok').disabled=true;
  if(cols.fecha==null||cols.monto==null&&cols.ingreso==null&&cols.gasto==null){$('xl-3').hidden=true;$('xl-dc').open=true;return txt('xl-m','Indica en qué columna está la fecha y en cuál el monto.')}
  txt('xl-m','');$('xl-3').hidden=false;const o=Excel.orden(xl.sel,cols.fecha);$('xl-lo').hidden=o!==null;const ord=o||$('xl-ord').value;
  const res=Excel.interpreta(xl.sel,{cols,conCab:xl.conCab,orden:ord,def:$('xl-def').value,cats:xl.cats,mon:$('xl-mon').value||mon(),tasas:conTasa(),hoy:today(),adivina:d=>Lector.cat(d)});
  $('xl-ld').hidden=!res.preguntaTipo;
  const ya=new Set(vals('movs').map(m=>[m.t,m.date,(m.ao??m.amt).toFixed(2),m.mo||mon()].join())),nuevos=res.movs.filter(m=>!ya.has([m.t,m.date,m.v.toFixed(2),m.mo].join())),rep=res.movs.length-nuevos.length;xl.vista=nuevos;xl.malas=res.malas;xl.rep=rep;
  if(!$('xl-cats').contains(document.activeElement))html('xl-cats',[...res.cats].slice(0,80).map(([k,c])=>`<label>${esc(c.n)} <span class="mute">(${c.c})</span><select data-k="${esc(k)}">${opc([...CATS.map(c=>[c[0],c[1]]),['deuda','Pago de deudas'],['in','Es un ingreso']],xl.cats.get(k)||c.v)}</select></label>`).join(''));$('xl-dk').hidden=!res.cats.size;
  xl.n=50;resumeCarga();pintaCarga()}
const diaC=d=>+d.slice(8)+' '+mname(d.slice(0,7),1)+' '+d.slice(0,4);
function resumeCarga(){const l=xl.res=xl.vista.filter(m=>!xl.no.has(m.k)),fuera=xl.vista.length-l.length,tot=t=>fmt(sum(l.filter(m=>m.t===t),m=>dinero(m.v,m.mo).amt)),fs=l.map(m=>m.date).sort();
  txt('xl-res',l.length?l.length+(l.length===1?' movimiento':' movimientos')+', del '+diaC(fs[0])+' al '+diaC(fs.at(-1))+'. Ingresos: '+tot('in')+'. Gastos: '+tot('out')+'.':xl.vista.length?'Descartaste todos los movimientos.':'No hay movimientos nuevos para cargar.');
  const av=[],n=xl.malas.length;if(fuera)av.push(fuera===1?'Descartaste 1.':'Descartaste '+fuera+'.');if(xl.rep)av.push(xl.rep===1?'1 ya estaba anotado y se omite.':xl.rep+' ya estaban anotados y se omiten.');
  if(n)av.push((n===1?'1 fila no se cargará':n+' filas no se cargarán')+'; elige «Filas con problemas» para ver por qué.');if(l.length>5000)av.push('Son demasiados: el máximo es 5,000. Deja en el archivo solo los más recientes.');txt('xl-av',av.join(' '));
  txt('xl-ok','Cargar '+l.length+(l.length===1?' movimiento':' movimientos'));$('xl-ok').disabled=!l.length||l.length>5000}
function pintaCarga(){const g=$('xl-fil').value,l=g==='mal'?xl.malas:xl.vista.filter(m=>!g||m.t===g);
  html('xl-mu',l.slice(0,xl.n).map(m=>g==='mal'?'<li class="li"><div class="t"><b>'+esc(m.d[0].toUpperCase()+m.d.slice(1))+'</b><p class="mute sm">'+esc(m.por[0].toUpperCase()+m.por.slice(1))+'</p></div></li>'
    :'<li class="li"><input type="checkbox" data-k="'+esc(m.k)+'" aria-label="Cargar '+esc(m.note||m.d)+'"'+(xl.no.has(m.k)?'':' checked')+'><div class="t"><b>'+esc(m.note||'Sin descripción')+'</b><p class="mute sm">'+esc(diaC(m.date)+', '+(m.t==='in'?'Ingreso':cname(m.cat))+' ('+m.d+')')+'</p></div><span class="amt">'+(m.t==='in'?'+':'−')+fmt(m.v,m.v%1?2:0,m.mo)+'</span></li>').join('')||'<li class="mute">No hay filas aquí.</li>');
  txt('xl-cu',l.length>xl.n?'Viendo '+xl.n+' de '+l.length+'.':'');$('xl-mas').hidden=l.length<=xl.n}
$('xl-fil').onchange=()=>{xl.n=50;pintaCarga()};$('xl-mas').onclick=()=>{xl.n+=100;pintaCarga()};
$('xl-mu').onchange=e=>{const k=e.target.dataset.k;if(k==null)return;e.target.checked?xl.no.delete(k):xl.no.add(k);resumeCarga()};
$('xl-hoja').onchange=()=>{xl.cats=new Map();xl.no.clear();elegirHoja()};for(const i of['xl-cols','xl-ord','xl-def','xl-mon'])$(i).onchange=verCarga;
$('xl-cats').onchange=e=>{xl.cats.set(e.target.dataset.k,e.target.value);verCarga()};
$('f-xl').onsubmit=async e=>{e.preventDefault();if(!xl?.res?.length||S.cfg.carga||$('xl-ok').disabled)return;$('xl-ok').disabled=true;await chain;
  const antes=S,b='x'+Date.now().toString(36)+'-',movs={...S.movs};xl.res.forEach((m,i)=>{const o={t:m.t,...dinero(m.v,m.mo),date:m.date,note:m.note,src:'xl'};if(m.t==='out')o.cat=m.cat;if(m.cat==='deuda'&&m.t==='out')o.nb=true;movs[b+i]=o});
  const n=xl.res.length,ult=xl.res.map(m=>m.date).sort().at(-1).slice(0,7);S={...S,movs,log:[...(S.log||[])],cfg:{...S.cfg,carga:{f:today(),n,a:xl.a}}};anota('movs','Cargó movimientos desde un archivo',n+' de «'+xl.a+'»');
  try{await guardar(sess,S)}catch(x){console.error(x);S=antes;$('xl-ok').disabled=false;return txt('xl-m','No hay espacio para tantos movimientos en este dispositivo. No se cargó nada; prueba con menos.')}
  xl=null;sel=ult;$('d-xl').close();render();toast(n+(n===1?' movimiento cargado':' movimientos cargados'))};
$('xl-des').onclick=()=>{const l=vals('movs').filter(m=>m.src==='xl');if(!confirm('Se borrarán '+l.length+' movimientos que vinieron del archivo, también los que hayas editado. Lo que anotaste a mano se conserva. ¿Continuar?'))return;
  enSilencio(()=>l.forEach(m=>setMov(m.id,null)));const{carga,...c}=S.cfg;anota('movs','Deshizo la carga del archivo',l.length+' movimientos');cfg(c,true);cargaUI();toast('Carga deshecha')};

/* ---- ejemplo, solo en memoria ---- */
let real=null;
function startDemo(){
  real={S,ready};demo=true;ready=true;S={movs:{},debts:{},fijos:{},log:[],cfg:{cur:S.cfg.cur||'USD'}};
  S.debts={d1:{type:'card',name:'Tarjeta azul',bal:3200,rate:34,min:110,day:12,limit:5000},d2:{type:'card',name:'Tarjeta tienda',bal:850,rate:28,min:40,day:20,limit:1500},d3:{type:'loan',name:'Préstamo auto',bal:7400,rate:11,min:260,day:5}};
  {const f=n=>addM(cur(),-n)+'-01';S.debts.d3.rh=[{f:'',r:9.5,m:250},{f:f(3),r:10.25,m:255},{f:f(1),r:11,m:260}];S.debts.d1.rh=[{f:'',r:36},{f:f(2),r:34}]}
  S.fijos={f1:{t:'in',name:'Sueldo',amt:2900,day:1},f2:{t:'out',name:'Renta',amt:850,cat:'viv',day:3},f3:{t:'out',name:'Internet y celular',amt:95,cat:'serv',day:8},f4:{t:'out',name:'Streaming y gimnasio',amt:78,cat:'subs',day:10}};
  const L=[['super',95,4],['super',110,11],['super',88,18],['super',102,25],['trans',60,6],['trans',72,16],['trans',55,26],['rest',64,7],['rest',85,14],['rest',72,21],['rest',90,27],['ropa',140,15],['ocio',55,20],['salud',45,9],['serv',88,12],['otros',60,23]];
  let k=0;const add=o=>S.movs['m'+(k++)]=o;
  for(const n of[3,2,1,0]){const m=addM(cur(),-n),f=1+((n*7)%5-2)/25,ok=d=>n||d<=+today().slice(8);
    for(const[id,x]of Object.entries(S.fijos))if(ok(x.day)){const o={t:x.t,amt:x.amt,date:m+'-'+pad(x.day),note:x.name,fijo:id};if(x.cat)o.cat=x.cat;add(o)}
    for(const[c,a,d]of L)if(ok(d))add({t:'out',cat:c,amt:Math.round(a*f),date:m+'-'+pad(d),note:''});
    for(const[id,x]of Object.entries(S.debts))if(n||(id!=='d1'&&ok(x.day)))add({t:'out',cat:'deuda',debt:id,amt:x.min,app:x.min,date:m+'-'+pad(x.day),note:''})}
  sel=cur();$('bdemo').hidden=false;note('Datos de ejemplo. Nada de lo que hagas aquí se guarda.');render()}
$('bdemo').onclick=()=>{demo=false;({S,ready}=real);sel=cur();$('bdemo').hidden=true;note(base0);render()};
let base0='';const note=t=>{txt('notet',t);$('note').hidden=!t},say=t=>{base0=t;if(!demo)note(t)};

/* ---- arranque ---- */
function route(){const h=location.hash.slice(1);tab=['resumen','movimientos','recortes','deudas','historial'].includes(h)?h:'resumen';
  for(const a of document.querySelectorAll('nav a')){const on=a.hash==='#'+tab;on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');$('v-'+a.hash.slice(1)).hidden=!on}draw();drawH()}
addEventListener('hashchange',()=>{route();scrollTo(0,0)});
async function start(){route();modoCuenta('entrar');render();
  if(!globalThis.crypto?.subtle)return txt('lk-m','Abre la app con https para poder cifrar tus datos.');
  const r=await Correo.regreso().catch(e=>{console.error(e);return null});
  if(r){route();try{const x=r.sesion,box=leerCaja(x.id);entrarCon({id:x.id,user:x.user,key:x.key,salt:ub64(box.salt),iter:box.iter,w:box.w,rec:box.rec},await (async()=>{const d=await abrir(x.id,x.key,box);if(!await autorizada(x.id,d))throw Error('sin autorización');return d})());alEntrar('Volvió de pedir permiso de correo');await traer(r)}catch(e){console.error(e);txt('lk-m','Entra de nuevo para continuar.')}}
  navigator.serviceWorker?.register('sw.js').catch(e=>console.warn('sin modo sin conexión',e))}
start();
}