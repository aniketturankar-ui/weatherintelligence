export interface CityGeocoding {
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  admin1?: string; // State or province
  country_code?: string;
}

export interface CurrentWeather {
  temperature: number;
  windspeed: number;
  winddirection: number;
  weathercode: number;
  time: string;
}

export interface DailyForecast {
  time: string[];
  temperature_2m_max: number[];
  temperature_2m_min: number[];
  weathercode: number[];
}

export interface WeatherData {
  latitude: number;
  longitude: number;
  generationtime_ms: number;
  utc_offset_seconds: number;
  timezone: string;
  timezone_abbreviation: string;
  elevation: number;
  current_weather: CurrentWeather;
  daily: DailyForecast;
}

export interface WeatherCondition {
  label: string;
  icon: string; // Key of Lucide icons or a pre-mapped type
  bgGradient: string; // Tailwind gradient classes
  accentColor: string; // Tailwind color classes (e.g. 'amber-500')
  textClass: string;
  cardBg: string;
}

export type TemperatureUnit = 'C' | 'F';
