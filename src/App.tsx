import React, { useState, useEffect, useRef } from 'react';
import { 
  CityGeocoding, 
  WeatherData, 
  TemperatureUnit,
  CurrentWeather,
  DailyForecast
} from './types';
import { 
  getWeatherCondition, 
  generateRecommendations, 
  POPULAR_CITIES, 
  formatTemp, 
  formatWindSpeed, 
  getDayName, 
  formatDatePretty 
} from './weatherUtils';
import WeatherIcon from './components/WeatherIcon';
import TemperatureChart from './components/TemperatureChart';

const DEFAULT_CITY: CityGeocoding = {
  name: 'New York',
  country: 'United States',
  latitude: 40.7128,
  longitude: -74.0060,
  country_code: 'US',
  admin1: 'New York'
};

export default function App() {
  const [selectedCity, setSelectedCity] = useState<CityGeocoding>(() => {
    const saved = localStorage.getItem('weather_selected_city');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return DEFAULT_CITY;
      }
    }
    return DEFAULT_CITY;
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<CityGeocoding[]>([]);
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
  const [unit, setUnit] = useState<TemperatureUnit>(() => {
    const saved = localStorage.getItem('weather_temp_unit');
    return (saved as TemperatureUnit) || 'C';
  });
  
  const [isLoading, setIsLoading] = useState(false);
  const [isSearchingSuggestions, setIsSearchingSuggestions] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const suggestionRef = useRef<HTMLDivElement>(null);

  // Sync unit choice to local storage
  useEffect(() => {
    localStorage.setItem('weather_temp_unit', unit);
  }, [unit]);

  // Sync selected city choice to local storage
  useEffect(() => {
    localStorage.setItem('weather_selected_city', JSON.stringify(selectedCity));
  }, [selectedCity]);

  // Dismiss suggestions dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (suggestionRef.current && !suggestionRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Fetch Weather details based on selected City coordinates
  useEffect(() => {
    let active = true;

    async function fetchWeather() {
      setIsLoading(true);
      setError(null);
      try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${selectedCity.latitude}&longitude=${selectedCity.longitude}&current_weather=true&daily=temperature_2m_max,temperature_2m_min,weathercode&timezone=auto`;
        const res = await fetch(url);
        if (!res.ok) throw new Error('Failed to communicate with Weather API.');
        const data = await res.json();
        
        if (active) {
          if (!data || !data.current_weather || !data.daily) {
            throw new Error('Incomplete weather information returned.');
          }
          
          // Map raw data API structure correctly to our types
          const mappedData: WeatherData = {
            latitude: data.latitude,
            longitude: data.longitude,
            generationtime_ms: data.generationtime_ms,
            utc_offset_seconds: data.utc_offset_seconds,
            timezone: data.timezone,
            timezone_abbreviation: data.timezone_abbreviation,
            elevation: data.elevation,
            current_weather: {
              temperature: data.current_weather.temperature,
              windspeed: data.current_weather.windspeed,
              winddirection: data.current_weather.winddirection,
              weathercode: data.current_weather.weathercode,
              time: data.current_weather.time
            },
            daily: {
              time: data.daily.time,
              temperature_2m_max: data.daily.temperature_2m_max,
              temperature_2m_min: data.daily.temperature_2m_min,
              weathercode: data.daily.weathercode
            }
          };

          setWeatherData(mappedData);
        }
      } catch (err: any) {
        if (active) {
          setError(err.message || 'Network error: could not load weather data.');
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    fetchWeather();

    return () => {
      active = false;
    };
  }, [selectedCity]);

  // Fetch geocoding suggestion list as the user types
  useEffect(() => {
    if (searchQuery.trim().length < 3) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearchingSuggestions(true);
      try {
        const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(searchQuery)}&count=5&language=en&format=json`;
        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          if (data && data.results) {
            // Map results appropriately
            const mappedResults: CityGeocoding[] = data.results.map((r: any) => ({
              name: r.name,
              latitude: r.latitude,
              longitude: r.longitude,
              country: r.country,
              admin1: r.admin1,
              country_code: r.country_code
            }));
            setSuggestions(mappedResults);
          } else {
            setSuggestions([]);
          }
        }
      } catch (e) {
        // Silently ignore typing search exceptions to keep interaction fluid
      } finally {
        setIsSearchingSuggestions(false);
      }
    }, 450); // Debounce typing input by 450ms

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Handle direct Enter submission or search button click
  const handleDirectSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setIsLoading(true);
    setError(null);
    setShowSuggestions(false);

    try {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(searchQuery)}&count=1&language=en&format=json`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Network communication failure.');
      const data = await res.json();
      
      if (data && data.results && data.results.length > 0) {
        const firstMatch: CityGeocoding = {
          name: data.results[0].name,
          latitude: data.results[0].latitude,
          longitude: data.results[0].longitude,
          country: data.results[0].country,
          admin1: data.results[0].admin1,
          country_code: data.results[0].country_code
        };
        setSelectedCity(firstMatch);
        setSearchQuery('');
      } else {
        setError(`City "${searchQuery}" not found. Please verify spelling.`);
      }
    } catch (err) {
      setError('Could not connect to geocoding services. Please check network.');
    } finally {
      setIsLoading(false);
    }
  };

  const selectSuggestion = (city: CityGeocoding) => {
    setSelectedCity(city);
    setSearchQuery('');
    setShowSuggestions(false);
  };

  // Extract variables safely
  const currentTemp = weatherData?.current_weather.temperature ?? 0;
  const currentWindSpeed = weatherData?.current_weather.windspeed ?? 0;
  const currentWindDirection = weatherData?.current_weather.winddirection ?? 0;
  const currentWeatherCode = weatherData?.current_weather.weathercode ?? 0;
  const currentCondition = getWeatherCondition(currentWeatherCode);

  // Compile max / min lists for simple parsing
  const formattedDaily: DailyForecast = {
    time: weatherData?.daily.time ?? [],
    temperature_2m_max: weatherData?.daily.temperature_2m_max ?? [],
    temperature_2m_min: weatherData?.daily.temperature_2m_min ?? [],
    weathercode: weatherData?.daily.weathercode ?? [],
  };

  const recommendations = generateRecommendations(currentTemp, currentWeatherCode, currentWindSpeed);

  // Custom flag helper using country code
  const getFlagEmoji = (countryCode?: string) => {
    if (!countryCode) return '';
    const codePoints = countryCode
      .toUpperCase()
      .split('')
      .map(char =>  127397 + char.charCodeAt(0));
    try {
      return String.fromCodePoint(...codePoints);
    } catch (e) {
      return countryCode;
    }
  };

  return (
    <div className={`min-h-screen transition-colors duration-700 font-sans pb-12 ${currentCondition.bgAppClass}`}>
      
      {/* Visual Ambient Atmosphere Effect in header */}
      <div className="absolute top-0 left-0 right-0 h-96 overflow-hidden pointer-events-none z-0">
        <div className={`absolute -top-40 left-1/2 -translate-x-1/2 w-[700px] h-[400px] rounded-full blur-3xl opacity-20 bg-gradient-to-br ${currentCondition.bgGradient} animate-pulse-subtle`}></div>
      </div>

      <header className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-6 pb-2" id="header-container">
        <div className="flex flex-row items-center justify-between border-b border-slate-200/50 pb-4">
          
          {/* Logo Brand with a beautiful mini pulse brain */}
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-2xl bg-gradient-to-br ${currentCondition.bgGradient} text-white shadow-md shadow-slate-200/50`}>
              <WeatherIcon name={currentCondition.iconName} size={22} className="animate-spin-slow" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-1.5">
                Weather Intelligence
              </h1>
              <p className="text-xs font-mono font-medium text-slate-500 hidden sm:block">
                Powered by Open-Meteo REST API
              </p>
            </div>
          </div>

          {/* Celsius/Fahrenheit Unit Switcher Toggle */}
          <div className="flex items-center bg-white/80 backdrop-blur-md rounded-full p-1 border border-slate-200 shadow-xs" id="unit-switcher">
            <button
              onClick={() => setUnit('C')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold tracking-wide transition-all duration-300 ${
                unit === 'C'
                  ? `bg-slate-950 text-white shadow-sm`
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              °C
            </button>
            <button
              onClick={() => setUnit('F')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold tracking-wide transition-all duration-300 ${
                unit === 'F'
                  ? `bg-slate-950 text-white shadow-sm`
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              °F
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6" id="dashboard-main">
        
        {/* Left Column: Search & Current Weather Info */}
        <section className="lg:col-span-5 flex flex-col gap-6" id="left-column">
          
          {/* Search Card Container */}
          <div className="bg-white/85 backdrop-blur-md border border-slate-100 rounded-3xl p-5 shadow-xs relative" id="search-card">
            <h2 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
              <WeatherIcon name="Search" size={14} className="text-slate-400" />
              Analyze Another Location
            </h2>

            {/* Form */}
            <form onSubmit={handleDirectSearch} className="relative flex gap-2" ref={suggestionRef}>
              <div className="relative flex-grow">
                <input
                  type="text"
                  placeholder="Type city name (e.g. Paris, Tokyo...)"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setShowSuggestions(true);
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  className="w-full bg-slate-50/80 border border-slate-200 hover:border-slate-300 focus:border-slate-800 text-slate-900 placeholder-slate-400 text-sm rounded-2xl pl-10 pr-4 py-3 outline-none transition-all duration-200 font-medium"
                />
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                  <WeatherIcon name="MapPin" size={16} />
                </div>

                {/* Suggestions Dropdown overlay */}
                {showSuggestions && searchQuery.trim().length >= 3 && (
                  <div className="absolute left-0 right-0 top-full mt-2 bg-white border border-slate-100 rounded-2xl shadow-xl z-50 overflow-hidden divide-y divide-slate-50 animate-fade-in">
                    {isSearchingSuggestions && (
                      <div className="px-4 py-3 text-xs text-slate-400 italic flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-slate-400 animate-ping"></span>
                        Retrieving suggestions...
                      </div>
                    )}
                    {!isSearchingSuggestions && suggestions.length === 0 && (
                      <div className="px-4 py-3 text-xs text-slate-400 italic">
                        No matches found. Check spelling.
                      </div>
                    )}
                    {suggestions.map((city, idx) => (
                      <button
                        key={`suggestion-${idx}`}
                        type="button"
                        onClick={() => selectSuggestion(city)}
                        className="w-full text-left px-4 py-3 hover:bg-slate-50 text-sm text-slate-800 font-medium flex items-center justify-between transition-colors"
                      >
                        <span className="flex items-center gap-2 truncate">
                          <span className="text-base">{getFlagEmoji(city.country_code)}</span>
                          <span className="truncate">{city.name}</span>
                          {city.admin1 && (
                            <span className="text-xs text-slate-400 font-normal truncate">
                              ({city.admin1})
                            </span>
                          )}
                        </span>
                        {city.country && (
                          <span className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-sm font-semibold whitespace-nowrap shrink-0">
                            {city.country}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <button
                type="submit"
                disabled={isLoading || !searchQuery.trim()}
                className="bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 text-white font-medium text-sm px-5 rounded-2xl transition-all shadow-xs shrink-0 flex items-center justify-center cursor-pointer"
              >
                Search
              </button>
            </form>

            {/* Quick Presets Select Buttons */}
            <div className="mt-4">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                Popular Intelligence Anchors
              </span>
              <div className="flex flex-wrap gap-1.5" id="presets-grid">
                {POPULAR_CITIES.map((city) => {
                  const isActive = selectedCity.name === city.name && selectedCity.country === city.country;
                  return (
                    <button
                      key={city.name}
                      onClick={() => setSelectedCity(city)}
                      className={`text-xs px-3 py-1.5 rounded-xl font-medium transition-all cursor-pointer ${
                        isActive
                          ? `bg-slate-950 text-white shadow-xs`
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-800'
                      }`}
                    >
                      {getFlagEmoji(city.country_code)} {city.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Error Resilience banner */}
          {error && (
            <div className="bg-red-50 border border-red-100 rounded-2xl p-4 flex items-start gap-3 text-red-800 animate-fade-in" id="error-banner">
              <WeatherIcon name="AlertCircle" className="shrink-0 text-red-500 mt-0.5" size={18} />
              <div>
                <h4 className="text-sm font-semibold">Intelligence Error</h4>
                <p className="text-xs text-red-700/90 mt-0.5 leading-relaxed">{error}</p>
                <button 
                  onClick={() => setError(null)}
                  className="text-[11px] font-bold text-red-600 hover:text-red-800 underline mt-2 uppercase tracking-wide block"
                >
                  Acknowledge & Dismiss
                </button>
              </div>
            </div>
          )}

          {/* Current weather Hero card */}
          <div className="relative overflow-hidden bg-white/85 backdrop-blur-md border border-slate-100 rounded-3xl p-6 shadow-xs flex-grow flex flex-col justify-between" id="current-weather-hero">
            
            {/* Background Blur Overlay for dynamic colors */}
            <div className="absolute top-0 right-0 w-32 h-32 pointer-events-none opacity-20">
              <div className={`w-full h-full rounded-full blur-2xl bg-gradient-to-br ${currentCondition.bgGradient}`}></div>
            </div>

            {isLoading ? (
              <div className="flex-grow flex flex-col items-center justify-center py-20 gap-3" id="loading-state">
                <WeatherIcon name="RefreshCw" size={24} className="text-slate-400 animate-spin" />
                <span className="text-xs text-slate-500 font-mono">Syncing real-time records...</span>
              </div>
            ) : (
              <div className="flex flex-col justify-between h-full gap-8">
                
                {/* Header Metadata */}
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                      Current Report
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      Coordinates: {selectedCity.latitude.toFixed(2)}°, {selectedCity.longitude.toFixed(2)}°
                    </span>
                  </div>

                  <div className="mt-4">
                    <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
                      <span>{selectedCity.name}</span>
                      <span className="text-base font-normal text-slate-400">
                        {getFlagEmoji(selectedCity.country_code)} {selectedCity.country}
                      </span>
                    </h3>
                    <p className="text-xs text-slate-500 font-medium mt-1">
                      {weatherData ? formatDatePretty(weatherData.current_weather.time.split('T')[0]) : 'Loading...'} 
                      {weatherData ? ` • Local Time: ${weatherData.current_weather.time.split('T')[1]}` : ''}
                    </p>
                  </div>
                </div>

                {/* Primary Temperature & Big Icon */}
                <div className="flex items-center justify-between my-2">
                  <div className="flex flex-col">
                    <span className="text-5xl sm:text-6xl font-extrabold tracking-tighter text-slate-900 font-sans">
                      {weatherData ? formatTemp(currentTemp, unit) : '--'}
                    </span>
                    <span className="text-sm font-semibold text-slate-700 mt-1 flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full bg-gradient-to-r ${currentCondition.bgGradient}`}></span>
                      {currentCondition.label}
                    </span>
                  </div>

                  <div className={`p-5 rounded-3xl bg-gradient-to-br ${currentCondition.bgGradient} text-white shadow-xl shadow-slate-200/50`}>
                    <WeatherIcon name={currentCondition.iconName} size={44} className="animate-pulse-subtle" />
                  </div>
                </div>

                {/* Wind and Secondary Metrics Grid */}
                <div className="grid grid-cols-2 gap-3 pt-4 border-t border-slate-100">
                  
                  {/* Wind speed block */}
                  <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-3 flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-slate-100 text-slate-600 shrink-0">
                      <WeatherIcon name="Wind" size={16} />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider block">
                        Wind Velocity
                      </span>
                      <span className="text-xs sm:text-sm font-bold text-slate-800 font-mono truncate block">
                        {weatherData ? formatWindSpeed(currentWindSpeed, unit) : '--'}
                      </span>
                    </div>
                  </div>

                  {/* Wind direction compass block */}
                  <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-3 flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-slate-100 text-slate-600 shrink-0">
                      <WeatherIcon name="Compass" size={16} />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider block">
                        Direction
                      </span>
                      <span className="text-xs sm:text-sm font-bold text-slate-800 font-mono truncate block flex items-center gap-1">
                        {currentWindDirection}° 
                        <span 
                          className="inline-block transition-transform duration-500" 
                          style={{ transform: `rotate(${currentWindDirection}deg)` }}
                        >
                          ↑
                        </span>
                      </span>
                    </div>
                  </div>

                </div>

                {/* App Status details footer */}
                <div className="text-[10px] font-mono text-slate-400 flex items-center justify-between pt-2">
                  <span className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full inline-block"></span>
                    API Active
                  </span>
                  <span>
                    Timezone: {weatherData?.timezone ?? '--'}
                  </span>
                </div>

              </div>
            )}
          </div>
        </section>

        {/* Right Column: 7-Day Forecast, Visualization & Dynamic Recommendations */}
        <section className="lg:col-span-7 flex flex-col gap-6" id="right-column">
          
          {/* 7-Day Forecast Deck */}
          <div className="bg-white/85 backdrop-blur-md border border-slate-100 rounded-3xl p-5 shadow-xs" id="forecast-deck">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-800 flex items-center gap-2">
                  <WeatherIcon name="Calendar" size={16} className="text-slate-500" />
                  7-Day Forecast Outlook
                </h2>
                <p className="text-xs text-slate-500">Day-by-day meteorological sequence</p>
              </div>
              <span className="text-[10px] font-mono font-bold bg-slate-100 px-2 py-1 rounded-sm text-slate-500">
                WMO Standard
              </span>
            </div>

            {/* Scrollable Horizontal Card deck list */}
            {isLoading ? (
              <div className="flex items-center justify-center py-10 gap-2">
                <WeatherIcon name="RefreshCw" size={18} className="text-slate-400 animate-spin" />
                <span className="text-xs text-slate-400 font-mono">Rebuilding calendar cards...</span>
              </div>
            ) : (
              <div className="flex gap-3 overflow-x-auto pb-2 snap-x" id="forecast-cards-scroller">
                {formattedDaily.time.map((date, idx) => {
                  const maxTemp = formattedDaily.temperature_2m_max[idx];
                  const minTemp = formattedDaily.temperature_2m_min[idx];
                  const code = formattedDaily.weathercode[idx];
                  const condition = getWeatherCondition(code);

                  const isToday = idx === 0;

                  return (
                    <div
                      key={date}
                      className={`min-w-[100px] flex-grow sm:flex-grow-0 sm:w-[110px] rounded-2xl p-3.5 flex flex-col items-center text-center transition-all duration-300 snap-start border ${
                        isToday 
                          ? 'bg-slate-900 text-white border-slate-800 shadow-md shadow-slate-950/10 scale-[1.02]' 
                          : 'bg-slate-50/50 text-slate-800 border-slate-100 hover:border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span className={`text-[11px] font-bold uppercase tracking-wider ${isToday ? 'text-amber-400' : 'text-slate-400'}`}>
                        {isToday ? 'Today' : getDayName(date)}
                      </span>
                      <span className="text-[9px] font-mono mt-0.5 opacity-60">
                        {new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </span>

                      {/* Icon */}
                      <div className={`my-3 p-2 rounded-xl transition-all duration-300 ${
                        isToday 
                          ? 'bg-white/10 text-white' 
                          : 'bg-white text-slate-700 shadow-xs'
                      }`}>
                        <WeatherIcon name={condition.iconName} size={20} />
                      </div>

                      <span className={`text-[10px] font-semibold truncate max-w-full block ${isToday ? 'text-slate-200' : 'text-slate-600'}`}>
                        {condition.label.replace(' & Clear', '')}
                      </span>

                      {/* Temperature Min & Max */}
                      <div className="mt-2.5 flex items-center justify-center gap-1.5 font-mono text-xs w-full">
                        <span className={`font-bold ${isToday ? 'text-white' : 'text-slate-800'}`}>
                          {formatTemp(maxTemp, unit).replace('°C', '°').replace('°F', '°')}
                        </span>
                        <span className="text-[10px] opacity-45">/</span>
                        <span className={`text-[11px] font-medium ${isToday ? 'text-slate-400' : 'text-slate-400'}`}>
                          {formatTemp(minTemp, unit).replace('°C', '°').replace('°F', '°')}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Visualization Component */}
          <div className="bg-white/85 backdrop-blur-md border border-slate-100 rounded-3xl p-5 shadow-xs" id="chart-card">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-24 gap-2">
                <WeatherIcon name="RefreshCw" size={18} className="text-slate-400 animate-spin" />
                <span className="text-xs text-slate-400 font-mono">Calibrating SVG coordinates...</span>
              </div>
            ) : weatherData ? (
              <TemperatureChart daily={formattedDaily} unit={unit} />
            ) : (
              <div className="text-xs text-slate-400 italic text-center py-20">
                Weather metadata unavailable
              </div>
            )}
          </div>

          {/* Simple Planning Recommendations & Actionable Insights */}
          <div className="bg-white/85 backdrop-blur-md border border-slate-100 rounded-3xl p-5 shadow-xs" id="insights-card">
            <h2 className="text-base font-semibold text-slate-800 mb-1 flex items-center gap-2">
              <WeatherIcon name="Shirt" size={16} className="text-indigo-500" />
              Smart Planning Recommendations
            </h2>
            <p className="text-xs text-slate-500 mb-4">AI-inspired actionable advice compiled from weather metrics</p>

            {isLoading ? (
              <div className="flex items-center justify-center py-10 gap-2">
                <WeatherIcon name="RefreshCw" size={18} className="text-slate-400 animate-spin" />
                <span className="text-xs text-slate-400 font-mono">Generating dynamic insights...</span>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3" id="recommendations-grid">
                {recommendations.map((rec, index) => {
                  // Figure out styling classes based on type
                  let typeStyles = {
                    bg: 'bg-amber-50 border-amber-100/60',
                    title: 'text-amber-800',
                    desc: 'text-amber-900/80',
                    icon: 'Shirt',
                    iconClass: 'text-amber-500 bg-amber-100'
                  };

                  if (rec.type === 'warning') {
                    typeStyles = {
                      bg: 'bg-rose-50 border-rose-100/60',
                      title: 'text-rose-800',
                      desc: 'text-rose-900/80',
                      icon: 'AlertCircle',
                      iconClass: 'text-rose-500 bg-rose-100'
                    };
                  } else if (rec.type === 'positive') {
                    typeStyles = {
                      bg: 'bg-emerald-50 border-emerald-100/60',
                      title: 'text-emerald-800',
                      desc: 'text-emerald-900/80',
                      icon: 'CheckCircle2',
                      iconClass: 'text-emerald-500 bg-emerald-100'
                    };
                  } else if (rec.type === 'activity') {
                    typeStyles = {
                      bg: 'bg-indigo-50 border-indigo-100/60',
                      title: 'text-indigo-800',
                      desc: 'text-indigo-900/80',
                      icon: 'Compass',
                      iconClass: 'text-indigo-500 bg-indigo-100'
                    };
                  }

                  return (
                    <div
                      key={index}
                      className={`border rounded-2xl p-4 flex flex-col justify-between transition-all duration-300 hover:shadow-xs hover:translate-y-[-1px] ${typeStyles.bg}`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[10px] uppercase font-bold tracking-wider opacity-60">
                            {rec.type}
                          </span>
                          <div className={`p-1.5 rounded-lg text-xs ${typeStyles.iconClass}`}>
                            <WeatherIcon name={typeStyles.icon} size={14} />
                          </div>
                        </div>
                        <h4 className={`text-xs font-bold leading-tight ${typeStyles.title}`}>
                          {rec.title}
                        </h4>
                        <p className={`text-[11px] leading-relaxed mt-1.5 ${typeStyles.desc}`}>
                          {rec.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </section>

      </main>

      {/* Footer credits block */}
      <footer className="mt-12 text-center max-w-7xl mx-auto px-4 sm:px-6 relative z-10" id="footer-container">
        <p className="text-xs font-mono text-slate-400">
          Weather Intelligence App • Open-Meteo REST Client • 100% Client-Side Sandbox
        </p>
      </footer>

    </div>
  );
}
