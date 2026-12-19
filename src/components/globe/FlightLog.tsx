"use client";

import { useEffect, useState } from "react";
import Globe, { type Pin } from "./Globe";
import styles from "./globe.module.css";

type Trip = {from:string; to?:string; date?:string};
type Airports = Record<string,(string|number)[]>;
const examples:Trip[] = [{from:"SEA",to:"HND"},{from:"HND",to:"TPE"},{from:"TPE",to:"SFO"},{from:"SFO",to:"SEA"}];
const storageKey="mango.flight-log.v1";

export default function FlightLog() {
  const [airports,setAirports]=useState<Airports>({});
  const [records,setRecords]=useState<Trip[]>([]);
  const [demo,setDemo]=useState(true);
  const [active,setActive]=useState(-1);
  const [query,setQuery]=useState("");
  const [warning,setWarning]=useState("");
  const [error,setError]=useState("");
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    import("./airports.json").then(({default:db})=>{
      setAirports(db);
      try {
        const data=JSON.parse(localStorage.getItem(storageKey)??"[]");
        if(!Array.isArray(data)||!data.every(t=>t && typeof t.from==="string" && Object.hasOwn(db,t.from)
          && typeof t.to==="string" && (!t.to || Object.hasOwn(db,t.to)) && typeof t.date==="string")) throw Error();
        setRecords(data);
        if(data.length) {setDemo(false);setActive(0);}
      } catch {setWarning("Storage unavailable. Download your log before leaving.");}
    }).catch(()=>setFailed(true));
  },[]);
  if(failed) return <p role="status">Flight data unavailable. Reload to try again.</p>;
  if(!airports.SEA) return <p role="status">Loading flight log…</p>;
  const trips=demo?examples:records;
  function pin(code:string):Pin {
    return {id:code,label:code,lat:Number(airports[code][2]),lon:Number(airports[code][3])};
  }
  const codes=Array.from(new Set(trips.flatMap(t=>t.to?[t.from,t.to]:[t.from])));
  const routes=trips.map(t=>({from:pin(t.from),to:t.to?pin(t.to):undefined}));
  const flights=trips.filter(t=>t.to).length;
  const matches=query?Object.keys(airports).filter(c=>c.startsWith(query)||
    airports[c].slice(0,2).join(" ").toUpperCase().includes(query))
    .sort((a,b)=>Number(b.startsWith(query))-Number(a.startsWith(query))).slice(0,24):[];
  function update(next:Trip[]) {
    setRecords(next);setActive(0);setError("");
    if(!warning) try {localStorage.setItem(storageKey,JSON.stringify(next));}
    catch {setWarning("Unable to save changes. Download your log before leaving.");}
  }
  return <div className={styles.layout}>
    <Globe label="Flight globe. Drag or use arrow keys to rotate." pins={codes.map(pin)} routes={routes} labels="compact" activeRoute={active}/>
    <div className={styles.panel}>
      <h2>Flight log</h2>
      <div className={styles.tabs}>
        {[true,false].map(sample=><button key={String(sample)} aria-pressed={demo===sample}
          onClick={()=>{setDemo(sample);setActive(sample?-1:0);setError("");}}>
          {sample?"Example trips":"My log"}
        </button>)}
      </div>
      {demo?<p className="muted">These are sample flights. Pick a route to see it on the globe.</p>:<>
        <p className="muted">Saved in this browser only. Enter an airport code or search by city. Leave To blank for a single airport.</p>
        <form className={styles.form} onSubmit={e=>{
          e.preventDefault();
          const data=new FormData(e.currentTarget);
          const code=(key:string)=>String(data.get(key)).split(" · ")[0].trim().toUpperCase();
          const from=code("from"),to=code("to");
          if(!Object.hasOwn(airports,from)||(to&&!Object.hasOwn(airports,to))||from===to) {
            setError("Choose valid airports. For a single stop, leave To blank.");return;
          }
          update([{from,to,date:String(data.get("date"))},...records]);
          e.currentTarget.reset();setQuery("");
        }}>
          {["from","to"].map((key,i)=><label key={key}>{i?"To (optional)":"From or visited"}
            <input name={key} placeholder={i?"TPE":"SEA"} list="airport-list" autoComplete="off" required={!i}
              onFocus={e=>setQuery(e.target.value.trim().toUpperCase())}
              onChange={e=>setQuery(e.target.value.trim().toUpperCase())}/>
          </label>)}
          <datalist id="airport-list">{matches.map(c=><option key={c} value={[c,...airports[c].slice(0,2)].join(" · ")}/>)}</datalist>
          <label>Date (optional)<input type="date" name="date"/></label>
          <button>Add to log</button>
        </form>
        <div role="status">{error||warning}</div>
      </>}
      <p className={styles.count} aria-live="polite">{codes.length} airport{codes.length===1?"":"s"} · {flights} flight{flights===1?"":"s"}</p>
      <div className={styles.list}>
        {trips.map(({from,to,date},i)=><div className={styles.row} key={i}>
          <button aria-pressed={i===active} onClick={()=>setActive(i)}>
            <strong>{from}{to && " → "+to}</strong>
            <small>{airports[from][0]}{to && " to "+airports[to][0]}{date && " · "+date}</small>
          </button>
          {!demo&&<button onClick={()=>{if(confirm("Remove this entry?")) update(records.filter((_,j)=>i!==j));}}>Remove</button>}
        </div>)}
      </div>
      {!demo && records.length>0 && <button onClick={()=>{
        const link=document.createElement("a");
        link.href=URL.createObjectURL(new Blob([JSON.stringify(records,null,2)],{type:"application/json"}));
        link.download="flight-log.json";link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
      }}>Download records (JSON)</button>}
      <small>Direct connections · <a href="https://ourairports.com/data/">OurAirports</a> · <a href="https://www.naturalearthdata.com/">Natural Earth</a></small>
    </div>
  </div>;
}
