"use strict";
const byId = id => document.getElementById(id);
const airports = JSON.parse(byId("airports").textContent);
const canvas = document.querySelector("canvas");
const ctx = canvas.getContext("2d");
const form = document.querySelector("form");
const storageKey = "mango.flight-log.v1";
const examples = [
  {from:"SEA", to:"HND"}, {from:"HND", to:"TPE"},
  {from:"TPE", to:"SFO"}, {from:"SFO", to:"SEA"},
];
let records = [], storageOK = true;
try {
  const data = JSON.parse(localStorage.getItem(storageKey) || "[]");
  if (!Array.isArray(data) || !data.every(r => r && Object.hasOwn(airports,r.from)
      && (!r.to || Object.hasOwn(airports,r.to)) && typeof r.date === "string")) throw Error();
  records = data;
} catch { storageOK = false; }
let demo = records.length === 0, selected = 0;
const trips = () => demo ? examples : records;
const rad = Math.PI / 180;
const {sin,cos,hypot} = Math;
function vector(lat, lon) {
  const a = lat*rad, b = lon*rad;
  return [cos(a)*sin(b), sin(a), cos(a)*cos(b)];
}
const land = JSON.parse(byId("land").textContent).map(([a,b]) => vector(a,b));
const point = code => vector(airports[code][2], airports[code][3]);
let lon = -175, lat = 36;
function rotate(x,y) {
  lon = x % 360;
  lat = Math.max(-89,Math.min(89,y));
  draw();
}
function focusTrip({from,to}) {
  const a = point(from), b = point(to || from);
  const [x,y,z] = a.map((v,i) => v+b[i]);
  rotate(Math.atan2(x,z)/rad,Math.atan2(y,hypot(x,z))/rad);
}
function draw() {
  const size = canvas.width, r = 300;
  ctx.setTransform(size/720,0,0,size/720,size/2,size/2);
  ctx.clearRect(-360,-360,720,720);
  const c = cos(lon*rad), s = sin(lon*rad), u = cos(lat*rad), v = sin(lat*rad);
  function project([x,y,z], radius=r) {
    const depth = s*x+c*z;
    return [(c*x-s*z)*radius,(v*depth-u*y)*radius,v*y+u*depth];
  }
  function dot(x,y,radius,color) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x,y,radius,0,2*Math.PI); ctx.fill();
  }
  const sea = ctx.createRadialGradient(-90,-105,10,0,0,r);
  sea.addColorStop(0,"#284455"); sea.addColorStop(.84,"#152938");
  sea.addColorStop(.99,"#1b3445"); sea.addColorStop(1,"#58849a");
  ctx.shadowBlur = 28; ctx.shadowColor = "#4289aa55";
  dot(0,0,r,sea); ctx.shadowBlur = 0;
  function path(points, color, width) {
    ctx.beginPath();
    let pen = false;
    for (const [x,y,z] of points) {
      if (z < 0) {pen=false;continue;}
      if (pen) ctx.lineTo(x,y); else ctx.moveTo(x,y);
      pen=true;
    }
    ctx.strokeStyle=color; ctx.lineWidth=width; ctx.stroke();
  }
  for (let i=-180;i<180;i+=30) {
    path(Array.from({length:91},(_,j)=>project(vector(j*2-90,i))),"#87afc326",1);
  }
  for (let i=-60;i<=60;i+=30) {
    path(Array.from({length:181},(_,j)=>project(vector(i,j*2))),"#87afc326",1);
  }
  ctx.fillStyle="#99beca"; ctx.beginPath();
  for (const p of land) {
    const [x,y,z]=project(p);
    if(z>0) {
      const radius=.55+1.16*z;
      ctx.moveTo(x+radius,y); ctx.arc(x,y,radius,0,Math.PI*2);
    }
  }
  ctx.fill();
  const codes=new Set();
  for (const [index,{from,to}] of trips().entries()) {
    codes.add(from);
    if(!to) continue;
    codes.add(to);
    const a=point(from), b=point(to);
    const angle=Math.acos(Math.min(1,Math.max(-1,a.reduce((n,x,i)=>n+x*b[i],0))));
    if(angle<1e-6 || Math.PI-angle<1e-6) continue;
    const arc=Array.from({length:101},(_,i)=>{
      const t=i/100;
      const p=a.map((x,k)=>(x*sin((1-t)*angle)+b[k]*sin(t*angle))/sin(angle));
      return project(p,r+Math.min(44,angle*24)*sin(t*Math.PI));
    });
    path(arc,index===selected?"#ffb454":"#ffe1a7bb",index===selected?3.2:1.8);
  }
  const bounds=[];
  ctx.font="bold 17px monospace"; ctx.textBaseline="middle";
  for (const code of codes) {
    const [x,y,z]=project(point(code));
    if(z<0) continue;
    dot(x,y,8,"#101418"); dot(x,y,5,"#ffb454");
    for(const dy of [-21,22,-46,47]) {
      const left=Math.max(-328,Math.min(328,x)), top=y+dy;
      if(bounds.some(([a,b])=>Math.abs(left-a)<53 && Math.abs(top-b)<25)) continue;
      bounds.push([left,top]);
      ctx.fillStyle="#101418ea"; ctx.fillRect(left-23,top-12,46,24);
      ctx.fillStyle="#fff"; ctx.textAlign="center"; ctx.fillText(code,left,top);
      break;
    }
  }
}
new ResizeObserver(()=>{
  canvas.width=canvas.height=Math.max(720,Math.round(canvas.clientWidth*devicePixelRatio));
  draw();
}).observe(canvas);
let drag;
canvas.onpointerdown=e=>{
  if(!e.isPrimary) return;
  canvas.setPointerCapture(e.pointerId);
  drag=[e.clientX,e.clientY,lon,lat];
};
canvas.onlostpointercapture=()=>{drag=null;};
canvas.onpointermove=e=>{
  if(!drag || !canvas.hasPointerCapture(e.pointerId)) return;
  const scale=155/canvas.clientWidth;
  rotate(drag[2]-(e.clientX-drag[0])*scale,drag[3]+(e.clientY-drag[1])*scale);
};
byId("reset").onclick=()=>rotate(-175,36);
canvas.onkeydown=e=>{
  const moves={ArrowLeft:[-10,0],ArrowRight:[10,0],ArrowUp:[0,10],ArrowDown:[0,-10]};
  if(e.key==="Home") {e.preventDefault();byId("reset").click();}
  if(Object.hasOwn(moves,e.key)) {
    e.preventDefault();
    const [x,y]=moves[e.key]; rotate(lon+x,lat+y);
  }
};
function persist() {
  try {
    if(!storageOK) throw Error();
    localStorage.setItem(storageKey,JSON.stringify(records));
    byId("status").textContent="";
  } catch {
    byId("status").textContent="Changes only last until you close this page. Download a copy before leaving.";
  }
}
function render() {
  byId("mine").setAttribute("aria-pressed",String(!demo));
  byId("sample").setAttribute("aria-pressed",String(demo));
  form.hidden=demo;
  byId("save").hidden=demo||!records.length;
  byId("note").textContent=demo?"Sample routes only. Select a trip to center it on the globe.":"Saved in this browser only. Search by airport code or city. Leave To blank for a single airport.";
  const data=trips();
  const count=new Set(data.flatMap(t=>[t.from,t.to]).filter(Boolean)).size;
  const flights=data.filter(t=>t.to).length;
  byId("count").textContent=count+" airport"+(count===1?"":"s")+"  ·  "+flights+" flight"+(flights===1?"":"s");
  const list=byId("trips"); list.replaceChildren();
  data.forEach(({from,to,date},i)=>{
    const row=document.createElement("div"); row.className="row";
    const btn=document.createElement("button"); btn.className="route";
    btn.setAttribute("aria-pressed",String(i===selected));
    const label=document.createElement("b"), detail=document.createElement("span");
    label.textContent=from+(to?" → "+to:"");
    detail.className="detail";
    detail.textContent=airports[from][0]+(to?" to "+airports[to][0]:"")+(date?" · "+date:"");
    btn.append(label,detail);
    btn.onclick=()=>{
      selected=i;
      list.querySelectorAll(".route").forEach((el,j)=>el.setAttribute("aria-pressed",String(i===j)));
      focusTrip(data[i]);
    };
    row.append(btn);
    if(!demo) {
      const remove=document.createElement("button"); remove.textContent="Remove";
      remove.setAttribute("aria-label","Remove "+label.textContent);
      remove.onclick=()=>{
        if(!confirm("Remove "+label.textContent+" from this log?"))return;
        records.splice(i,1);selected=0;persist();render();
      };
      row.append(remove);
    }
    list.append(row);
  });
  if(!demo && data.length) focusTrip(data[selected]); else rotate(-175,36);
}
byId("mine").onclick=()=>{demo=false;selected=0;render();};
byId("sample").onclick=()=>{demo=true;selected=0;render();};
const codes=Object.keys(airports);
for(const input of [byId("start"),byId("end")]) {
  input.oninput=input.onfocus=()=>{
    const query=input.value.trim().toLowerCase();
    const options=byId("matches");
    options.replaceChildren();
    if(!query)return;
    const matches=codes.filter(code=>code.toLowerCase().startsWith(query) ||
      airports[code].slice(0,2).join(" ").toLowerCase().includes(query));
    matches.sort((a,b)=>Number(b.toLowerCase().startsWith(query))-Number(a.toLowerCase().startsWith(query)));
    for(const code of matches.slice(0,30)) {
      const option=document.createElement("option");
      option.value=code+" · "+airports[code][0]+" · "+airports[code][1];
      options.append(option);
    }
  };
}
form.onsubmit=e=>{
  e.preventDefault();
  const read=id=>byId(id).value.split(" · ")[0].trim().toUpperCase();
  const from=read("start"),to=read("end");
  if(!Object.hasOwn(airports,from)||(to&&!Object.hasOwn(airports,to))||from===to) {
    byId("status").textContent="Choose valid airport codes. For a single stop, leave To blank.";
    return;
  }
  records.unshift({from,to,date:byId("day").value});
  form.reset();selected=0;persist();render();
};
byId("save").onclick=()=>{
  const link=document.createElement("a");
  link.href=URL.createObjectURL(new Blob([JSON.stringify(records,null,2)],{type:"application/json"}));
  link.download="flight-log.json"; link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
};
render();
