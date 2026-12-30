/* Lee .xlsx y .csv dentro del dispositivo, sin librerías ni servidores, y convierte sus filas en movimientos. */
{
const MAX=4e7,FILAS=20000,mal=m=>Object.assign(Error(m),{claro:true});
const llano=t=>String(t??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();

/* ---- archivo ---- */
async function inflar(b){
  if(!globalThis.DecompressionStream)throw mal('Este navegador no puede abrir Excel. Actualízalo o guarda el archivo como CSV.');
  const r=new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(),l=[];let n=0;
  for(;;){const{done,value}=await r.read();if(done)break;n+=value.length;if(n>MAX){r.cancel();throw mal('El archivo es demasiado grande.')}l.push(value)}
  return new Uint8Array(await new Blob(l).arrayBuffer())}
function zip(buf){
  const v=new DataView(buf),u=new Uint8Array(buf),d=new TextDecoder(),e={};let p=buf.byteLength-22;
  while(p>=0&&v.getUint32(p,true)!==0x06054b50)p--;
  if(p<0)throw mal('El archivo está dañado o no es de Excel.');
  let n=v.getUint16(p+10,true),o=v.getUint32(p+16,true);
  while(n--){if(v.getUint32(o,true)!==0x02014b50)throw mal('El archivo está dañado.');
    const a=v.getUint16(o+28,true),b=v.getUint16(o+30,true),c=v.getUint16(o+32,true);
    e[d.decode(u.subarray(o+46,o+46+a))]={m:v.getUint16(o+10,true),t:v.getUint32(o+20,true),o:v.getUint32(o+42,true)};o+=46+a+b+c}
  return async nombre=>{const x=e[nombre];if(!x)return null;const i=x.o+30+v.getUint16(x.o+26,true)+v.getUint16(x.o+28,true),z=u.subarray(i,i+x.t);
    return new DOMParser().parseFromString(d.decode(x.m===8?await inflar(z):z),'application/xml')}}
const hijos=(n,t)=>[...n.getElementsByTagNameNS('*',t)];
const texto=n=>hijos(n,'t').filter(t=>t.parentNode.localName!=='rPh').map(t=>t.textContent).join('');
const columna=r=>{let n=0;for(const c of r.replace(/\d/g,''))n=n*26+c.charCodeAt(0)-64;return n-1};
async function xlsx(buf){
  const abre=zip(buf),wb=await abre('xl/workbook.xml');if(!wb)throw mal('Ese archivo no es un libro de Excel.');
  const rel=Object.fromEntries(hijos(await abre('xl/_rels/workbook.xml.rels'),'Relationship').map(r=>[r.getAttribute('Id'),r.getAttribute('Target')]));
  const ss=await abre('xl/sharedStrings.xml'),sh=ss?hijos(ss,'si').map(texto):[],pr=hijos(wb,'workbookPr')[0],mas=/^(1|true)$/.test(pr?.getAttribute('date1904')||'')?1462:0,out=[];
  for(const s of hijos(wb,'sheet')){if(/hidden/i.test(s.getAttribute('state')||''))continue;
    const id=[...s.attributes].find(a=>a.localName==='id'&&a.name!=='sheetId')?.value,t=rel[id];if(!t)continue;
    const x=await abre(t[0]==='/'?t.slice(1):'xl/'+t);if(!x)continue;
    const filas=[];let rn=0;
    for(const r of hijos(x,'row')){rn=+r.getAttribute('r')||rn+1;const f=[];let cn=-1;
      for(const c of r.children){if(c.localName!=='c')continue;const ref=c.getAttribute('r');cn=ref?columna(ref):cn+1;if(cn>200)break;
        const k=c.getAttribute('t'),val=hijos(c,'v')[0]?.textContent;
        f[cn]=k==='s'?sh[+val]??'':k==='inlineStr'?texto(c):k==='e'||val==null?'':k==='str'||k==='d'?val:k==='b'?'':+val}
      if(f.some(z=>z!==''&&z!=null)){filas.push({n:rn,c:Array.from(f,z=>z??'')});if(filas.length>FILAS)throw mal('Hay más de 20,000 filas. Divide el archivo.')}}
    if(filas.length)out.push({nombre:s.getAttribute('name')||'Hoja',filas,mas})}
  return out}
function csv(buf){
  let t;try{t=new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch{t=new TextDecoder('windows-1252').decode(buf)}
  t=t.replace(/^\ufeff/,'');const m=t.match(/^sep=(.)\r?\n/i);if(m)t=t.slice(m[0].length);
  const cab=t.split(/\r?\n/).slice(0,10).join('\n').replace(/"[^"]*"/g,''),sep=m?.[1]||[';','\t',','].map(s=>[s,cab.split(s).length]).sort((a,b)=>b[1]-a[1])[0][0];
  const filas=[];let f=[],c='',q=false,n=1,ini=1;const cierra=()=>{f.push(c.trim());c='';if(f.some(Boolean))filas.push({n:ini,c:f});f=[]};
  for(let i=0;i<t.length;i++){const x=t[i];if(x==='\n')n++;
    if(q){if(x==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=x}
    else if(x==='"'&&!c.trim())q=true;else if(x===sep){f.push(c.trim());c=''}else if(x==='\n'){cierra();ini=n;if(filas.length>FILAS)throw mal('Hay más de 20,000 filas. Divide el archivo.')}else if(x!=='\r')c+=x}
  cierra();return filas.length?[{nombre:'Archivo',filas,mas:0}]:[]}

/* ---- columnas ---- */
const CAB={fecha:/^(fecha|date|dia)\b/,ingreso:/^(ingresos?|entradas?|creditos?|abonos?|depositos?|haber|income|credit)\b/,gasto:/^(gastos?|egresos?|salidas?|debitos?|cargos?|debe|retiros?|expenses?|debit)\b/,
  monto:/^(monto|importe|valor|cantidad|total|amount|precio)\b/,tipo:/^(tipo|type|clase)\b/,cat:/^(categorias?|category|rubro|clasificacion)\b/,desc:/^(descripcion|concepto|detalles?|nota|notas|description|comercio|nombre|referencia|motivo)\b/,mon:/^(moneda|currency|divisa)\b/};
function detecta(filas){let mejor={cab:0,cols:{},p:0};
  filas.slice(0,25).forEach((f,i)=>{const cols={};f.c.forEach((v,j)=>{if(typeof v!=='string'||v.length>40)return;const t=llano(v);for(const k in CAB)if(!(k in cols)&&CAB[k].test(t)){cols[k]=j;break}});
    const p=Object.keys(cols).length+('fecha'in cols?1:0);if(p>mejor.p)mejor={cab:i,cols,p}});
  const c=mejor.cols;if('monto'in c&&!('ingreso'in c&&'gasto'in c)){delete c.ingreso;delete c.gasto}else if('ingreso'in c||'gasto'in c)delete c.monto;
  return{cab:mejor.cab,cols:c}}
const cabeza=h=>h.filas[detecta(h.filas).cab]?.c.map(llano).join('|')||'';

/* ---- valores ---- */
function monto(v){if(typeof v==='number')return isFinite(v)?v:null;let t=String(v??'').trim();if(!/\d/.test(t))return null;
  const neg=/^\(.*\)$/.test(t)||/^[^\d]*[-−]/.test(t)||/[-−]$/.test(t);t=t.replace(/[^\d.,]/g,'').replace(/^[.,]+|[.,]+$/g,'');
  const m=t.match(/[.,](\d+)$/);let n;
  if(m&&(m[1].length!==3||(t.includes('.')&&t.includes(',')&&t.match(/[.,]/g).filter(x=>x===m[0][0]).length===1)))n=+(t.slice(0,m.index).replace(/[.,]/g,'')+'.'+m[1]);else n=+t.replace(/[.,]/g,'');
  return isFinite(n)?neg?-n:n:null}
const MES={ene:1,jan:1,feb:2,mar:3,abr:4,apr:4,may:5,jun:6,jul:7,ago:8,aug:8,sep:9,set:9,oct:10,nov:11,dic:12,dec:12};
const arma=(a,m,d)=>{a=+a;if(a<100)a+=2000;m=+m;d=+d;const x=new Date(Date.UTC(a,m-1,d));return a>=2000&&a<2100&&x.getUTCMonth()===m-1&&x.getUTCDate()===d?x.toISOString().slice(0,10):null};
function fecha(v,orden,mas){
  if(typeof v==='number')return v>=30000&&v<80000?new Date((Math.floor(v)+mas-25569)*864e5).toISOString().slice(0,10):null;
  const t=llano(v);let m;
  if(m=t.match(/^(\d{4}) (\d{1,2}) (\d{1,2})\b/))return arma(m[1],m[2],m[3]);
  if(m=t.match(/^(\d{1,2}) (\d{1,2}) (\d{4}|\d{2})\b/))return orden==='mdy'?arma(m[3],m[1],m[2]):arma(m[3],m[2],m[1]);
  if(m=t.match(/(\d{1,2}) (?:de )?([a-z]{3})[a-z]* (?:de |del )?(\d{4}|\d{2})\b/))return MES[m[2]]?arma(m[3],MES[m[2]],m[1]):null;
  if(m=t.match(/([a-z]{3})[a-z]* (\d{1,2}) (\d{4})\b/))return MES[m[1]]?arma(m[3],MES[m[1]],m[2]):null;
  if(/^\d{5}$/.test(t))return fecha(+t,orden,mas);return null}
/* día/mes o mes/día: lo decide cualquier número mayor que 12; null = no se puede saber */
function orden(hojas,col){let a=false,b=false,hay=false;for(const h of hojas)for(const f of h.filas){const v=f.c[col];if(typeof v!=='string')continue;const m=llano(v).match(/^(\d{1,2}) (\d{1,2}) (\d{4}|\d{2})\b/);if(m){hay=true;if(+m[1]>12)a=true;if(+m[2]>12)b=true}}
  return!hay?'':a&&!b?'dmy':b&&!a?'mdy':null}

/* ---- categorías ---- */
const CATS=[['in',/sueldo|salario|nomina|ingreso|honorario|comision|\bbono/],['deuda',/deuda|prestamo|tarjeta|credito|cuota/],['subs',/suscrip|streaming|netflix|spotify/],['serv',/\bluz\b|\bagua\b|internet|telefon|servicio|electric|celular|\bcable\b/],
  ['viv',/vivienda|renta\b|alquiler|hipoteca|\bcasa\b|hogar/],['rest',/restaur|delivery|\bcafe|almuerzo|\bcena|comida rapida|fuera/],['super',/super|comida|aliment|mercado|colmado|despensa|grocer/],
  ['trans',/transport|gasolina|combustible|uber|taxi|\bcarro|vehiculo|peaje|\bauto\b/],['salud',/salud|medic|farmacia|doctor|seguro/],['edu',/educa|escuela|colegio|universidad|curso/],['fam',/famil|mascota|hij[oa]|\bnin|bebe/],
  ['viaje',/viaj|vacacion|hotel/],['ocio',/entreten|\bocio|\bcine|diversion|salidas|hobb/],['ropa',/ropa|compras|calzado|zapato/]];
const categoria=t=>{t=llano(t);return CATS.find(([,r])=>r.test(t))?.[0]||''};

/* ---- filas a movimientos ---- */
const MON={rd:'DOP',dop:'DOP',pesos:'',us:'USD',usd:'USD',dolares:'USD',dolar:'USD',eur:'EUR',euro:'EUR',euros:'EUR'};
function interpreta(hojas,o){const c=o.cols,movs=[],malas=[],cats=new Map(),hoy=o.hoy;let neg=0,pos=0;
  const val=(f,k)=>c[k]==null||c[k]===''?'':f.c[c[k]]??'';
  const filas=hojas.flatMap(h=>h.filas.slice(detecta(h.filas).cab+(o.conCab?1:0)).map(f=>({...f,mas:h.mas,h:hojas.length>1?h.nombre+', ':''})));
  if(c.monto!=null)for(const f of filas){const v=monto(val(f,'monto'));if(v<0)neg++;else if(v>0)pos++}
  const signo=neg>0&&pos>0;
  for(const f of filas){const falla=por=>malas.push({d:f.h+'fila '+f.n,por}),desc=String(val(f,'desc')).trim().slice(0,80),cruda=String(val(f,'cat')).trim();
    const l=[];if(c.monto!=null){const v=monto(val(f,'monto'));if(v)l.push(['',v])}else{const i=monto(val(f,'ingreso')),g=monto(val(f,'gasto'));if(i)l.push(['in',i]);if(g)l.push(['out',g])}
    const d=fecha(val(f,'fecha'),o.orden,f.mas);
    if(!d){if(/^(sub)?total/.test(llano(f.c.find(x=>typeof x==='string'&&x)||''))||!l.length)continue;falla(val(f,'fecha')===''?'no tiene fecha':'no entiendo la fecha «'+String(val(f,'fecha')).slice(0,20)+'»');continue}
    if(!l.length){falla('no tiene monto');continue}
    if(d>hoy){falla('tiene fecha futura');continue}
    let mo=o.mon;const mt=llano(val(f,'mon'));if(mt){const w=[mt,mt.split(' ')[0]].find(x=>Object.hasOwn(MON,x));mo=w!=null?MON[w]:mt.toUpperCase();if(!mo)mo=o.mon}
    if(!o.tasas.includes(mo)){falla('falta la tasa de cambio de '+mo.slice(0,10));continue}
    const k=llano(cruda),auto=k?categoria(k):o.adivina(desc);if(k&&!cats.has(k))cats.set(k,{n:cruda,v:auto||'otros',c:0});if(k)cats.get(k).c++;
    const cat=k?o.cats?.get(k)||auto||'otros':auto||'otros',tt=llano(val(f,'tipo'));
    for(const[lado,v]of l){const t=lado||(/^(ingreso|entrada|credito|abono|deposito|haber|income|credit|cr\b)/.test(tt)?'in':/^(gasto|egreso|salida|debito|cargo|compra|pago|retiro|expense|debit|db\b)/.test(tt)?'out':cat==='in'?'in':signo?v<0?'out':'in':o.def);
      const m={t,v:Math.round(Math.abs(v)*100)/100,mo,date:d,d:f.h+'fila '+f.n,k:f.h+f.n+lado,note:desc||(k&&(t==='in'||cat==='otros')?cruda.slice(0,80):'')};if(!m.v)continue;if(t==='out')m.cat=cat==='in'?'otros':cat;movs.push(m)}}
  return{movs,malas,cats,preguntaTipo:c.monto!=null&&c.tipo==null&&!signo}}

window.Excel={llano,detecta,cabeza,orden,interpreta,monto,fecha,
  async leer(f){if(f.size>1e7)throw mal('El archivo pesa más de 10 MB.');const b=await f.arrayBuffer(),u=new Uint8Array(b.slice(0,4));let l;
    if(u[0]===0x50&&u[1]===0x4b)l=await xlsx(b);else if(u[0]===0xd0&&u[1]===0xcf)throw mal('Es un Excel antiguo o con contraseña. Ábrelo y guárdalo como .xlsx sin contraseña.');
    else if(/\.(csv|txt|tsv)$/i.test(f.name))l=csv(b);else throw mal(/\.xlsx$/i.test(f.name)?'El archivo está dañado o no es de Excel.':'Usa un archivo .xlsx o .csv.');
    if(!l.length)throw mal('El archivo está vacío.');return l}};
}
