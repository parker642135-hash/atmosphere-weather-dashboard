/**
 * Atmosphere Weather Dashboard Application
 * Uses Open-Meteo API (Geocoding + Weather Forecast)
 */

// --- Application State ---
const state = {
  unit: 'C', // 'C' or 'F'
  currentData: null,
  locationData: null,
  recentSearches: JSON.parse(localStorage.getItem('atmosphere_recents')) || ['Tokyo', 'London', 'New York']
};

// --- WMO Weather Code Interpreter ---
const WMO_CODES = {
  0: { label: 'Clear Sky', icon: 'sun', glow: 'from-amber-500/20' },
  1: { label: 'Mainly Clear', icon: 'cloud-sun', glow: 'from-sky-500/20' },
  2: { label: 'Partly Cloudy', icon: 'cloud-sun', glow: 'from-sky-500/20' },
  3: { label: 'Overcast', icon: 'cloud', glow: 'from-slate-500/20' },
  45: { label: 'Foggy', icon: 'cloud-fog', glow: 'from-slate-600/20' },
  48: { label: 'Depositing Rime Fog', icon: 'cloud-fog', glow: 'from-slate-600/20' },
  51: { label: 'Light Drizzle', icon: 'cloud-drizzle', glow: 'from-blue-500/20' },
  53: { label: 'Moderate Drizzle', icon: 'cloud-drizzle', glow: 'from-blue-500/20' },
  55: { label: 'Dense Drizzle', icon: 'cloud-drizzle', glow: 'from-blue-600/20' },
  61: { label: 'Slight Rain', icon: 'cloud-rain', glow: 'from-blue-500/20' },
  63: { label: 'Moderate Rain', icon: 'cloud-rain', glow: 'from-blue-600/20' },
  65: { label: 'Heavy Rain', icon: 'cloud-rain-wind', glow: 'from-blue-700/20' },
  71: { label: 'Slight Snow', icon: 'snowflake', glow: 'from-indigo-400/20' },
  73: { label: 'Moderate Snow', icon: 'snowflake', glow: 'from-indigo-500/20' },
  75: { label: 'Heavy Snow', icon: 'snowflake', glow: 'from-indigo-600/20' },
  80: { label: 'Rain Showers', icon: 'cloud-rain', glow: 'from-blue-500/20' },
  81: { label: 'Moderate Showers', icon: 'cloud-rain', glow: 'from-blue-600/20' },
  82: { label: 'Violent Showers', icon: 'cloud-rain-wind', glow: 'from-blue-700/20' },
  95: { label: 'Thunderstorm', icon: 'cloud-lightning', glow: 'from-purple-600/20' },
  96: { label: 'Thunderstorm & Hail', icon: 'cloud-lightning', glow: 'from-purple-700/20' },
  99: { label: 'Heavy Thunderstorm', icon: 'cloud-lightning', glow: 'from-purple-800/20' }
};

// --- DOM Elements ---
const searchForm = document.getElementById('searchForm');
const cityInput = document.getElementById('cityInput');
const loadingState = document.getElementById('loadingState');
const errorState = document.getElementById('errorState');
const errorTitle = document.getElementById('errorTitle');
const errorMessage = document.getElementById('errorMessage');
const dashboardView = document.getElementById('dashboardView');
const recentSearchesContainer = document.getElementById('recentSearches');

const unitCBtn = document.getElementById('unitC');
const unitFBtn = document.getElementById('unitF');

// Weather Display Elements
const cityNameEl = document.getElementById('cityName');
const countryNameEl = document.getElementById('countryName');
const currentDateEl = document.getElementById('currentDate');
const currentTempEl = document.getElementById('currentTemp');
const weatherConditionEl = document.getElementById('weatherCondition');
const weatherIconContainer = document.getElementById('weatherIconContainer');
const feelsLikeEl = document.getElementById('feelsLike');

const humidityValEl = document.getElementById('humidityVal');
const windValEl = document.getElementById('windVal');
const precipValEl = document.getElementById('precipVal');
const pressureValEl = document.getElementById('pressureVal');
const forecastContainer = document.getElementById('forecastContainer');
const bgGlow = document.getElementById('bgGlow');

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
  renderRecentSearches();
  // Load default city or last searched city
  const initialCity = state.recentSearches[0] || 'Tokyo';
  getWeatherData(initialCity);

  // Setup Unit Switchers
  unitCBtn.addEventListener('click', () => setUnit('C'));
  unitFBtn.addEventListener('click', () => setUnit('F'));

  // Setup Search Form
  searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const query = cityInput.value.trim();
    if (query) {
      getWeatherData(query);
      cityInput.value = '';
    }
  });
});

// --- Temperature Helpers ---
function formatTemp(tempC) {
  if (tempC === null || tempC === undefined) return '--';
  if (state.unit === 'F') {
    return `${Math.round((tempC * 9) / 5 + 32)}°F`;
  }
  return `${Math.round(tempC)}°C`;
}

function setUnit(unit) {
  if (state.unit === unit) return;
  state.unit = unit;

  if (unit === 'C') {
    unitCBtn.classList.add('bg-sky-500', 'text-white');
    unitCBtn.classList.remove('text-slate-400');
    unitFBtn.classList.remove('bg-sky-500', 'text-white');
    unitFBtn.classList.add('text-slate-400');
  } else {
    unitFBtn.classList.add('bg-sky-500', 'text-white');
    unitFBtn.classList.remove('text-slate-400');
    unitCBtn.classList.remove('bg-sky-500', 'text-white');
    unitCBtn.classList.add('text-slate-400');
  }

  // Re-render dashboard if data exists
  if (state.currentData && state.locationData) {
    renderDashboard();
  }
}

// --- Main Data Fetching Logic ---
async function getWeatherData(cityQuery) {
  showLoading();

  try {
    // 1. Geocoding API Call
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityQuery)}&count=1&language=en&format=json`;
    const geoRes = await fetch(geoUrl);
    
    if (!geoRes.ok) throw new Error('Failed to reach geocoding service');
    
    const geoData = await geoRes.json();

    if (!geoData.results || geoData.results.length === 0) {
      showError('City Not Found', `We couldn't find "${cityQuery}". Please check the spelling and try again.`);
      return;
    }

    const location = geoData.results[0];
    state.locationData = {
      name: location.name,
      country: location.country || '',
      admin1: location.admin1 || '',
      lat: location.latitude,
      lon: location.longitude
    };

    // 2. Weather Forecast API Call
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,surface_pressure,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto`;
    const weatherRes = await fetch(weatherUrl);

    if (!weatherRes.ok) throw new Error('Failed to fetch weather forecast');

    state.currentData = await weatherRes.json();

    // Update Recents
    saveRecentSearch(location.name);

    // Render Data
    renderDashboard();
    showDashboard();

  } catch (err) {
    console.error(err);
    showError('Network / Server Error', 'An error occurred while fetching data. Please try again later.');
  }
}

// --- Render Logic ---
function renderDashboard() {
  const current = state.currentData.current;
  const daily = state.currentData.daily;
  const location = state.locationData;

  // Header Details
  cityNameEl.textContent = location.name;
  countryNameEl.textContent = location.admin1 ? `${location.admin1}, ${location.country}` : location.country;
  
  const now = new Date();
  currentDateEl.textContent = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  // Temperature & Condition
  currentTempEl.textContent = formatTemp(current.temperature_2m);
  
  const weatherInfo = WMO_CODES[current.weather_code] || { label: 'Unknown', icon: 'cloud', glow: 'from-slate-500/20' };
  weatherConditionEl.textContent = weatherInfo.label;
  feelsLikeEl.textContent = `Feels like ${formatTemp(current.apparent_temperature)}`;

  // Set Main Weather Icon
  weatherIconContainer.innerHTML = `<i data-lucide="${weatherInfo.icon}" class="w-16 h-16 md:w-20 md:h-20"></i>`;

  // Update background glow based on condition
  bgGlow.className = `fixed inset-0 pointer-events-none transition-all duration-1000 opacity-40 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] ${weatherInfo.glow} via-slate-950/80 to-slate-950`;

  // Key Metrics
  humidityValEl.textContent = `${current.relative_humidity_2m}%`;
  windValEl.textContent = `${Math.round(current.wind_speed_10m)} km/h`;
  precipValEl.textContent = `${current.precipitation} mm`;
  pressureValEl.textContent = `${Math.round(current.surface_pressure)} hPa`;

  // 5-Day Forecast Rendering
  forecastContainer.innerHTML = '';
  
  // Show next 5 days (starting from tomorrow - index 1)
  for (let i = 1; i <= 5; i++) {
    if (!daily.time[i]) break;

    const date = new Date(daily.time[i] + 'T00:00:00');
    const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
    const dayDate = date.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric' });
    
    const code = daily.weather_code[i];
    const info = WMO_CODES[code] || { label: 'Clear', icon: 'sun' };
    const maxTemp = formatTemp(daily.temperature_2m_max[i]);
    const minTemp = formatTemp(daily.temperature_2m_min[i]);

    const card = document.createElement('div');
    card.className = 'bg-slate-900/50 border border-slate-800/80 rounded-2xl p-4 text-center backdrop-blur-md flex flex-col items-center justify-between space-y-3 hover:border-slate-700 transition duration-300';
    
    card.innerHTML = `
      <div>
        <p class="text-sm font-semibold text-slate-200">${dayName}</p>
        <p class="text-[10px] text-slate-500">${dayDate}</p>
      </div>
      <div class="p-2.5 bg-slate-800/40 rounded-xl text-sky-400">
        <i data-lucide="${info.icon}" class="w-6 h-6"></i>
      </div>
      <p class="text-xs text-slate-400 font-medium truncate max-w-[100px]">${info.label}</p>
      <div class="flex items-center gap-2 text-xs font-semibold">
        <span class="text-slate-100">${maxTemp}</span>
        <span class="text-slate-500">${minTemp}</span>
      </div>
    `;

    forecastContainer.appendChild(card);
  }

  // Refresh Lucide Icons
  lucide.createIcons();
}

// --- Recent Searches Logic ---
function saveRecentSearch(cityName) {
  let recents = state.recentSearches.filter(item => item.toLowerCase() !== cityName.toLowerCase());
  recents.unshift(cityName);
  if (recents.length > 5) recents.pop(); // Keep max 5

  state.recentSearches = recents;
  localStorage.setItem('atmosphere_recents', JSON.stringify(recents));
  renderRecentSearches();
}

function renderRecentSearches() {
  recentSearchesContainer.innerHTML = `
    <span class="text-slate-500 font-medium flex items-center gap-1"><i data-lucide="history" class="w-3 h-3"></i> Recent:</span>
  `;

  state.recentSearches.forEach(city => {
    const btn = document.createElement('button');
    btn.className = 'px-2.5 py-1 bg-slate-900/80 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 rounded-lg text-slate-300 transition text-xs backdrop-blur-sm';
    btn.textContent = city;
    btn.onclick = () => getWeatherData(city);
    recentSearchesContainer.appendChild(btn);
  });

  lucide.createIcons();
}

// --- UI State Toggles ---
function showLoading() {
  loadingState.classList.remove('hidden');
  errorState.classList.add('hidden');
  dashboardView.classList.add('hidden');
}

function showDashboard() {
  loadingState.classList.add('hidden');
  errorState.classList.add('hidden');
  dashboardView.classList.remove('hidden');
}

function showError(title, message) {
  loadingState.classList.add('hidden');
  dashboardView.classList.add('hidden');
  errorState.classList.remove('hidden');

  errorTitle.textContent = title;
  errorMessage.textContent = message;
  lucide.createIcons();
}
