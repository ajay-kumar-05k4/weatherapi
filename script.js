const apiKey = 'bd956ae4112de1cc559c18bfebe31dd1'; // Your OpenWeatherMap API key
const searchInput = document.querySelector('.inputField');
const searchBtn = document.getElementById('searchBtn');
const currentTempDiv = document.querySelector('.currentTempDiv');
const nextFiveDaysDiv = document.querySelector('.nextFiveDays');
const timeStringEl = document.getElementById('timeString');
const dateStringEl = document.getElementById('dateString');
const loadingCurrent = document.getElementById('loadingCurrent');
const loadingForecast = document.getElementById('loadingForecast');
const errorCurrent = document.getElementById('errorCurrent');
const errorForecast = document.getElementById('errorForecast');
const unitCButton = document.getElementById('unitC');
const unitFButton = document.getElementById('unitF');
let currentUnits = 'metric'; // 'metric' for C, 'imperial' for F
let lastCitySearched = '';
const LAST_CITY_KEY = 'weatherapp:lastCity';
const UNITS_KEY = 'weatherapp:units';

// Event listeners for search
searchBtn.addEventListener('click', () => {
    const city = searchInput.value.trim();
    if (city) {
        fetchWeather(city);
    }
});

searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        const city = searchInput.value.trim();
        if (city) {
            fetchWeather(city);
        }
    }
});

// Function to fetch weather data
async function fetchWeather(city) {
    try {
        // reset states
        if (errorCurrent) errorCurrent.classList.add('d-none');
        if (errorForecast) errorForecast.classList.add('d-none');
        if (loadingCurrent) loadingCurrent.classList.remove('d-none');
        if (loadingForecast) loadingForecast.classList.remove('d-none');

        // Fetch current weather
        const currentWeatherResponse = await fetch(`https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${apiKey}&units=${currentUnits}`);
        if (!currentWeatherResponse.ok) {
            throw new Error('City not found');
        }
        const currentWeatherData = await currentWeatherResponse.json();

        // Fetch 5-day forecast
        const forecastResponse = await fetch(`https://api.openweathermap.org/data/2.5/forecast?q=${city}&appid=${apiKey}&units=${currentUnits}`);
        if (!forecastResponse.ok) {
            throw new Error('Forecast not available');
        }
        const forecastData = await forecastResponse.json();

        lastCitySearched = city;
        try { localStorage.setItem(LAST_CITY_KEY, lastCitySearched); } catch {}
        displayCurrentWeather(currentWeatherData);
        displayForecast(forecastData);
        displayHourly(forecastData);
    } catch (error) {
        if (errorCurrent) {
            errorCurrent.textContent = `Error: ${error.message}`;
            errorCurrent.classList.remove('d-none');
        }
        if (errorForecast) {
            errorForecast.textContent = `Error: ${error.message}`;
            errorForecast.classList.remove('d-none');
        }
    }
    finally{
        if (loadingCurrent) loadingCurrent.classList.add('d-none');
        if (loadingForecast) loadingForecast.classList.add('d-none');
    }
}

// Function to display current weather
function displayCurrentWeather(data) {
    const { name, main, weather, wind, sys, visibility } = data;
    const temp = Math.round(main.temp);
    const description = weather[0].description;
    const icon = weather[0].icon;
    const humidity = main.humidity;
    const windSpeed = wind.speed;
    const windDeg = wind.deg;
    const feelsLike = Math.round(main.feels_like);
    const pressure = main.pressure;
    const minT = Math.round(main.temp_min);
    const maxT = Math.round(main.temp_max);
    const tempUnit = currentUnits === 'metric' ? '°C' : '°F';
    const windUnit = currentUnits === 'metric' ? 'm/s' : 'mph';
    const distanceUnit = currentUnits === 'metric' ? 'm' : 'mi';
    const sunrise = sys && sys.sunrise ? formatTime(sys.sunrise, data.timezone) : '—';
    const sunset = sys && sys.sunset ? formatTime(sys.sunset, data.timezone) : '—';
    const windDir = degToCompass(windDeg);

    const detailsEl = document.getElementById('currentDetails');
    const countryBadge = document.getElementById('currentCountry');
    if (countryBadge && data.sys && data.sys.country){
        countryBadge.textContent = data.sys.country;
    }
    currentTempDiv.querySelector('h2').textContent = name;
    detailsEl.innerHTML = `
        <div class="d-flex align-items-center mb-3">
            <img src="https://openweathermap.org/img/wn/${icon}@2x.png" alt="${description}" class="me-2">
            <div>
                <div class="h2 m-0">${temp}${tempUnit}</div>
                <div class="text-muted">${capitalize(description)}</div>
                <div class="small">H: ${maxT}${tempUnit} · L: ${minT}${tempUnit}</div>
            </div>
        </div>
        <div class="row g-2 small">
            <div class="col-6">Feels like: <strong>${feelsLike}${tempUnit}</strong></div>
            <div class="col-6">Humidity: <strong>${humidity}%</strong></div>
            <div class="col-6">Wind: <strong>${windSpeed} ${windUnit} ${windDir}</strong></div>
            <div class="col-6">Pressure: <strong>${pressure} hPa</strong></div>
            <div class="col-6">Visibility: <strong>${formatVisibility(visibility, distanceUnit)}</strong></div>
            <div class="col-6">Sunrise: <strong>${sunrise}</strong></div>
            <div class="col-6">Sunset: <strong>${sunset}</strong></div>
        </div>
    `;

    // Update hero panel
    setHero({ name, temp, tempUnit, description: capitalize(description), icon, minT, maxT, windSpeed, windUnit, humidity, pressure, visibility, sunrise, sunset, windDir });
    applyTheme(weather[0].main);
}

// Function to display 5-day forecast
function displayForecast(data) {
    const grouped = groupForecastByDay(data.list);
    const grid = document.getElementById('forecastGrid');
    const tempUnit = currentUnits === 'metric' ? '°C' : '°F';
    grid.innerHTML = '';
    Object.values(grouped).slice(0,5).forEach(dayInfo => {
        const col = document.createElement('div');
        col.className = 'col-6 col-md-4 col-lg-2';
        col.innerHTML = `
            <div class="card h-100 text-center p-2">
                <div class="small text-muted">${dayInfo.label}</div>
                <img src="https://openweathermap.org/img/wn/${dayInfo.icon}.png" alt="${dayInfo.desc}" class="mx-auto">
                <div class="fw-bold">${Math.round(dayInfo.max)}${tempUnit}</div>
                <div class="text-muted">${Math.round(dayInfo.min)}${tempUnit}</div>
                <div class="small">${capitalize(dayInfo.desc)}</div>
            </div>`;
        grid.appendChild(col);
    });
}

function groupForecastByDay(list){
    const byDay = {};
    list.forEach(item => {
        const date = new Date(item.dt * 1000);
        const key = date.toISOString().slice(0,10);
        const label = date.toLocaleDateString('en-US', { weekday: 'short' });
        const temp = item.main.temp;
        const icon = item.weather[0].icon;
        const desc = item.weather[0].description;
        if (!byDay[key]){
            byDay[key] = { label, min: temp, max: temp, icon, desc };
        } else {
            byDay[key].min = Math.min(byDay[key].min, temp);
            byDay[key].max = Math.max(byDay[key].max, temp);
            // prefer midday icon/desc (12:00) when available
            const hour = date.getHours();
            if (hour === 12){ byDay[key].icon = icon; byDay[key].desc = desc; }
        }
    });
    return byDay;
}

function degToCompass(deg){
    if (deg == null) return '';
    const dirs = ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
    const idx = Math.round(deg / 22.5) % 16;
    return dirs[idx];
}

function formatTime(unix, tzOffset){
    const date = new Date((unix + (tzOffset || 0)) * 1000);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatVisibility(v, unit){
    if (v == null) return '—';
    if (unit === 'mi') return (v/1609.34).toFixed(1) + ' mi';
    return v + ' m';
}

function capitalize(s){ return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

function setHero({ name, temp, tempUnit, description, icon, minT, maxT, windSpeed, windUnit, humidity, pressure, visibility, sunrise, sunset, windDir }){
    const cityEl = document.getElementById('heroCity');
    const descEl = document.getElementById('heroDesc');
    const iconEl = document.getElementById('heroIcon');
    const tempEl = document.getElementById('heroTemp');
    const hiloEl = document.getElementById('heroHiLo');
    const feelsEl = document.getElementById('heroFeels');
    const humEl = document.getElementById('heroHumidity');
    const windEl = document.getElementById('heroWind');
    const presEl = document.getElementById('heroPressure');
    const visEl = document.getElementById('heroVisibility');
    const sunriseEl = document.getElementById('heroSunrise');
    const sunsetEl = document.getElementById('heroSunset');
    if (cityEl) cityEl.textContent = name;
    if (descEl) descEl.textContent = description;
    if (iconEl) { iconEl.src = `https://openweathermap.org/img/wn/${icon}@2x.png`; iconEl.alt = description; }
    if (tempEl) tempEl.textContent = `${temp}${tempUnit}`;
    if (hiloEl) hiloEl.textContent = `H: ${maxT}${tempUnit} · L: ${minT}${tempUnit}`;
    if (feelsEl) feelsEl.textContent = `${Math.round(feelsLikeSafe(temp, tempUnit))}${tempUnit}`;
    if (humEl) humEl.textContent = `${humidity}%`;
    if (windEl) windEl.textContent = `${windSpeed} ${windUnit} ${windDir}`;
    if (presEl) presEl.textContent = `${pressure} hPa`;
    if (visEl) visEl.textContent = formatVisibility(visibility, currentUnits === 'metric' ? 'm' : 'mi');
    if (sunriseEl) sunriseEl.textContent = sunrise;
    if (sunsetEl) sunsetEl.textContent = sunset;
}

function feelsLikeSafe(temp, tempUnit){
    return temp; // placeholder, API provides feels_like already used earlier
}

function applyTheme(main){
    const body = document.body;
    const map = {
        'Clear': 'theme-clear',
        'Clouds': 'theme-clouds',
        'Rain': 'theme-rain',
        'Snow': 'theme-snow',
        'Thunderstorm': 'theme-thunder',
        'Drizzle': 'theme-drizzle',
        'Mist': 'theme-mist',
        'Smoke': 'theme-mist',
        'Haze': 'theme-mist',
        'Dust': 'theme-mist',
        'Fog': 'theme-mist',
        'Sand': 'theme-mist',
        'Ash': 'theme-mist',
        'Squall': 'theme-mist',
        'Tornado': 'theme-mist'
    };
    body.className = body.className
        .split(' ')
        .filter(c => !c.startsWith('theme-'))
        .join(' ');
    const theme = map[main] || 'theme-clear';
    body.classList.add(theme);
}

function displayHourly(data){
    const strip = document.getElementById('hourlyStrip');
    if (!strip) return;
    strip.innerHTML = '';
    const tempUnit = currentUnits === 'metric' ? '°C' : '°F';
    data.list.slice(0,12).forEach(item => { // next 36 hours (12 items)
        const date = new Date(item.dt * 1000);
        const time = date.toLocaleTimeString([], { hour: '2-digit' });
        const icon = item.weather[0].icon;
        const desc = capitalize(item.weather[0].description);
        const temp = Math.round(item.main.temp);
        const div = document.createElement('div');
        div.className = 'hourly-item';
        div.innerHTML = `
            <div class="time">${time}</div>
            <img src="https://openweathermap.org/img/wn/${icon}.png" alt="${desc}">
            <div class="temp">${temp}${tempUnit}</div>
            <div class="small text-muted">${desc}</div>
        `;
        strip.appendChild(div);
    });
}

function setUnits(units){
    currentUnits = units; // 'metric' or 'imperial'
    try { localStorage.setItem(UNITS_KEY, currentUnits); } catch {}
    if (unitCButton && unitFButton){
        if (units === 'metric'){
            unitCButton.classList.add('btn-primary');
            unitCButton.classList.remove('btn-outline-primary');
            unitFButton.classList.add('btn-outline-primary');
            unitFButton.classList.remove('btn-primary');
        } else {
            unitFButton.classList.add('btn-primary');
            unitFButton.classList.remove('btn-outline-primary');
            unitCButton.classList.add('btn-outline-primary');
            unitCButton.classList.remove('btn-primary');
        }
    }
    if (lastCitySearched){
        fetchWeather(lastCitySearched);
    }
}

if (unitCButton) unitCButton.addEventListener('click', () => setUnits('metric'));
if (unitFButton) unitFButton.addEventListener('click', () => setUnits('imperial'));

// Auto-load last state
try {
    const savedUnits = localStorage.getItem(UNITS_KEY);
    if (savedUnits === 'imperial' || savedUnits === 'metric'){
        currentUnits = savedUnits;
    }
} catch {}
setUnits(currentUnits);

try {
    const savedCity = localStorage.getItem(LAST_CITY_KEY);
    if (savedCity){
        lastCitySearched = savedCity;
        fetchWeather(savedCity);
        if (searchInput) searchInput.value = savedCity;
    }
} catch {}

// Clock
function updateClock() {
    if (!timeStringEl || !dateStringEl) return;
    const now = new Date();
    const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const date = now.toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    timeStringEl.textContent = time;
    dateStringEl.textContent = date;
}

updateClock();
setInterval(updateClock, 1000);
