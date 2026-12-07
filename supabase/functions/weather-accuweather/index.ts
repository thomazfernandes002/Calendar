// Supabase Edge Function: weather-accuweather
// Configure the secret with: supabase secrets set ACCUWEATHER_API_KEY=...
// Deploy with: supabase functions deploy weather-accuweather
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "Método não permitido" }), { status: 405, headers: cors });

  try {
    const { city } = await req.json();
    const query = String(city || "Campinas, SP, Brazil").trim();
    if (!query || query.length > 100) {
      return new Response(JSON.stringify({ error: "Cidade inválida" }), { status: 400, headers: cors });
    }

    const apiKey = Deno.env.get("ACCUWEATHER_API_KEY");
    if (!apiKey) {
      return new Response(JSON.stringify({ error: "Configure ACCUWEATHER_API_KEY nos secrets do Supabase." }), { status: 503, headers: cors });
    }

    const auth = { Authorization: `Bearer ${apiKey}` };
    const locationUrl = new URL("https://dataservice.accuweather.com/locations/v1/cities/search");
    locationUrl.searchParams.set("q", query);
    locationUrl.searchParams.set("language", "pt-br");
    locationUrl.searchParams.set("countryCode", "BR");

    const locationResponse = await fetch(locationUrl, { headers: auth });
    if (!locationResponse.ok) {
      return new Response(JSON.stringify({ error: `Falha ao localizar cidade na AccuWeather (${locationResponse.status}).` }), { status: 502, headers: cors });
    }
    const locations = await locationResponse.json();
    if (!Array.isArray(locations) || !locations.length) {
      return new Response(JSON.stringify({ error: "Cidade não encontrada na AccuWeather." }), { status: 404, headers: cors });
    }

    const location = locations[0];
    const weatherUrl = new URL(`https://dataservice.accuweather.com/currentconditions/v1/${encodeURIComponent(location.Key)}`);
    weatherUrl.searchParams.set("language", "pt-br");
    weatherUrl.searchParams.set("details", "false");
    const weatherResponse = await fetch(weatherUrl, { headers: auth });
    if (!weatherResponse.ok) {
      return new Response(JSON.stringify({ error: `Falha ao consultar clima na AccuWeather (${weatherResponse.status}).` }), { status: 502, headers: cors });
    }
    const conditions = await weatherResponse.json();
    const current = Array.isArray(conditions) ? conditions[0] : null;
    if (!current) {
      return new Response(JSON.stringify({ error: "A AccuWeather não retornou condições atuais." }), { status: 502, headers: cors });
    }

    return new Response(JSON.stringify({
      city: location.LocalizedName,
      state: location.AdministrativeArea?.ID || "",
      temperature: current.Temperature?.Metric?.Value ?? null,
      unit: current.Temperature?.Metric?.Unit || "C",
      text: current.WeatherText || "Condição indisponível",
      icon: current.WeatherIcon ?? null,
      observedAt: current.LocalObservationDateTime || null,
      link: current.Link || null
    }), { headers: { ...cors, "Cache-Control": "public, max-age=900" } });
  } catch (error) {
    return new Response(JSON.stringify({ error: error?.message || "Erro ao consultar o clima." }), { status: 500, headers: cors });
  }
});
