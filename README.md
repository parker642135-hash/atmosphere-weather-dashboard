# Atmosphere — Weather Dashboard

Atmosphere is a lightweight, modern weather dashboard built with Vanilla JavaScript, Tailwind CSS, and Lucide Icons. It uses the free, open-source **Open-Meteo API** to provide current weather insights and 5-day forecasts for any city worldwide without requiring an API key.

## Features

- **City Search**: Search weather by city name using the Open-Meteo Geocoding API.
- **Current Conditions**: Temperature, weather condition description, feels-like temperature, humidity, wind speed, precipitation, and pressure.
- **5-Day Weather Forecast**: High/low temperatures and weather conditions for upcoming days.
- **Dynamic UI**: Ambient background glow changes according to current weather condition.
- **Unit Toggle**: Quickly switch between Celsius (°C) and Fahrenheit (°F).
- **Recent Searches**: Saves search history locally using `localStorage` for 1-click access.
- **Responsive & Modern**: Glassmorphism aesthetic designed with Tailwind CSS, fully responsive across mobile, tablet, and desktop screens.
- **Zero Build Step**: Built using native HTML/CSS/JS ready to run in any web browser.


## Getting Started

### Prerequisites
No Node.js, npm, or build tools are required. All external libraries (Tailwind CSS, Lucide Icons) are loaded via CDN.

### Installation & Running

1. Clone or download this repository.
2. Ensure `index.html` and `script.js` are in the same folder.
3. Open `index.html` directly in any web browser (e.g., double click or use VS Code Live Server).


## API References

- **Geocoding API**: `https://geocoding-api.open-meteo.com/v1/search`
- **Weather Forecast API**: `https://api.open-meteo.com/v1/forecast`


## Technologies Used

- **HTML5**: Semantic document layout
- **Tailwind CSS (CDN)**: Utility-first styling
- **JavaScript (ES6+)**: Fetch API, DOM manipulation, `localStorage`
- **Lucide Icons**: Crisp weather and UI icons
