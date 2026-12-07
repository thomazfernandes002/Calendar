// Supabase Edge Function: weather
// Configure the secret in Supabase as WEATHERAPI_KEY.
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405, headers: cors });
  }

  try {
    const key = Deno.env.get("WEATHERAPI_KEY");
    if (!key) {
      return Response.json(
        { error: "Configure WEATHERAPI_KEY nos Secrets do Supabase." },
        { status: 503, headers: cors },
      );
    }

    const body = await req.json();
    const cityInput = String(body.city || "Campinas").trim().slice(0, 100) || "Campinas";
    // Remove a UF suffix when the user types, for example, "Campinas-SP".
    const city = cityInput.split("-")[0].trim() || "Campinas";
    const url = new URL("https://api.weatherapi.com/v1/current.json");
    url.searchParams.set("key", key);
    url.searchParams.set("q", city);
    url.searchParams.set("lang", "pt");

    const response = await fetch(url);
    const result = await response.json();

    if (!response.ok || result?.error) {
      const message = result?.error?.message || `WeatherAPI HTTP ${response.status}`;
      return Response.json({ error: message }, {
        status: response.status === 400 ? 404 : 502,
        headers: cors,
      });
    }

    const current = result.current || {};
    return Response.json({
      city: result.location?.name || city,
      region: result.location?.region || "",
      temperature: current.temp_c ?? null,
      unit: "C",
      text: current.condition?.text || "Condição indisponível",
      hasPrecipitation: Number(current.precip_mm || 0) > 0,
      observedAt: current.last_updated || null,
      source: "WeatherAPI",
    }, {
      headers: { ...cors, "Cache-Control": "public, max-age=600" },
    });
  } catch (error) {
    return Response.json(
      { error: error?.message || "Falha ao consultar o clima." },
      { status: 502, headers: cors },
    );
  }
});
