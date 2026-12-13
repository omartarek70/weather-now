let result = document.getElementById("reslut");
let searchBtn = document.getElementById("btn-search");
let cityRef = document.getElementById("city");

// Open-Meteo reports conditions as WMO weather codes.
const WEATHER_CODES = {
    0: { text: "Clear sky", icon: "fa-sun" },
    1: { text: "Mainly clear", icon: "fa-sun" },
    2: { text: "Partly cloudy", icon: "fa-cloud-sun" },
    3: { text: "Overcast", icon: "fa-cloud" },
    45: { text: "Fog", icon: "fa-smog" },
    48: { text: "Freezing fog", icon: "fa-smog" },
    51: { text: "Light drizzle", icon: "fa-cloud-rain" },
    53: { text: "Drizzle", icon: "fa-cloud-rain" },
    55: { text: "Heavy drizzle", icon: "fa-cloud-rain" },
    56: { text: "Freezing drizzle", icon: "fa-cloud-rain" },
    57: { text: "Freezing drizzle", icon: "fa-cloud-rain" },
    61: { text: "Light rain", icon: "fa-cloud-rain" },
    63: { text: "Rain", icon: "fa-cloud-showers-heavy" },
    65: { text: "Heavy rain", icon: "fa-cloud-showers-heavy" },
    66: { text: "Freezing rain", icon: "fa-cloud-showers-heavy" },
    67: { text: "Freezing rain", icon: "fa-cloud-showers-heavy" },
    71: { text: "Light snow", icon: "fa-snowflake" },
    73: { text: "Snow", icon: "fa-snowflake" },
    75: { text: "Heavy snow", icon: "fa-snowflake" },
    77: { text: "Snow grains", icon: "fa-snowflake" },
    80: { text: "Light showers", icon: "fa-cloud-showers-heavy" },
    81: { text: "Showers", icon: "fa-cloud-showers-heavy" },
    82: { text: "Heavy showers", icon: "fa-cloud-showers-heavy" },
    85: { text: "Snow showers", icon: "fa-snowflake" },
    86: { text: "Heavy snow showers", icon: "fa-snowflake" },
    95: { text: "Thunderstorm", icon: "fa-bolt" },
    96: { text: "Thunderstorm with hail", icon: "fa-cloud-bolt" },
    99: { text: "Thunderstorm with hail", icon: "fa-cloud-bolt" }
};

function describe(code) {
    return WEATHER_CODES[code] || { text: "Current conditions", icon: "fa-cloud-sun" };
}

function showMessage(text) {
    result.innerHTML = `<div class="data">
                    <p class="min-max-details">
                        <span class="label">${text}</span>
                    </p>
                </div>`;
}

function showWeather(place, current, daily) {
    let condition = describe(current.weather_code);
    let where = [place.name, place.country].filter(Boolean).join(", ");
    let min = Math.round(daily.temperature_2m_min[0]);
    let max = Math.round(daily.temperature_2m_max[0]);

    result.innerHTML = `<div class="data">
                    <h1>${where}</h1>

                    <h2>${condition.text}</h2>

                    <p class="main-temp-details">
                        <i class="icon-placeholder fa-solid ${condition.icon}"> </i>
                        <h3 class="temp-value">${Math.round(current.temperature_2m)}&deg;</h3>
                    </p>

                    <p class="min-max-details">
                        <span class="label">min ${min}&deg;</span>
                        <span class="label">max ${max}&deg;</span>
                    </p>
                </div>`;
}

async function searchCity(name) {
    let query = (name || "").trim();
    if (!query) {
        showMessage("Type a city name first.");
        return;
    }

    showMessage("Loading&hellip;");

    try {
        let geoRes = await fetch("https://geocoding-api.open-meteo.com/v1/search?name=" +
            encodeURIComponent(query) + "&count=1&language=en&format=json");
        if (!geoRes.ok) throw new Error("geocoding request failed");
        let geo = await geoRes.json();
        let place = geo.results && geo.results[0];

        if (!place) {
            showMessage(`No city found for "${query}".`);
            return;
        }

        let forecastRes = await fetch("https://api.open-meteo.com/v1/forecast?latitude=" + place.latitude +
            "&longitude=" + place.longitude +
            "&current=temperature_2m,weather_code" +
            "&daily=temperature_2m_max,temperature_2m_min" +
            "&timezone=auto&forecast_days=1");
        if (!forecastRes.ok) throw new Error("forecast request failed");
        let forecast = await forecastRes.json();

        showWeather(place, forecast.current, forecast.daily);
    } catch (error) {
        console.error(error);
        showMessage("Could not load the weather right now. Check your connection and try again.");
    }
}

searchBtn.addEventListener("click", function () {
    searchCity(cityRef.value);
});

cityRef.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
        searchCity(cityRef.value);
    }
});

searchCity("Cairo");
