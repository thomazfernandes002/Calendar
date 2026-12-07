// Supabase Edge Function: weather
// Configure the secret with: supabase secrets set ACCUWEATHER_API_KEY=...
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405, headers: cors });
  try {
    const key = Deno.env.get("ACCUWEATHER_API_KEY");
    if (!key) return Response.json({ error: "Configure ACCUWEATHER_API_KEY nos secrets do Supabase." }, { status: 503, headers: cors });
    const body = await req.json();
    const city = String(body.city || "Campinas").trim().slice(0, 100) || "Campinas";
    const headers = { Authorization: `Bearer ${key}` };
    const q = encodeURIComponent(city.includes("-") ? city.split("-")[0].trim() : city);
    const locRes = await fetch(`https://dataservice.accuweather.com/locations/v1/cities/search?q=${q}&countryCode=BR&language=pt-br`, { headers });
    if (!locRes.ok) throw new Error(`AccuWeather location search: HTTP ${locRes.status}`);
    const locations = await locRes.json();
    if (!locations?.length) return Response.json({ error: `Cidade não encontrada: ${city}` }, { status: 404, headers: cors });
    const loc = locations[0];
    const wxRes = await fetch(`https://dataservice.accuweather.com/currentconditions/v1/${loc.Key}?language=pt-br&details=true`, { headers });
    if (!wxRes.ok) throw new Error(`AccuWeather current conditions: HTTP ${wxRes.status}`);
    const conditions = await wxRes.json();
    const w = conditions?.[0];
    if (!w) throw new Error("AccuWeather não retornou condições atuais.");
    return Response.json({
      city: loc.LocalizedName || city,
      region: loc.AdministrativeArea?.LocalizedName || "",
      temperature: w.Temperature?.Metric?.Value ?? null,
      unit: w.Temperature?.Metric?.Unit || "C",
      text: w.WeatherText || "Condição indisponível",
      hasPrecipitation: !!w.HasPrecipitation,
      observedAt: w.LocalObservationDateTime || null,
      source: "AccuWeather"
    }, { headers: { ...cors, "Cache-Control": "public, max-age=600" } });
  } catch (e) {
    return Response.json({ error: e?.message || "Falha ao consultar o clima." }, { status: 502, headers: cors });
  }
});