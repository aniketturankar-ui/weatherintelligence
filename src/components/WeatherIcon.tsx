import React from 'react';
import {
  Sun,
  CloudSun,
  Cloud,
  CloudFog,
  CloudDrizzle,
  CloudRain,
  CloudSnow,
  Snowflake,
  CloudLightning,
  Search,
  MapPin,
  Wind,
  Thermometer,
  Calendar,
  AlertCircle,
  Shirt,
  Info,
  CheckCircle2,
  RefreshCw,
  Compass
} from 'lucide-react';

interface WeatherIconProps {
  name: string;
  className?: string;
  size?: number;
}

export default function WeatherIcon({ name, className = '', size }: WeatherIconProps) {
  const props = { className, size };

  switch (name) {
    case 'Sun':
      return <Sun {...props} />;
    case 'CloudSun':
      return <CloudSun {...props} />;
    case 'Cloud':
      return <Cloud {...props} />;
    case 'CloudFog':
      return <CloudFog {...props} />;
    case 'CloudDrizzle':
      return <CloudDrizzle {...props} />;
    case 'CloudRain':
      return <CloudRain {...props} />;
    case 'CloudSnow':
      return <CloudSnow {...props} />;
    case 'Snowflake':
      return <Snowflake {...props} />;
    case 'CloudLightning':
      return <CloudLightning {...props} />;
    case 'Search':
      return <Search {...props} />;
    case 'MapPin':
      return <MapPin {...props} />;
    case 'Wind':
      return <Wind {...props} />;
    case 'Thermometer':
      return <Thermometer {...props} />;
    case 'Calendar':
      return <Calendar {...props} />;
    case 'AlertCircle':
      return <AlertCircle {...props} />;
    case 'Shirt':
      return <Shirt {...props} />;
    case 'Info':
      return <Info {...props} />;
    case 'CheckCircle2':
      return <CheckCircle2 {...props} />;
    case 'RefreshCw':
      return <RefreshCw {...props} />;
    case 'Compass':
      return <Compass {...props} />;
    default:
      return <Cloud {...props} />;
  }
}
