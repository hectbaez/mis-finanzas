/* Gmail y Outlook, solo lectura. El permiso dura una búsqueda: el token no se guarda. */
{
const G='https://gmail.googleapis.com/gmail/v1/users/me/messages',M='https://graph.microsoft.com/v1.0/me/messages',MS='https://login.microsoftonline.com/common/oauth2/v2.0/';
const volver=location.origin+location.pathname.replace(/index\.html$/,''),PEND='mf.oauth';
const u64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),azar=()=>u64(crypto.getRandomValues(new Uint8Array(32)));
const idb=(modo,fn)=>new Promise((ok,no)=>{const q=indexedDB.open('mf-sesion',1);q.onupgradeneeded=()=>q.result.createObjectStore('s');q.onerror=()=>no(q.error);
  q.onsuccess=()=>{const db=q.result,t=db.transaction('s',modo),r=fn(t.objectStore('s'));t.oncomplete=()=>{db.close();ok(r.result)};t.onerror=()=>{db.close();no(t.error)}}});
const fallo=code=>({code});
async function pedir(url,token,h={}){
  for(let n=0;;n++){const r=await fetch(url,{headers:{Authorization:'Bearer '+token,...h}});if(r.ok)return r.json();
    if((r.status===429||r.status===503)&&n<2){await new Promise(z=>setTimeout(z,1500*(n+1)));continue}
    console.error('correo',r.status,(await r.text()).slice(0,300));throw fallo(r.status===401||r.status===403?'permiso':'correo')}}
const aTexto=h=>{const d=new DOMParser().parseFromString(h,'text/html');d.querySelectorAll('style,script,title').forEach(x=>x.remove());d.querySelectorAll('br,p,div,tr,li,h1,h2,h3').forEach(x=>x.append('\n'));d.querySelectorAll('td,th').forEach(x=>x.append(' '));return d.body.textContent};
const dec=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)));
function cuerpo(p){const l=[];(function w(x){if(x.body?.data&&/^text\//.test(x.mimeType)&&!x.filename)l.push(x);(x.parts||[]).forEach(w)})(p);
  const t=l.find(x=>x.mimeType==='text/plain'&&dec(x.body.data).trim().length>20),h=l.find(x=>x.mimeType==='text/html');return t?dec(t.body.data):h?aTexto(dec(h.body.data)):l[0]?dec(l[0].body.data):''}
const quien=s=>String(s||'').toLowerCase().replace(/^.*<|>.*$/g,'').trim();
const es=(se,from)=>from.some(x=>x.includes('@')?se===x:se.endsWith('@'+x)||se.endsWith('.'+x));
window.Correo={
  activo:p=>!!(p==='google'?CONFIG.googleClientId:CONFIG.microsoftClientId),
  /* Sale a la página de permiso de Google o Microsoft. La clave de la sesión espera 10 minutos, no exportable. */
  async autorizar(prov,dias,sesion){
    const state=azar(),verifier=azar();await idb('readwrite',s=>s.put({...sesion,exp:Date.now()+6e5},'v'));
    localStorage.setItem(PEND,JSON.stringify({state,verifier,prov,dias,exp:Date.now()+6e5}));
    const q=prov==='google'?{client_id:CONFIG.googleClientId,response_type:'token',scope:'https://www.googleapis.com/auth/gmail.readonly',prompt:'select_account'}
      :{client_id:CONFIG.microsoftClientId,response_type:'code',response_mode:'fragment',scope:'https://graph.microsoft.com/Mail.Read',prompt:'select_account',code_challenge_method:'S256',code_challenge:u64(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)))};
    location.assign((prov==='google'?'https://accounts.google.com/o/oauth2/v2/auth?':MS+'authorize?')+new URLSearchParams({...q,redirect_uri:volver,state}))},
  /* Al volver: {token, prov, dias, sesion} | {error} | null */
  async regreso(){
    let p=null,sesion=null;const h=new URLSearchParams(location.hash.slice(1)),vino=h.has('state');
    if(vino)history.replaceState(null,'',location.pathname+'#movimientos');
    try{p=JSON.parse(localStorage.getItem(PEND))}catch{}
    if(!p&&!vino)return null;
    localStorage.removeItem(PEND);
    try{sesion=await idb('readonly',s=>s.get('v'));await idb('readwrite',s=>s.delete('v'))}catch{}
    if(!vino||!p||p.exp<Date.now()||p.state!==h.get('state')||!(sesion?.exp>Date.now()))return null;
    if(h.get('error'))return{sesion,prov:p.prov,error:h.get('error')==='access_denied'?'permiso':'correo'};
    if(p.prov==='google')return{sesion,prov:p.prov,dias:p.dias,token:h.get('access_token')};
    try{const r=await fetch(MS+'token',{method:'POST',body:new URLSearchParams({client_id:CONFIG.microsoftClientId,grant_type:'authorization_code',code:h.get('code'),redirect_uri:volver,code_verifier:p.verifier,scope:'https://graph.microsoft.com/Mail.Read'})}),j=await r.json();
      if(!j.access_token){console.error('token',j.error);throw 0}return{sesion,prov:p.prov,dias:p.dias,token:j.access_token}}catch{return{sesion,prov:p.prov,error:'correo'}}},
  async buscar({prov,token,dias,from,visto,avance}){
    const min=Date.now()-dias*864e5,mails=[];let mas=false;
    const add=(id,date,sender,sub,body)=>{const d=new Date(date);if(d>=min&&es(quien(sender),from))mails.push({id,when:d,sub:sub||'',body:body||''})};
    if(prov==='google'){let tok='';const ids=[];
      do{const j=await pedir(G+'?'+new URLSearchParams({q:'newer_than:'+dias+'d {'+from.map(x=>'from:'+x).join(' ')+'}',maxResults:'200',...(tok&&{pageToken:tok})}),token);ids.push(...(j.messages||[]).map(m=>m.id));tok=j.nextPageToken}while(tok&&ids.length<1000);
      const todo=ids.filter(i=>!visto('g:'+i));mas=todo.length>200;todo.length=Math.min(todo.length,200);let n=0;const tot=todo.length;
      const w=async()=>{while(todo.length){const i=todo.shift(),j=await pedir(G+'/'+encodeURIComponent(i)+'?format=full',token),H=k=>j.payload.headers.find(x=>x.name.toLowerCase()===k)?.value;add('g:'+i,+j.internalDate,H('from'),H('subject'),cuerpo(j.payload));avance(++n,tot)}};
      await Promise.all([w(),w(),w(),w()])}
    else{const dia=new Date(min).toISOString().slice(0,10);
      for(const f of from){let url=M+'?'+new URLSearchParams({$search:`"from:${f} AND received>=${dia}"`,$select:'id,subject,from,receivedDateTime,body',$top:'50'}).toString().replace(/\+/g,'%20'),n=0;
        while(url&&n<4){const j=await pedir(url,token,{Prefer:'outlook.body-content-type="text"'});for(const m of j.value||[]){const id='o:'+m.id.slice(-60);if(!visto(id))add(id,m.receivedDateTime,m.from?.emailAddress?.address,m.subject,m.body?.content)}
          avance(mails.length,0);url=String(j['@odata.nextLink']||'').startsWith('https://graph.microsoft.com/')?j['@odata.nextLink']:'';n++}
        if(url)mas=true}}
    return{mails:[...new Map(mails.map(m=>[m.id,m])).values()],mas}}
};
}
