/* VESSEL-CMD automatic Google Sheets sync via private Cloudflare Worker */
(()=>{"use strict";
const HISTORY_KEY="vesselCmdIncidentHistory",DIRECTORY_KEY="vesselCmdDirectory",CONFIG_KEY="vesselCmdCloudConfig";
const H=["savedAt","vesselName","mmsi","latitude","longitude","assetName","haloTicket","incidentDateTime","imo","callSign","flag","vesselType","aisReportUtc","reportAge","speedOverGround","courseOverGround","heading","navigationStatus","destination","registeredOwner","beneficialOwner","shipManager","ismManager","operator","yearBuilt","grossTonnage","deadweight","length","breadth","draft","shipyard","telex","inmarsat","satellitePhone","emailFax","company","contactPerson","phone","email","contactTelex","notes"];
const D=["vesselName","mmsi","imo","flag","vesselType","lastSearched","latitude","longitude","company","contactPerson","phone","email","telex","notes","website"];
let busy=false,timer=null,originalSet=localStorage.setItem.bind(localStorage),lastSync=0;
const cfg=()=>{try{return JSON.parse(localStorage.getItem(CONFIG_KEY)||"{}")}catch{return {}}};
const load=k=>{try{const v=JSON.parse(localStorage.getItem(k)||"[]");return Array.isArray(v)?v:[]}catch{return []}};
const status=(s,bad=false)=>{const el=document.getElementById("cloudStatus");if(el){el.textContent=s;el.style.color=bad?"#f0caca":"#d5d8da"};const b=document.getElementById("cloudConnect");if(b)b.textContent=busy?"SYNCING...":"GOOGLE SHEETS: SYNC NOW"};
const valid=()=>{const c=cfg();return /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.workers\.dev\/?$/.test(String(c.workerUrl||""))&&String(c.syncKey||"").length>=24&&String(c.spreadsheetId||"").length>=20};
async function sync(){
 if(busy)return;const c=cfg();if(!valid()){status("NOT CONFIGURED // SET WORKER URL, SYNC KEY & SPREADSHEET ID");return}
 busy=true;status("SYNCING WITH GOOGLE SHEETS...");
 try{
  const r=await fetch(c.workerUrl.replace(/\/$/,""),{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+c.syncKey},body:JSON.stringify({spreadsheetId:c.spreadsheetId,history:load(HISTORY_KEY),directory:load(DIRECTORY_KEY)})});
  const j=await r.json().catch(()=>({}));if(!r.ok||!j.ok)throw Error(j.error||"Sync failed ("+r.status+").");
  originalSet(HISTORY_KEY,JSON.stringify(j.history||[]));originalSet(DIRECTORY_KEY,JSON.stringify(j.directory||[]));
  lastSync=Date.now();status("SYNCED // "+j.incidents+" INCIDENTS // "+j.vessels+" VESSELS");
  window.dispatchEvent(new CustomEvent("vesselcloudsynced",{detail:{incidents:j.incidents,vessels:j.vessels}}));
 }catch(e){status("SYNC ERROR: "+e.message,true);throw e}finally{busy=false;const b=document.getElementById("cloudConnect");if(b)b.textContent="GOOGLE SHEETS: SYNC NOW"}
}
function schedule(){if(!valid()||busy)return;clearTimeout(timer);timer=setTimeout(()=>sync().catch(()=>{}),1200)}
localStorage.setItem=function(k,v){originalSet(k,v);if(!busy&&(k===HISTORY_KEY||k===DIRECTORY_KEY))schedule()};
function addControl(){const actions=document.querySelector(".top .actions");if(!actions||document.getElementById("cloudConnect"))return;const b=document.createElement("button");b.id="cloudConnect";b.type="button";b.textContent="GOOGLE SHEETS: SYNC NOW";b.addEventListener("click",()=>sync().catch(()=>{}));actions.append(b)}
function init(){addControl();if(document.getElementById("cloudStatus"))status(valid()?"AUTO SYNC READY // CONNECTED BACKEND":"SET UP AUTOMATIC GOOGLE SHEETS SYNC IN ADMIN");if(valid())setTimeout(()=>sync().catch(()=>{}),500)}
window.VesselCloud={connect:sync,sync,config:cfg,saveConfig(c){originalSet(CONFIG_KEY,JSON.stringify({workerUrl:String(c.workerUrl||"").trim(),syncKey:String(c.syncKey||"").trim(),spreadsheetId:String(c.spreadsheetId||"").trim().replace(/^.*\/spreadsheets\/d\//,"").split(/[/?#]/)[0]}));status("SETTINGS SAVED // TESTING CONNECTION...");sync().catch(()=>{})},isConnected:()=>valid()&&Date.now()-lastSync<300000};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
window.addEventListener("storage",e=>{if(e.key===HISTORY_KEY||e.key===DIRECTORY_KEY)schedule()});
})();