import {
  Sun,
  Moon,
  CloudSun,
  CloudMoon,
  Cloud,
  CloudRain,
  CloudLightning,
  Snowflake,
  CloudFog,
  type LucideIcon,
} from "lucide-react";
import { getWeatherScene, type WeatherScene } from "../../utils";

type WeatherIconProps = {
  code: string; // OpenWeatherMap icon code, e.g. "10d"
  size?: number;
  className?: string;
  strokeWidth?: number;
};

const ICONS: Record<WeatherScene, { day: LucideIcon; night: LucideIcon }> = {
  clear: { day: Sun, night: Moon },
  partly: { day: CloudSun, night: CloudMoon },
  clouds: { day: Cloud, night: Cloud },
  rain: { day: CloudRain, night: CloudRain },
  storm: { day: CloudLightning, night: CloudLightning },
  snow: { day: Snowflake, night: Snowflake },
  mist: { day: CloudFog, night: CloudFog },
};

// Decorative: the condition is always written next to it, so it is hidden from screen readers
export default function WeatherIcon({ code, size = 24, className, strokeWidth = 1.75 }: WeatherIconProps) {
  const { scene, isDay } = getWeatherScene(code);
  const Icon = isDay ? ICONS[scene].day : ICONS[scene].night;
  return <Icon size={size} className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
}
