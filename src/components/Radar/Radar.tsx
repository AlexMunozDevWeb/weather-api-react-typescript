import { useState } from "react";
import { Plus, Minus, Layers } from "lucide-react";
import { getAppId } from "../../store/useWeatherStore";
import styles from "./Radar.module.css";

type RadarProps = {
  lat: number;
  lon: number;
  cityName: string;
};

type LayerKey = "precipitation" | "clouds";

const LAYERS: Record<LayerKey, { tile: string; label: string }> = {
  precipitation: { tile: "precipitation_new", label: "PRECIPITACIÓN" },
  clouds: { tile: "clouds_new", label: "NUBES" },
};

const TILE_SIZE = 256;
const MIN_ZOOM = 3;
const MAX_ZOOM = 10;
const DEFAULT_ZOOM = 6;
// Tiles around the center one: 5 columns × 3 rows cover cards up to ~1000×500 px
const COLS = [-2, -1, 0, 1, 2];
const ROWS = [-1, 0, 1];

// Web Mercator: lat/lon → global pixel position at a zoom level
const toWorldPixel = (lat: number, lon: number, zoom: number) => {
  const worldSize = TILE_SIZE * 2 ** zoom;
  const clampedLat = Math.max(-85.0511, Math.min(85.0511, lat));
  const latRad = (clampedLat * Math.PI) / 180;
  return {
    x: ((lon + 180) / 360) * worldSize,
    y: ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * worldSize,
  };
};

export default function Radar({ lat, lon, cityName }: RadarProps) {
  const [zoom, setZoom] = useState(DEFAULT_ZOOM);
  const [layer, setLayer] = useState<LayerKey>("precipitation");

  const appId = getAppId();
  const tilesPerSide = 2 ** zoom;
  const center = toWorldPixel(lat, lon, zoom);
  const centerTileX = Math.floor(center.x / TILE_SIZE);
  const centerTileY = Math.floor(center.y / TILE_SIZE);

  const tiles = ROWS.flatMap((dy) =>
    COLS.map((dx) => {
      const tileX = centerTileX + dx;
      const tileY = centerTileY + dy;
      if (tileY < 0 || tileY >= tilesPerSide) return null;
      // Wrap horizontally around the antimeridian
      const wrappedX = ((tileX % tilesPerSide) + tilesPerSide) % tilesPerSide;
      return {
        key: `${dx}:${dy}`,
        x: wrappedX,
        y: tileY,
        left: tileX * TILE_SIZE - center.x,
        top: tileY * TILE_SIZE - center.y,
      };
    })
  ).filter((tile) => tile !== null);

  const { tile: weatherTile, label } = LAYERS[layer];

  const zoomIn = () => setZoom((z) => Math.min(MAX_ZOOM, z + 1));
  const zoomOut = () => setZoom((z) => Math.max(MIN_ZOOM, z - 1));
  const toggleLayer = () => setLayer((l) => (l === "precipitation" ? "clouds" : "precipitation"));

  return (
    <>
      <div
        className={styles.map}
        role="img"
        aria-label={`Mapa de ${label.toLowerCase()} alrededor de ${cityName}, zoom ${zoom}`}
      >
        <div className={styles.tileLayer}>
          {tiles.map((t) => (
            <img
              key={`base-${t.key}`}
              className={`${styles.tile} ${styles.baseTile}`}
              style={{ left: t.left, top: t.top }}
              src={`https://tile.openstreetmap.org/${zoom}/${t.x}/${t.y}.png`}
              alt=""
              draggable={false}
            />
          ))}
          {tiles.map((t) => (
            <img
              key={`${layer}-${t.key}`}
              className={`${styles.tile} ${layer === "precipitation" ? styles.precipitationTile : styles.cloudTile}`}
              style={{ left: t.left, top: t.top }}
              src={`https://tile.openweathermap.org/map/${weatherTile}/${zoom}/${t.x}/${t.y}.png?appid=${appId}`}
              alt=""
              draggable={false}
            />
          ))}
        </div>
        <span className={styles.marker} aria-hidden="true" />
      </div>

      <div className={styles.overlay}>
        <p className="font-label-caps var-label">RADAR | {label}</p>
      </div>

      <div className={styles.controls}>
        <button
          className={styles.btn}
          onClick={zoomIn}
          disabled={zoom >= MAX_ZOOM}
          title="Acercar"
          aria-label="Acercar radar"
        >
          <Plus size={14} />
        </button>
        <button
          className={styles.btn}
          onClick={zoomOut}
          disabled={zoom <= MIN_ZOOM}
          title="Alejar"
          aria-label="Alejar radar"
        >
          <Minus size={14} />
        </button>
        <button
          className={styles.btn}
          onClick={toggleLayer}
          title={layer === "precipitation" ? "Ver nubes" : "Ver precipitación"}
          aria-label={layer === "precipitation" ? "Cambiar a capa de nubes" : "Cambiar a capa de precipitación"}
        >
          <Layers size={14} />
        </button>
      </div>

      <p className={styles.attribution}>
        ©{" "}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
          colaboradores de OpenStreetMap
        </a>{" "}
        ·{" "}
        <a href="https://openweathermap.org/" target="_blank" rel="noopener noreferrer">
          OpenWeather
        </a>
      </p>
    </>
  );
}
