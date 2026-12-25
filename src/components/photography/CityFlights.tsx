import { useEffect, useState } from "react";
import { cityByAirport, loadLog, publicAirports } from "../globe/flightData";

// Keep the map usable without the log. Only fetch it for supported cities.
export default function CityFlights({ city }: { city: string }) {
  const [codes, setCodes] = useState<string[]>([]);
  const supported = Object.values(cityByAirport).includes(city);
  useEffect(() => {
    if (!supported) return;
    const request = new AbortController();
    loadLog(request.signal).then(({ routes }) => {
      if (!request.signal.aborted) setCodes([...publicAirports(routes).keys()].sort());
    }).catch(() => {
      if (!request.signal.aborted) setCodes([]);
    });
    return () => request.abort();
  }, [supported]);

  const matching = codes.filter(code => cityByAirport[code] === city);
  if (!matching.length) return null;
  return (
    <div className="city-flights">
      Flight log
      {matching.map(code => (
        <a key={code} href={`/journal/?airport=${code}#flight-log`} aria-label={`Flights through ${code}`}>
          {code} ↗
        </a>
      ))}
    </div>
  );
}
