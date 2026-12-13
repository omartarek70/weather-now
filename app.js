/* Weather now — Open-Meteo, no key and no backend.
   Geocode the city, then ask for current conditions and a five-day forecast. */
(function () {
  "use strict";

  var GEO = "https://geocoding-api.open-meteo.com/v1/search";
  var FORECAST = "https://api.open-meteo.com/v1/forecast";

  var form = document.getElementById("search");
  var input = document.getElementById("city");
  var errorBox = document.getElementById("error");
  var result = document.getElementById("result");
  var button = form.querySelector("button");

  /* WMO weather codes, grouped the way people read them. */
  var CODES = {
    0: ["Clear sky", "\u2600\ufe0f"],
    1: ["Mainly clear", "\ud83c\udf24\ufe0f"],
    2: ["Partly cloudy", "\u26c5"],
    3: ["Overcast", "\u2601\ufe0f"],
    45: ["Fog", "\ud83c\udf2b\ufe0f"],
    48: ["Rime fog", "\ud83c\udf2b\ufe0f"],
    51: ["Light drizzle", "\ud83c\udf26\ufe0f"],
    53: ["Drizzle", "\ud83c\udf26\ufe0f"],
    55: ["Heavy drizzle", "\ud83c\udf26\ufe0f"],
    61: ["Light rain", "\ud83c\udf27\ufe0f"],
    63: ["Rain", "\ud83c\udf27\ufe0f"],
    65: ["Heavy rain", "\ud83c\udf27\ufe0f"],
    71: ["Light snow", "\ud83c\udf28\ufe0f"],
    73: ["Snow", "\ud83c\udf28\ufe0f"],
    75: ["Heavy snow", "\u2744\ufe0f"],
    80: ["Rain showers", "\ud83c\udf26\ufe0f"],
    81: ["Rain showers", "\ud83c\udf26\ufe0f"],
    82: ["Violent showers", "\u26c8\ufe0f"],
    95: ["Thunderstorm", "\u26c8\ufe0f"],
    96: ["Thunderstorm, hail", "\u26c8\ufe0f"],
    99: ["Thunderstorm, hail", "\u26c8\ufe0f"]
  };

  function describe(code) {
    return CODES[code] || ["Unknown", "\ud83c\udf00"];
  }

  function setError(message) {
    errorBox.textContent = message || "";
    errorBox.hidden = !message;
  }

  function dayName(iso) {
    var date = new Date(iso + "T12:00:00");
    return date.toLocaleDateString(undefined, { weekday: "short" });
  }

  async function geocode(name) {
    var url = GEO + "?name=" + encodeURIComponent(name) + "&count=1&language=en&format=json";
    var response = await fetch(url);
    if (!response.ok) throw new Error("The place search is not answering right now.");
    var data = await response.json();
    if (!data.results || !data.results.length) {
      throw new Error('No place called "' + name + '" was found. Try a city name.');
    }
    return data.results[0];
  }

  async function load(city) {
    button.disabled = true;
    setError("");
    try {
      var place = await geocode(city);
      var url = FORECAST + "?latitude=" + place.latitude + "&longitude=" + place.longitude +
        "&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m" +
        "&daily=weather_code,temperature_2m_max,temperature_2m_min" +
        "&timezone=auto&forecast_days=6";
      var response = await fetch(url);
      if (!response.ok) throw new Error("The forecast is not answering right now. Try again in a moment.");
      var data = await response.json();
      render(place, data);
    } catch (error) {
      setError(error.message || "Something went wrong. Try again.");
      result.hidden = true;
    } finally {
      button.disabled = false;
    }
  }

  function render(place, data) {
    var now = data.current;
    var daily = data.daily;
    var here = describe(now.weather_code);

    var label = place.name;
    if (place.admin1 && place.admin1 !== place.name) label += ", " + place.admin1;
    if (place.country) label += ", " + place.country;

    document.getElementById("place").textContent = label;
    document.getElementById("coords").textContent =
      place.latitude.toFixed(2) + "\u00b0, " + place.longitude.toFixed(2) + "\u00b0 \u00b7 " +
      data.timezone;
    document.getElementById("temp").textContent = Math.round(now.temperature_2m) + "\u00b0";
    document.getElementById("icon").textContent = here[1];
    document.getElementById("condition").textContent = here[0];
    document.getElementById("feels").textContent = Math.round(now.apparent_temperature) + "\u00b0";
    document.getElementById("humidity").textContent = Math.round(now.relative_humidity_2m) + "%";
    document.getElementById("wind").textContent = Math.round(now.wind_speed_10m) + " km/h";
    document.getElementById("range").textContent =
      Math.round(daily.temperature_2m_max[0]) + "\u00b0 / " + Math.round(daily.temperature_2m_min[0]) + "\u00b0";

    var list = document.getElementById("forecast");
    list.innerHTML = "";
    for (var i = 1; i < daily.time.length; i++) {
      var info = describe(daily.weather_code[i]);
      var item = document.createElement("li");
      item.innerHTML =
        '<span class="day">' + dayName(daily.time[i]) + "</span>" +
        '<span class="glyph" title="' + info[0] + '">' + info[1] + "</span>" +
        '<span class="high">' + Math.round(daily.temperature_2m_max[i]) + "\u00b0</span> " +
        '<span class="low">' + Math.round(daily.temperature_2m_min[i]) + "\u00b0</span>";
      list.appendChild(item);
    }

    result.hidden = false;
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var city = input.value.trim();
    if (!city) return;
    load(city);
  });

  /* A city in the URL opens straight onto it, so a result can be linked. */
  var preset = new URLSearchParams(window.location.search).get("city");
  if (preset) {
    input.value = preset;
    load(preset);
  }
})();
