let result = document.getElementById("reslut");
let searchBtn = document.getElementById("btn-search");
let cityRef = document.getElementById("city");
let suggestions = document.getElementById("suggestions");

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

// Photon returns streets and houses too; only places make sense here.
const PLACE_TYPES = ["city", "town", "village", "hamlet", "locality", "district",
    "county", "state", "region", "country", "administrative"];

let found = [];
let timer = null;
let requestId = 0;

function describe(code) {
    return WEATHER_CODES[code] || { text: "Current conditions", icon: "fa-cloud-sun" };
}

function isArabic(text) {
    return /[\u0600-\u06FF]/.test(text);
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
    let min = Math.round(daily.temperature_2m_min[0]);
    let max = Math.round(daily.temperature_2m_max[0]);

    result.innerHTML = `<div class="data">
                    <h1>${place.label}</h1>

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

async function loadWeather(place) {
    clearSuggestions();
    cityRef.value = place.name;
    showMessage("Loading&hellip;");

    try {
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

function clearSuggestions() {
    found = [];
    suggestions.innerHTML = "";
}

function placeLabel(props) {
    let name = props.name || props.city || "";
    let parts = [];
    if (props.state && props.state !== name) parts.push(props.state);
    if (props.country && props.country !== name) parts.push(props.country);
    return { name: name, where: parts.join(", ") };
}

function renderSuggestions(places) {
    found = places;
    suggestions.innerHTML = "";

    places.forEach(function (place) {
        let button = document.createElement("button");
        button.type = "button";
        button.innerHTML = `${place.name}` +
            (place.where ? ` <span class="country">${place.where}</span>` : "");
        button.addEventListener("click", function () {
            loadWeather(place);
        });
        suggestions.appendChild(button);
    });
}

async function suggestFromOpenMeteo(q, id, lang) {
    let res = await fetch("https://geocoding-api.open-meteo.com/v1/search?name=" +
        encodeURIComponent(q) + "&count=8&language=" + lang + "&format=json");
    if (!res.ok) throw new Error("geocoding request failed");
    let data = await res.json();
    if (id !== requestId) return [];

    return (data.results || []).map(function (place) {
        let where = [place.admin1, place.country].filter(function (part) {
            return part && part !== place.name && !(part.indexOf(place.name) !== -1);
        }).join(", ");
        return {
            name: place.name,
            where: where,
            label: place.name + (where ? ", " + where : ""),
            latitude: place.latitude,
            longitude: place.longitude
        };
    });
}

async function suggest(query) {
    let q = query.trim();
    if (q.length < 1) {
        clearSuggestions();
        return;
    }

    let id = ++requestId;

    // Arabic names: Open-Meteo's geocoder with language=ar returns the Arabic
    // name and country, which Photon does not. Photon stays the fallback.
    let arabic = isArabic(q);

    if (arabic) {
        try {
            let places = await suggestFromOpenMeteo(q, id, "ar");
            if (id !== requestId) return;
            if (places.length) {
                renderSuggestions(places.slice(0, 6));
                return;
            }
        } catch (error) {
            console.error(error);
        }
    }
    // Ask Photon for towns and cities only; without the filter a prefix like
    // "ca" comes back as countries instead of places.
    let url = "https://photon.komoot.io/api/?q=" + encodeURIComponent(q) +
        "&limit=10&osm_tag=place:city&osm_tag=place:town&osm_tag=place:village";
    if (!isArabic(q)) url += "&lang=en";

    try {
        let res = await fetch(url);
        if (!res.ok) throw new Error("suggestion request failed");
        let data = await res.json();
        if (id !== requestId) return;

        let seen = {};
        let places = [];

        (data.features || []).forEach(function (feature) {
            let props = feature.properties || {};
            if (props.type && PLACE_TYPES.indexOf(props.type) === -1) return;
            if (!props.name || !feature.geometry) return;

            let coords = feature.geometry.coordinates;
            let label = placeLabel(props);
            let key = label.name + "|" + label.where;
            if (seen[key]) return;
            seen[key] = true;

            places.push({
                name: label.name,
                where: label.where,
                label: label.name + (label.where ? ", " + label.where : ""),
                latitude: coords[1],
                longitude: coords[0]
            });
        });

        if (places.length) {
            renderSuggestions(places.slice(0, 6));
            return;
        }
    } catch (error) {
        console.error(error);
    }

    // Photon is the better prefix matcher, but it is a single free host: when
    // it is unreachable, fall back to Open-Meteo's geocoder so typing still
    // offers places instead of nothing.
    try {
        let places = await suggestFromOpenMeteo(q, id, arabic ? "ar" : "en");
        if (id !== requestId) return;
        renderSuggestions(places.slice(0, 6));
    } catch (error) {
        console.error(error);
        clearSuggestions();
    }
}

async function searchCity(name) {
    let query = (name || "").trim();
    if (!query) {
        showMessage("Type a city name first.");
        return;
    }

    if (found.length) {
        loadWeather(found[0]);
        return;
    }

    showMessage("Searching&hellip;");
    await suggest(query);

    if (found.length) {
        loadWeather(found[0]);
    } else {
        showMessage(`No city found for "${query}".`);
    }
}

cityRef.addEventListener("input", function () {
    clearTimeout(timer);
    let value = cityRef.value;
    timer = setTimeout(function () {
        suggest(value);
    }, 280);
});

cityRef.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
        event.preventDefault();
        if (found.length) {
            loadWeather(found[0]);
        } else {
            searchCity(cityRef.value);
        }
    }
});

searchBtn.addEventListener("click", function () {
    searchCity(cityRef.value);
});

// First paint, so the card is never empty.
loadWeather({ name: "Cairo", label: "Cairo, Egypt", latitude: 30.06263, longitude: 31.24967 });
