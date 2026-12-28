// Hourly weather for the 14 districts and the Gulf cities, from MET Norway (CC BY 4.0).
export const PLACES = [
  ['thiruvananthapuram', 'തിരുവനന്തപുരം', 8.5241, 76.9366], ['kollam', 'കൊല്ലം', 8.8932, 76.6141], ['pathanamthitta', 'പത്തനംതിട്ട', 9.2648, 76.787], ['alappuzha', 'ആലപ്പുഴ', 9.4981, 76.3388], ['kottayam', 'കോട്ടയം', 9.5916, 76.5222], ['idukki', 'ഇടുക്കി', 9.8494, 76.9797], ['ernakulam', 'എറണാകുളം', 9.9816, 76.2999], ['thrissur', 'തൃശ്ശൂർ', 10.5276, 76.2144], ['palakkad', 'പാലക്കാട്', 10.7867, 76.6548], ['malappuram', 'മലപ്പുറം', 11.051, 76.0711], ['kozhikode', 'കോഴിക്കോട്', 11.2588, 75.7804], ['wayanad', 'വയനാട്', 11.6103, 76.083], ['kannur', 'കണ്ണൂർ', 11.8745, 75.3704], ['kasaragod', 'കാസർകോട്', 12.4996, 74.9869],
  ['dubai', 'ദുബായ്', 25.2048, 55.2708], ['abudhabi', 'അബുദാബി', 24.4539, 54.3773], ['doha', 'ദോഹ', 25.2854, 51.531], ['riyadh', 'റിയാദ്', 24.7136, 46.6753], ['jeddah', 'ജിദ്ദ', 21.4858, 39.1925], ['kuwait', 'കുവൈത്ത്', 29.3759, 47.9774], ['muscat', 'മസ്കത്ത്', 23.588, 58.3829], ['manama', 'മനാമ', 26.2285, 50.586],
];
export function hours(j) {
  const out = [];
  for (const t of j.properties.timeseries) {
    const near = t.data.next_1_hours;
    if (!near) break;
    const d = t.data.instant.details;
    out.push([Date.parse(t.time) / 36e5, Math.round(d.air_temperature), near.summary.symbol_code, near.details?.precipitation_amount || 0, Math.round(d.relative_humidity ?? 0)]);
    if (out.length === 42) break;
  }
  return out;
}
export async function weather(get, old, now = new Date()) {
  const places = {};
  for (const [id, , lat, lon] of PLACES) {
    try {
      const h = hours(await get(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat}&lon=${lon}`));
      if (h.length < 12) throw new Error('too short');
      places[id] = h;
    } catch { if (old?.places?.[id]) places[id] = old.places[id]; }
    await new Promise((r) => setTimeout(r, 120));
  }
  if (Object.keys(places).length < 5) throw new Error('weather not reachable');
  return { at: now.toISOString(), places };
}
