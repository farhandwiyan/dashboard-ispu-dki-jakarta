import React, { useMemo } from 'react';
import jakartaGeoJson from '../../data/jakarta_kecamatan.json';
import { KECAMATAN_STATION_MAP, STATIONS } from '../../utils/dataParser';
import { getChoroplethColor } from '../../utils/colorMapping';

interface GeoFeature {
  properties?: {
    name?: string;
    WADMKC?: string;
    KECAMATAN?: string;
  };
  geometry: {
    type: 'Polygon' | 'MultiPolygon';
    coordinates: number[][][] | number[][][][];
  };
}

function extractRings(geom: GeoFeature['geometry']): number[][][] {
  if (geom.type === 'Polygon') {
    return geom.coordinates as number[][][];
  }
  return (geom.coordinates as number[][][][]).flat();
}

export const BlindedChoroplethSvg: React.FC = () => {
  const { paths } = useMemo(() => {
    const features = (jakartaGeoJson as { features: GeoFeature[] }).features || [];
    let minLon = Infinity;
    let maxLon = -Infinity;
    let minLat = Infinity;
    let maxLat = -Infinity;

    for (const f of features) {
      for (const ring of extractRings(f.geometry)) {
        for (const [lon, lat] of ring) {
          if (lon < minLon) minLon = lon;
          if (lon > maxLon) maxLon = lon;
          if (lat < minLat) minLat = lat;
          if (lat > maxLat) maxLat = lat;
        }
      }
    }

    const width = 560;
    const height = 400;
    const pad = 20;
    const cosLat = Math.cos((-6.22 * Math.PI) / 180);
    const spanX = Math.max(0.001, (maxLon - minLon) * cosLat);
    const spanY = Math.max(0.001, maxLat - minLat);
    const scale = Math.min((width - pad * 2) / spanX, (height - pad * 2) / spanY);
    const offsetX = (width - spanX * scale) / 2;
    const offsetY = (height - spanY * scale) / 2;

    const project = (lon: number, lat: number): [number, number] => [
      offsetX + (lon - minLon) * cosLat * scale,
      offsetY + (maxLat - lat) * scale
    ];

    const computedPaths = features.map((f, idx) => {
      const rawName = (
        f.properties?.name ||
        f.properties?.WADMKC ||
        f.properties?.KECAMATAN ||
        `kec-${idx}`
      )
        .toUpperCase()
        .trim();
      const mapping = KECAMATAN_STATION_MAP[rawName];
      const stId = mapping ? mapping.stationId : 'DKI1';
      const st = STATIONS.find((s) => s.id === stId) || STATIONS[0];
      const choro = getChoroplethColor(st.avgIspu);

      const d = extractRings(f.geometry)
        .map((ring) =>
          ring
            .map(([lon, lat], ptIdx) => {
              const [x, y] = project(lon, lat);
              return `${ptIdx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
            })
            .join(' ') + ' Z'
        )
        .join(' ');

      return {
        key: `${rawName}-${idx}`,
        d,
        fillColor: choro.fillColor
      };
    });

    return { paths: computedPaths };
  }, []);

  return (
    <div className="bg-white rounded-[20px] p-4 border border-[#CDEAEF] shadow-sm select-none pointer-events-none">
      <div className="w-full rounded-2xl overflow-hidden bg-[#F1F6F9] border border-[#D5F0F5] flex items-center justify-center p-2">
        <svg
          viewBox="0 0 560 400"
          className="w-full h-auto max-h-[300px]"
          aria-label="Peta koroplet wilayah tanpa judul"
        >
          {paths.map((item) => (
            <path
              key={item.key}
              d={item.d}
              fill={item.fillColor}
              fillOpacity={0.82}
              stroke="#FFFFFF"
              strokeWidth={1.3}
              strokeLinejoin="round"
            />
          ))}
        </svg>
      </div>
    </div>
  );
};
