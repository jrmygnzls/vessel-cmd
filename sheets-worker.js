const ORIGIN = "https://jrmygnzls.github.io";
const H = [
["savedAt","SAVED AT (UTC)"],["vesselName","VESSEL NAME"],["mmsi","MMSI"],["latitude","LATITUDE"],["longitude","LONGITUDE"],["assetName","ASSET NAME"],["haloTicket","HALO TICKET"],["incidentDateTime","INCIDENT DATE/TIME (UTC)"],["imo","IMO"],["callSign","CALL SIGN"],["flag","FLAG"],["vesselType","VESSEL TYPE"],["aisReportUtc","AIS REPORT (UTC)"],["reportAge","REPORT AGE"],["speedOverGround","SPEED"],["courseOverGround","COURSE"],["heading","HEADING"],["navigationStatus","NAVIGATION STATUS"],["destination","DESTINATION"],["registeredOwner","REGISTERED OWNER"],["beneficialOwner","BENEFICIAL OWNER"],["shipManager","SHIP MANAGER"],["ismManager","ISM MANAGER"],["operator","OPERATOR"],["yearBuilt","YEAR BUILT"],["grossTonnage","GROSS TONNAGE"],["deadweight","DEADWEIGHT"],["length","LENGTH"],["breadth","BREADTH"],["draft","DRAFT"],["shipyard","SHIPYARD"],["telex","TELEX"],["inmarsat","INMARSAT"],["satellitePhone","SATELLITE PHONE"],["emailFax","EMAIL / FAX"],["company","COMPANY / OWNER"],["contactPerson","CONTACT PERSON"],["phone","CONTACT PHONE"],["email","CONTACT EMAIL"],["contactTelex","CONTACT TELEX"],["notes","CONTACT NOTES"]
];
const D = [["vesselName","VESSEL NAME"],["mmsi","MMSI"],["imo","IMO"],["flag","FLAG"],["vesselType","VESSEL TYPE"],["lastSearched","LAST SEARCHED (UTC)"],["latitude","LATITUDE"],["longitude","LONGITUDE"],["company","COMPANY / OWNER"],["contactPerson","CONTACT PERSON"],["phone","PHONE"],["email","EMAIL"],["telex","TELEX"],["notes","NOTES"],["website","WEBSITE"]];
const cors = origin => ({ "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods":"POST, OPTIONS", "Access-Control-Allow-Headers":"Content-Type, Authorization", "Vary":"Origin" });
const response = (data,status,origin) => new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8",...cors(origin)}});
const b64u = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_");
const enc = s => new TextEncoder().encode(s);
function mergeH(a,b){const m=new Map();[...a,...b].forEach((r,i)=>{const k=[r.savedAt||"",r.mmsi||"",r.assetName||"",r.haloTicket||"",r.incidentDateTime||""].join("|")||"row"+i;if(!m.has(k))m.set(k,r)});return [...m.values()].sort((x,y)=>String(y.savedAt||"").localeCompare(String(x.savedAt||"")))}
function mergeD(a,b){const m=new Map();[...a,...b].forEach(r=>{const k=String(r.mmsi||"");if(k)m.set(k,{...(m.get(k)||{}),...r})});return [...m.values()]}
async function googleToken(env){
 const sa=JSON.parse(env.GOOGLE_SERVICE_ACCOUNT_JSON||"{}");
 if(!sa.client_email||!sa.private_key)throw Error("Google service-account secret is missing or invalid.");
 const now=Math.floor(Date.now()/1000),head=b64u(enc(JSON.stringify({alg:"RS256",typ:"JWT"})));
 const claim=b64u(enc(JSON.stringify({iss:sa.client_email,scope:"https://www.googleapis.com/auth/spreadsheets",aud:"https://oauth2.googleapis.com/token",iat:now,exp:now+3600})));
 const pem=sa.private_key.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g,"");
 const bin=Uint8Array.from(atob(pem),c=>c.charCodeAt(0));
 const key=await crypto.subtle.importKey("pkcs8",bin,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["sign"]);
 const unsigned=head+"."+claim,signature=await crypto.subtle.sign("RSASSA-PKCS1-v1_5",key,enc(unsigned));
 const assertion=unsigned+"."+b64u(signature);
 const r=await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({grant_type:"urn:ietf:params:oauth:grant-type:jwt-bearer",assertion})});
 const j=await r.json();if(!r.ok||!j.access_token)throw Error(j.error_description||j.error||"Google service-account authorization failed.");return j.access_token;
}
async function sheets(token,id,path,method="GET",body){
 const url="https://sheets.googleapis.com/v4/spreadsheets/"+encodeURIComponent(id)+path;
 const r=await fetch(url,{method,headers:{"Authorization":"Bearer "+token,...(body?{"Content-Type":"application/json"}:{})},...(body?{body:JSON.stringify(body)}:{})});
 const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.error?.message||"Google Sheets API error ("+r.status+").");return j;
}
async function setup(token,id){
 const j=await sheets(token,id,"?fields=sheets.properties");
 const have=new Set((j.sheets||[]).map(s=>s.properties?.title));
 const missing=["INCIDENT_HISTORY","VESSEL_DIRECTORY"].filter(x=>!have.has(x));
 if(missing.length)await sheets(token,id,":batchUpdate","POST",{requests:missing.map(title=>({addSheet:{properties:{title}}}))});
}
async function read(token,id,tab,fields){
 const j=await sheets(token,id,"/values/"+encodeURIComponent(tab+"!A:AZ"));
 const rows=j.values||[];if(!rows.length)return [];
 if(String(rows[0]?.[0]||"").trim().startsWith("{"))return rows.map(r=>{try{return JSON.parse(r[0])}catch{return null}}).filter(Boolean);
 const header=rows[0]||[],start=header.some(v=>String(v||"").trim().toUpperCase()===fields[0][1])?1:0;
 return rows.slice(start).map(row=>Object.fromEntries(fields.map(([k],i)=>[k,row[i]??""]))).filter(o=>Object.values(o).some(v=>String(v??"").trim()!==""));
}
async function write(token,id,tab,rows,fields){
 await sheets(token,id,"/values/"+encodeURIComponent(tab+"!A:AZ")+":clear","POST",{});
 const col=n=>{let s="";while(n){s=String.fromCharCode(65+(n-1)%26)+s;n=Math.floor((n-1)/26)}return s};
 const values=[fields.map(x=>x[1]),...rows.map(r=>fields.map(([k])=>r[k]??""))];
 await sheets(token,id,"/values/"+encodeURIComponent(tab+"!A1:"+col(fields.length)+Math.max(1,values.length))+"?valueInputOption=RAW","PUT",{majorDimension:"ROWS",values});
}
export default {
 async fetch(request,env){
  const origin=request.headers.get("Origin")||"";
  if(origin!==ORIGIN)return new Response("Origin not allowed.",{status:403});
  if(request.method==="OPTIONS")return new Response(null,{status:204,headers:cors(origin)});
  if(request.method!=="POST")return response({error:"POST required."},405,origin);
  const auth=request.headers.get("Authorization")||"";
  if(!env.SYNC_API_KEY||auth!=="Bearer "+env.SYNC_API_KEY)return response({error:"Unauthorized. Check the sync key in Admin settings."},401,origin);
  try{
   const body=await request.json();
   const id=String(body.spreadsheetId||"").trim();
   if(!/^[a-zA-Z0-9_-]{20,}$/.test(id))return response({error:"A valid Google Spreadsheet ID is required."},400,origin);
   const history=Array.isArray(body.history)?body.history:[];
   const directory=Array.isArray(body.directory)?body.directory:[];
   if(JSON.stringify(body).length>1500000)return response({error:"Sync payload is too large."},413,origin);
   const token=await googleToken(env);
   await setup(token,id);
   if(body.action==="clearDirectory"){
    await write(token,id,"VESSEL_DIRECTORY",[],D);
    return response({ok:true,vessels:0,directory:[]},200,origin);
   }
   if(body.action==="clearAll"){
    await Promise.all([write(token,id,"INCIDENT_HISTORY",[],H),write(token,id,"VESSEL_DIRECTORY",[],D)]);
    return response({ok:true,incidents:0,vessels:0,history:[],directory:[]},200,origin);
   }
   const [remoteH,remoteD]=await Promise.all([read(token,id,"INCIDENT_HISTORY",H),read(token,id,"VESSEL_DIRECTORY",D)]);
   const mergedH=mergeH(remoteH,history),mergedD=mergeD(remoteD,directory);
   await write(token,id,"INCIDENT_HISTORY",mergedH,H);
   await write(token,id,"VESSEL_DIRECTORY",mergedD,D);
   return response({ok:true,incidents:mergedH.length,vessels:mergedD.length,history:mergedH,directory:mergedD},200,origin);
  }catch(e){return response({error:e.message||"Sync failed."},500,origin)}
 }
};