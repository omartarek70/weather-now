# Weather

Type a city and the page shows its current conditions. One static page, no build step, no backend, no API key.

**Live:** https://omartarek70.github.io/weather-now/

## What is in here

```
index.html     the page and its search box
css/style.css  the layout (frosted card, gradient sky, decorative blur circles)
css/all.min.css, webfonts/   Font Awesome, used for the condition icon
js/script.js   city lookup and rendering
```

## How the data works

The page asks [Open-Meteo](https://open-meteo.com/) directly from the browser, which needs no key:

1. `geocoding-api.open-meteo.com/v1/search` turns the typed city into coordinates, so "Alexandria" resolves to the right place rather than a guess.
2. `api.open-meteo.com/v1/forecast` returns the current temperature, the WMO weather code, and today's min and max.
3. The WMO code is mapped to a plain description ("Light showers") and a matching Font Awesome icon, so the card never shows a bare number.
4. `timezone=auto` means "today" is the city's day, not the visitor's.

If the city is not found the card says so, and if the request fails it says that too instead of staying blank. The search box also accepts Enter, not only the button. The page loads Cairo on first open so it is never empty.

## Running it

Any static server:

```
python3 -m http.server 8000
```

then open http://localhost:8000/.

## Notes

The original script pointed at a placeholder API URL (`q={city name}&appid={API key}`), called a function that did not exist, and wrote into an undefined variable, so it could never have returned a result. Only that script was rewritten, plus a phone-width rule so the card is not clipped on a narrow screen. The markup, styling and design are unchanged.

Demo project by Omar Tarek.
