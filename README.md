# Weather now

Type a city, get current conditions and a five-day forecast. One page, no build step, no backend, no API key.

**Live:** https://omartarek70.github.io/weather-now/

## How it works

The page talks to [Open-Meteo](https://open-meteo.com/) directly from the browser:

1. `geocoding-api.open-meteo.com/v1/search` turns the typed name into coordinates. Nothing found is reported as "no place called X" rather than a silent failure.
2. `api.open-meteo.com/v1/forecast` returns current temperature, feels-like, humidity, wind, weather code, and a six-day daily min/max. The first day is today; the five below it are the forecast cards.
3. WMO weather codes are mapped to plain descriptions and an icon, so the page never shows a bare number.
4. `timezone=auto` means the days are the city's days, not the visitor's.

`?city=Cairo` in the URL loads that city straight away, so a result can be linked.

## Files

```
index.html   the page
style.css    layout, light theme, two-column grid on small screens
app.js       geocoding, forecast fetch, rendering (~150 lines)
```

## Running it

Any static server:

```
python3 -m http.server 8000
```

Then open http://localhost:8000/. Opening `index.html` from the filesystem also works, since the API sends CORS headers for `*`.

## Notes

This replaces an earlier version whose script pointed at a placeholder URL (`q={city name}&appid={API key}`) and referenced an undefined variable, so it could never have returned a result. The rewrite uses a keyless API so the demo works for anyone who opens it.

Demo project by Omar Tarek.
