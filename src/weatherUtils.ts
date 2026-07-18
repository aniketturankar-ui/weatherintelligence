import { TemperatureUnit } from './types';

// Convert Celsius to Fahrenheit
export function formatTemp(celsius: number, unit: TemperatureUnit): string {
  if (unit === 'F') {
    const fahrenheit = (celsius * 9) / 5 + 32;
    return `${Math.round(fahrenheit)}°F`;
  }
  return `${Math.round(celsius)}°C`;
}

// Convert windspeed from km/h to mph if needed
export function formatWindSpeed(kmh: number, unit: TemperatureUnit): string {
  if (unit === 'F') {
    const mph = kmh * 0.621371;
    return `${mph.toFixed(1)} mph`;
  }
  return `${kmh.toFixed(1)} km/h`;
}

export interface WeatherConditionDetails {
  label: string;
  iconName: 'Sun' | 'CloudSun' | 'Cloud' | 'CloudFog' | 'CloudDrizzle' | 'CloudRain' | 'CloudSnow' | 'Snowflake' | 'CloudLightning';
  bgGradient: string; // Background gradient for the current card or whole dashboard
  bgAppClass: string; // Accent background for full app layout
  accentColor: string; // Accent border/text
  textClass: string;
  cardBg: string; // Transparent frosted glass styling
  isWarm: boolean;
}

// Map WMO weather codes to human-readable text and beautiful CSS presets
export function getWeatherCondition(code: number): WeatherConditionDetails {
  // Clear / Sunny
  if (code === 0) {
    return {
      label: 'Sunny & Clear',
      iconName: 'Sun',
      bgGradient: 'from-amber-400 via-orange-500 to-yellow-600',
      bgAppClass: 'bg-amber-50/50',
      accentColor: 'text-amber-500 border-amber-200 bg-amber-50',
      textClass: 'text-amber-950',
      cardBg: 'bg-white/70 backdrop-blur-md border border-amber-100',
      isWarm: true,
    };
  }
  
  // Mainly clear, partly cloudy, overcast
  if (code === 1 || code === 2 || code === 3) {
    const label = code === 1 ? 'Mainly Clear' : code === 2 ? 'Partly Cloudy' : 'Overcast';
    return {
      label,
      iconName: code === 1 ? 'CloudSun' : code === 2 ? 'Cloud' : 'Cloud',
      bgGradient: 'from-sky-400 via-blue-500 to-slate-600',
      bgAppClass: 'bg-sky-50/50',
      accentColor: 'text-sky-600 border-sky-200 bg-sky-50',
      textClass: 'text-sky-950',
      cardBg: 'bg-white/70 backdrop-blur-md border border-sky-100/80',
      isWarm: code === 1,
    };
  }

  // Fog and depositing rime fog
  if (code === 45 || code === 48) {
    return {
      label: code === 45 ? 'Foggy' : 'Depositing Fog',
      iconName: 'CloudFog',
      bgGradient: 'from-slate-400 via-zinc-500 to-slate-700',
      bgAppClass: 'bg-zinc-50/50',
      accentColor: 'text-zinc-600 border-zinc-200 bg-zinc-100',
      textClass: 'text-zinc-900',
      cardBg: 'bg-white/70 backdrop-blur-md border border-zinc-200/60',
      isWarm: false,
    };
  }

  // Drizzle
  if (code === 51 || code === 53 || code === 55 || code === 56 || code === 57) {
    return {
      label: 'Light Drizzle',
      iconName: 'CloudDrizzle',
      bgGradient: 'from-cyan-400 via-blue-500 to-indigo-600',
      bgAppClass: 'bg-indigo-50/40',
      accentColor: 'text-teal-600 border-teal-200 bg-teal-50',
      textClass: 'text-teal-950',
      cardBg: 'bg-white/70 backdrop-blur-md border border-teal-100/80',
      isWarm: false,
    };
  }

  // Rain / Rain Showers
  if (
    code === 61 || code === 63 || code === 65 ||
    code === 80 || code === 81 || code === 82 ||
    code === 66 || code === 67
  ) {
    const label = code === 65 || code === 82 ? 'Heavy Rain' : 'Rainy';
    return {
      label,
      iconName: 'CloudRain',
      bgGradient: 'from-blue-400 via-indigo-500 to-slate-700',
      bgAppClass: 'bg-blue-50/40',
      accentColor: 'text-blue-600 border-blue-200 bg-blue-50',
      textClass: 'text-blue-950',
      cardBg: 'bg-white/70 backdrop-blur-md border border-blue-100/80',
      isWarm: false,
    };
  }

  // Snow / Snow Showers / Snow grains
  if (
    code === 71 || code === 73 || code === 75 ||
    code === 85 || code === 86 || code === 77
  ) {
    return {
      label: 'Snowy',
      iconName: 'Snowflake',
      bgGradient: 'from-teal-300 via-cyan-400 to-blue-500',
      bgAppClass: 'bg-cyan-50/40',
      accentColor: 'text-cyan-600 border-cyan-200 bg-cyan-50',
      textClass: 'text-cyan-950',
      cardBg: 'bg-white/70 backdrop-blur-md border border-cyan-100/80',
      isWarm: false,
    };
  }

  // Thunderstorms
  if (code === 95 || code === 96 || code === 99) {
    return {
      label: 'Thunderstorm',
      iconName: 'CloudLightning',
      bgGradient: 'from-purple-500 via-indigo-600 to-slate-900',
      bgAppClass: 'bg-purple-50/30',
      accentColor: 'text-purple-600 border-purple-200 bg-purple-50',
      textClass: 'text-purple-950',
      cardBg: 'bg-white/70 backdrop-blur-md border border-purple-100/80',
      isWarm: false,
    };
  }

  // Default fallback
  return {
    label: 'Mild Weather',
    iconName: 'Cloud',
    bgGradient: 'from-slate-400 to-slate-600',
    bgAppClass: 'bg-slate-50',
    accentColor: 'text-slate-600 border-slate-200 bg-slate-50',
    textClass: 'text-slate-950',
    cardBg: 'bg-white/70 backdrop-blur-md border border-slate-200/60',
    isWarm: true,
  };
}

export interface RecommendationInsight {
  type: 'activity' | 'clothing' | 'warning' | 'positive';
  title: string;
  description: string;
}

// Generate recommendations and insights based on weather conditions & temp
export function generateRecommendations(
  tempCelsius: number,
  code: number,
  windSpeed: number
): RecommendationInsight[] {
  const recommendations: RecommendationInsight[] = [];
  const condition = getWeatherCondition(code);

  // 1. Wind-based alerts
  if (windSpeed > 35) {
    recommendations.push({
      type: 'warning',
      title: 'High Winds Warning',
      description: `Winds of ${windSpeed.toFixed(0)} km/h detected. Hold onto light items and be cautious if traveling.`,
    });
  }

  // 2. Temperature-based clothing & outdoor suggestions
  if (tempCelsius >= 32) {
    recommendations.push({
      type: 'clothing',
      title: 'Stay Hydrated & Cool',
      description: 'Extremely hot weather. Wear loose, light-colored clothing, put on sunscreen, and carry plenty of water.',
    });
    recommendations.push({
      type: 'activity',
      title: 'Limit Outdoor Exertion',
      description: 'Seek shade or air-conditioned environments during peak heating hours.',
    });
  } else if (tempCelsius >= 22 && tempCelsius < 32) {
    recommendations.push({
      type: 'clothing',
      title: 'Comfortable & Light',
      description: 'Warm and comfortable. Perfect for shorts, t-shirts, and breathable clothing.',
    });
    if (condition.iconName === 'Sun') {
      recommendations.push({
        type: 'activity',
        title: 'Perfect Outdoor Day',
        description: 'Ideal conditions for a park visit, hike, bicycle ride, or dining outdoors.',
      });
    } else {
      recommendations.push({
        type: 'activity',
        title: 'Great Outdoors',
        description: 'Very pleasant temperature for physical training, sports, or taking walks.',
      });
    }
  } else if (tempCelsius >= 10 && tempCelsius < 22) {
    recommendations.push({
      type: 'clothing',
      title: 'Light Layering',
      description: 'Mild but brisk. Bring a light jacket, sweater, or cardigan that you can easily add or remove.',
    });
    recommendations.push({
      type: 'activity',
      title: 'Pleasant Excursions',
      description: 'A moderate and fresh temperature suitable for sightseeing, urban walking tours, or general travel.',
    });
  } else {
    // Cold weather < 10C
    recommendations.push({
      type: 'clothing',
      title: 'Dress Warmly',
      description: 'Chilly to cold. Wear thick layers, a thermal coat or winter jacket. Gloves and a scarf are recommended.',
    });
    if (tempCelsius < 2) {
      recommendations.push({
        type: 'warning',
        title: 'Freezing Hazard',
        description: 'Temperatures are near or below freezing. Be alert for icy pathways or frost risks.',
      });
    } else {
      recommendations.push({
        type: 'activity',
        title: 'Cozy Indoors',
        description: 'Chilly outside. A fantastic day for visiting museums, reading at cafes, or gathering indoors.',
      });
    }
  }

  // 3. Condition-based items and travel tips
  if (condition.iconName === 'CloudRain' || condition.iconName === 'CloudDrizzle') {
    recommendations.push({
      type: 'warning',
      title: 'Rain Protection Required',
      description: 'Wet weather expected. Carry an umbrella, wear waterproof shoes, or sport a hooded raincoat.',
    });
    recommendations.push({
      type: 'activity',
      title: 'Rainy Day Activities',
      description: 'Roads might be slippery. Plan indoor entertainment like cinemas, art galleries, or library visits.',
    });
  } else if (condition.iconName === 'CloudLightning') {
    recommendations.push({
      type: 'warning',
      title: 'Seek Indoor Shelter',
      description: 'Thunderstorms approaching. Avoid staying in open parks or near metallic/water structures.',
    });
  } else if (condition.iconName === 'CloudFog') {
    recommendations.push({
      type: 'warning',
      title: 'Low Visibility Travel',
      description: 'Thick fog detected. Drive slowly with fog lights or low beams active, and allow extra commuting time.',
    });
  } else if (condition.iconName === 'Snowflake' || code === 71 || code === 73 || code === 75) {
    recommendations.push({
      type: 'warning',
      title: 'Snow & Sleet advisory',
      description: 'Snowing outside. Wear anti-slip insulated boots, drive carefully, and watch for active road clearance.',
    });
  } else if (condition.iconName === 'Sun') {
    recommendations.push({
      type: 'positive',
      title: 'UV Protection',
      description: 'Clear skies. Apply sunscreen (SPF 30+), wear sunglasses, and wear a hat to protect from direct sunlight.',
    });
  }

  return recommendations;
}

// Preset popular cities for instant access
export const POPULAR_CITIES = [
  { name: 'Tokyo', country: 'Japan', latitude: 35.6895, longitude: 139.6917, country_code: 'JP' },
  { name: 'London', country: 'United Kingdom', latitude: 51.5074, longitude: -0.1278, country_code: 'GB' },
  { name: 'New York', country: 'United States', latitude: 40.7128, longitude: -74.0060, country_code: 'US' },
  { name: 'Paris', country: 'France', latitude: 48.8566, longitude: 2.3522, country_code: 'FR' },
  { name: 'Sydney', country: 'Australia', latitude: -33.8688, longitude: 151.2093, country_code: 'AU' },
  { name: 'Mumbai', country: 'India', latitude: 19.0760, longitude: 72.8777, country_code: 'IN' },
  { name: 'Reykjavik', country: 'Iceland', latitude: 64.1466, longitude: -21.9426, country_code: 'IS' },
];

export function getDayName(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { weekday: 'short' });
}

export function formatDatePretty(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
