/* Lee avisos bancarios en el propio dispositivo, sin enviarlos a nadie. */
{
const N='(\\d{1,3}(?:[.,\\s]\\d{3})+(?:[.,]\\d{1,2})?|\\d+(?:[.,]\\d{1,2})?)',SYM='RD\\$|US\\$|USD|DOP|MXN|COP|EUR|PEN|CLP|ARS|GTQ|CRC|HNL|S/\\.?|€|\\$';
const MON={'RD$':'DOP','US$':'USD','€':'EUR','S/':'PEN','S/.':'PEN','$':''};
const numero=s=>{s=s.replace(/\s/g,'');const m=s.match(/[.,](\d{1,2})$/);return m?+(s.slice(0,m.index).replace(/[.,]/g,'')+'.'+m[1]):+s.replace(/[.,]/g,'')};
const MES={ene:1,jan:1,feb:2,mar:3,abr:4,apr:4,may:5,jun:6,jul:7,ago:8,aug:8,sep:9,set:9,oct:10,nov:11,dic:12,dec:12},p2=n=>String(n).padStart(2,'0');
function fecha(t){let m=t.match(/\b(20\d\d)[-/](\d{1,2})[-/](\d{1,2})\b/);if(m)return m[1]+'-'+p2(m[2])+'-'+p2(m[3]);
  m=t.match(/\b(\d{1,2})[-/](\d{1,2})[-/](20\d\d|\d\d)\b/);if(m){let d=+m[1],k=+m[2];if(k>12)[d,k]=[k,d];return(m[3].length===2?'20'+m[3]:m[3])+'-'+p2(k)+'-'+p2(d)}
  m=t.match(/\b(\d{1,2})[\s-]+(?:de\s+)?([a-z]{3})[a-z]*\.?[\s,-]+(?:de[l]?\s+)?(20\d\d)\b/i);if(m&&MES[m[2].toLowerCase()])return m[3]+'-'+p2(MES[m[2].toLowerCase()])+'-'+p2(m[1]);return''}
const CATEG=[['subs',/netflix|spotify|disney|hbo|prime video|youtube|icloud|apple\.com|google \*|microsoft|gimnasio|gym|smart ?fit/i],['rest',/restaurant|pizza|burger|mcdonald|kfc|wendy|subway|cafe|café|coffee|starbucks|pedidos ?ya|uber ?eats|rappi|didi food|sushi|panader|comedor|grill|\bbar\b/i],['super',/super|market|mercado|jumbo|bravo|sirena|carrefour|walmart|costco|pricesmart|oxxo|colmado|olé|aprezio/i],['trans',/uber|didi|indrive|cabify|taxi|gasolin|combustible|texaco|shell|esso|sunix|total ?energies|estaci[oó]n|peaje|parqueo|parking|metro\b/i],['salud',/farmacia|pharma|cl[ií]nic|hospital|m[eé]dic|laboratorio|dental|carol/i],['serv',/edesur|edenorte|edeeste|claro|altice|viva\b|wind|caasd|telef[oó]n|movistar|tigo|telcel|electric|internet/i],['edu',/colegio|universidad|escuela|librer|udemy|coursera/i],['viaje',/hotel|airbnb|booking|aerol[ií]nea|airlines|copa air|jetblue|arajet|expedia/i],['ropa',/zara|shein|temu|amazon|aliexpress|ebay|h&m|nike|adidas|tienda|plaza lama|ikea|ropa/i],['ocio',/cine|caribbean cinemas|steam|playstation|xbox|nintendo|ticket/i],['fam',/veterinari|mascota|guarder/i],['viv',/alquiler|renta\b|hipoteca|ferreter/i]];
const NO=/rechazad|declinad|denegad|no (?:fue |ha sido )?(?:procesad|aprobad|autorizad)|declined|c[oó]digo de (?:seguridad|verificaci[oó]n|acceso)|\botp\b|one.time|estado de cuenta (?:est[aá]|ya|disponible|de su)|fecha l[ií]mite de pago|recordatorio/i;
const INGR=/dep[oó]sito|deposit\b|acreditad|abono (?:a|en) (?:su|tu) cuenta|n[oó]mina|devoluci[oó]n|reembolso|reverso|refund|(?:recibi(?:ste|do|ó)|has recibido|recibida)[^.\n]{0,40}(?:transferencia|pago m[oó]vil)|transferencia recibida/i;
const PAGO=/pago[^.\n]{0,40}(?:tarjeta de cr[eé]dito|pr[eé]stamo|\btarjeta\b)|(?:payment|pago) (?:received|recibido|aplicado)/i,COMPRA=/compra|consumo|purchase/i;
const GASTO=/compra|consumo|d[eé]bit|retiro|cargo|pago|pagaste|transferencia|purchase|withdrawal|charge|transacci[oó]n|transaction/i;
function uno(t){
  if(NO.test(t)||!(GASTO.test(t)||INGR.test(t)))return null;
  let best=null;for(const m of t.matchAll(new RegExp(`(?:(${SYM})\\s*${N})|(?:\\b${N}\\s*(USD|DOP|MXN|COP|EUR|PEN|CLP|ARS|GTQ|CRC|HNL)\\b)`,'gi'))){
    const a=numero(m[2]||m[3]),antes=t.slice(Math.max(0,m.index-45),m.index);if(!(a>0))continue;
    let p=0;if(/monto|valor|importe|total|amount|\bpor\b|\bde\b/i.test(antes.slice(-22)))p+=2;if(COMPRA.test(antes)||GASTO.test(antes))p+=1;if(/balance|disponible|l[ií]mite|saldo|available|limit|comisi[oó]n|impuesto|itbis|propina/i.test(antes.slice(-30)))p-=5;
    if(!best||p>best.p)best={p,a,s:(m[1]||m[4]).toUpperCase()}}
  if(!best||best.p<0)return null;
  const compra=COMPRA.test(t),tipo=INGR.test(t)&&!compra?'ingreso':PAGO.test(t)&&!compra?'pago_deuda':'gasto';
  let n=t.match(/(?:comercio|establecimiento|merchant|localidad|beneficiario|concepto)\s*:?\s*([^\n|]{3,60})/i)?.[1]||t.match(/\b(?:en|at)\s+((?!\d{4}\b|su\b|tu\b|la\b|el\b|l[ií]nea\b)[A-ZÁÉÍÓÚÑ0-9][^\n,;|]{2,50}?)(?=\s+(?:por|con|el|de fecha|a las|on|for|usando|RD\$|US\$|\$|\d{1,2}[/-])|[,.;|\n]|$)/)?.[1]||'';
  n=n.replace(/\s+(?:monto|fecha|hora|estado|estatus|moneda)\b.*$/i,'').replace(/\s+/g,' ').trim();
  if(!n)n=tipo==='ingreso'?(/n[oó]mina/i.test(t)?'Nómina':/transferencia/i.test(t)?'Transferencia recibida':'Depósito'):/retiro|withdrawal/i.test(t)?'Retiro de efectivo':/transferencia/i.test(t)?'Transferencia':tipo==='pago_deuda'?'Pago':'Débito';
  const l4=t.match(/(?:terminad[ao]\s*(?:en\s*)?|termina\s*en\s*|ending\s*(?:in\s*)?|[*xX•]{2,}[\s-]*|tarjeta\s+(?:no\.?|n[uú]mero|#)?\s*)(\d{4})\b(?![/-])/i)?.[1]||null;
  return{tipo,monto:best.a,moneda:best.s in MON?MON[best.s]:best.s,fecha:fecha(t),nombre:n,cat:(CATEG.find(([,r])=>r.test(n))||['otros'])[0],ult4:l4}}
window.Lector={
  cat:t=>(CATEG.find(([,r])=>r.test(t))||[''])[0],
  correo:(asunto,texto)=>{const r=uno((asunto+'\n'+texto).slice(0,8000));return r?[r]:[]},
  /* Texto pegado: un aviso por párrafo o, si un párrafo trae varios montos en líneas sueltas, uno por línea. */
  texto:t=>t.split(/\n\s*\n/).flatMap(p=>{const l=p.split('\n').map(uno).filter(Boolean);if(l.length>1)return l;const r=uno(p);return r?[r]:[]})};
}
