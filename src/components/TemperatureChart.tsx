import React, { useState, useMemo } from 'react';
import { DailyForecast, TemperatureUnit } from '../types';
import { formatTemp, getDayName } from '../weatherUtils';

interface TemperatureChartProps {
  daily: DailyForecast;
  unit: TemperatureUnit;
}

export default function TemperatureChart({ daily, unit }: TemperatureChartProps) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  // Constants for SVG viewport size
  const svgWidth = 600;
  const svgHeight = 220;
  const padding = { top: 30, right: 30, bottom: 40, left: 40 };

  const { temperature_2m_max: maxList, temperature_2m_min: minList, time: dates } = daily;

  // Use raw values or map them based on conversions if necessary, but scaling is simpler using Celsius
  const pointsData = useMemo(() => {
    const allTemps = [...maxList, ...minList];
    const absMin = Math.min(...allTemps);
    const absMax = Math.max(...allTemps);
    
    // Add 2 degrees of safe margin top and bottom so the chart never clips
    const tempMin = absMin - 2;
    const tempMax = absMax + 2;
    const tempRange = tempMax - tempMin === 0 ? 1 : tempMax - tempMin;

    const chartWidth = svgWidth - padding.left - padding.right;
    const chartHeight = svgHeight - padding.top - padding.bottom;

    const maxPoints: { x: number; y: number; val: number; date: string }[] = [];
    const minPoints: { x: number; y: number; val: number; date: string }[] = [];

    for (let i = 0; i < 7; i++) {
      const x = padding.left + (i / 6) * chartWidth;
      
      const maxVal = maxList[i];
      const max_y = padding.top + ((tempMax - maxVal) / tempRange) * chartHeight;
      maxPoints.push({ x, y: max_y, val: maxVal, date: dates[i] });

      const minVal = minList[i];
      const min_y = padding.top + ((tempMax - minVal) / tempRange) * chartHeight;
      minPoints.push({ x, y: min_y, val: minVal, date: dates[i] });
    }

    return { maxPoints, minPoints, tempMin, tempMax, chartWidth, chartHeight };
  }, [maxList, minList, dates]);

  const { maxPoints, minPoints, tempMin, tempMax, chartWidth, chartHeight } = pointsData;

  // Generate SVG path descriptions
  const createLinePath = (pts: { x: number; y: number }[]) => {
    return pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  };

  const createAreaPath = (pts: { x: number; y: number }[]) => {
    const linePath = createLinePath(pts);
    const bottomY = svgHeight - padding.bottom;
    return `${linePath} L ${pts[pts.length - 1].x} ${bottomY} L ${pts[0].x} ${bottomY} Z`;
  };

  const maxLinePath = createLinePath(maxPoints);
  const minLinePath = createLinePath(minPoints);
  const maxAreaPath = createAreaPath(maxPoints);
  const minAreaPath = createAreaPath(minPoints);

  // Generate horizontal grid line levels (3 divisions)
  const gridLines = useMemo(() => {
    const lines = [];
    const divisions = 3;
    for (let i = 0; i <= divisions; i++) {
      const y = padding.top + (i / divisions) * chartHeight;
      const val = tempMax - (i / divisions) * (tempMax - tempMin);
      lines.push({ y, val });
    }
    return lines;
  }, [tempMin, tempMax, chartHeight]);

  return (
    <div className="w-full" id="temperature-chart-container">
      {/* Chart Title and Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 gap-2">
        <div>
          <h3 className="text-base font-semibold text-slate-800 flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block animate-pulse"></span>
            Temperature Trend Insight
          </h3>
          <p className="text-xs text-slate-500">Interactive 7-day temperature path and daily variations</p>
        </div>
        <div className="flex items-center gap-4 text-xs font-medium">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-1.5 rounded-full bg-amber-400"></span>
            <span className="text-slate-600">Day High</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-1.5 rounded-full bg-sky-400"></span>
            <span className="text-slate-600">Night Low</span>
          </div>
        </div>
      </div>

      {/* SVG Canvas wrapper with responsive aspect ratio */}
      <div className="relative bg-white/50 backdrop-blur-sm rounded-2xl p-4 border border-slate-100/80 shadow-xs">
        <svg 
          viewBox={`0 0 ${svgWidth} ${svgHeight}`} 
          className="w-full h-auto select-none overflow-visible"
        >
          {/* Gradients */}
          <defs>
            <linearGradient id="maxTempGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#fbbf24" stopOpacity="0.00" />
            </linearGradient>
            <linearGradient id="minTempGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.00" />
            </linearGradient>
            <linearGradient id="strokeMaxGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#f59e0b" />
              <stop offset="50%" stopColor="#f97316" />
              <stop offset="100%" stopColor="#ef4444" />
            </linearGradient>
            <linearGradient id="strokeMinGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#0ea5e9" />
              <stop offset="100%" stopColor="#3b82f6" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid lines */}
          {gridLines.map((line, idx) => (
            <g key={idx} className="opacity-40">
              <line 
                x1={padding.left} 
                y1={line.y} 
                x2={svgWidth - padding.right} 
                y2={line.y} 
                stroke="#cbd5e1" 
                strokeWidth="1" 
                strokeDasharray="4 4"
              />
              <text 
                x={padding.left - 8} 
                y={line.y + 4} 
                textAnchor="end" 
                className="text-[10px] font-mono fill-slate-400 font-medium"
              >
                {formatTemp(line.val, unit)}
              </text>
            </g>
          ))}

          {/* Area under curves */}
          <path d={maxAreaPath} fill="url(#maxTempGrad)" />
          <path d={minAreaPath} fill="url(#minTempGrad)" />

          {/* Main line paths */}
          <path 
            d={maxLinePath} 
            fill="none" 
            stroke="url(#strokeMaxGrad)" 
            strokeWidth="3.5" 
            strokeLinecap="round" 
            strokeLinejoin="round" 
          />
          <path 
            d={minLinePath} 
            fill="none" 
            stroke="url(#strokeMinGrad)" 
            strokeWidth="3" 
            strokeLinecap="round" 
            strokeLinejoin="round" 
          />

          {/* Vertical indicator line for active hover slice */}
          {hoverIndex !== null && (
            <line 
              x1={maxPoints[hoverIndex].x} 
              y1={padding.top} 
              x2={maxPoints[hoverIndex].x} 
              y2={svgHeight - padding.bottom} 
              stroke="#64748b" 
              strokeWidth="1.5" 
              strokeDasharray="3 3"
              className="transition-all duration-150"
            />
          )}

          {/* Data Points and labels */}
          {maxPoints.map((pt, idx) => {
            const isHovered = hoverIndex === idx;
            return (
              <g key={`max-pt-${idx}`}>
                {/* Glowing ring for active point */}
                {isHovered && (
                  <circle 
                    cx={pt.x} 
                    cy={pt.y} 
                    r="8" 
                    fill="#f59e0b" 
                    fillOpacity="0.3" 
                    className="transition-all duration-150"
                  />
                )}
                <circle 
                  cx={pt.x} 
                  cy={pt.y} 
                  r={isHovered ? "5.5" : "4"} 
                  fill="#ffffff" 
                  stroke="#f97316" 
                  strokeWidth={isHovered ? "3.5" : "2.5"} 
                  className="transition-all duration-150 cursor-pointer"
                />
                {/* Value text above the point (only if hovered or on small/medium gaps) */}
                {(isHovered || hoverIndex === null) && (
                  <text 
                    x={pt.x} 
                    y={pt.y - 10} 
                    textAnchor="middle" 
                    className={`text-[10px] font-mono font-semibold transition-all duration-150 ${isHovered ? 'fill-amber-600 font-bold scale-110' : 'fill-slate-600'}`}
                  >
                    {formatTemp(pt.val, unit)}
                  </text>
                )}
              </g>
            );
          })}

          {/* Min Data Points */}
          {minPoints.map((pt, idx) => {
            const isHovered = hoverIndex === idx;
            return (
              <g key={`min-pt-${idx}`}>
                {/* Glowing ring for active point */}
                {isHovered && (
                  <circle 
                    cx={pt.x} 
                    cy={pt.y} 
                    r="8" 
                    fill="#0ea5e9" 
                    fillOpacity="0.25" 
                    className="transition-all duration-150"
                  />
                )}
                <circle 
                  cx={pt.x} 
                  cy={pt.y} 
                  r={isHovered ? "5.5" : "4"} 
                  fill="#ffffff" 
                  stroke="#3b82f6" 
                  strokeWidth={isHovered ? "3" : "2"} 
                  className="transition-all duration-150 cursor-pointer"
                />
                {/* Value text below the point */}
                {(isHovered || hoverIndex === null) && (
                  <text 
                    x={pt.x} 
                    y={pt.y + 14} 
                    textAnchor="middle" 
                    className={`text-[10px] font-mono font-semibold transition-all duration-150 ${isHovered ? 'fill-sky-600 font-bold' : 'fill-slate-500'}`}
                  >
                    {formatTemp(pt.val, unit)}
                  </text>
                )}
              </g>
            );
          })}

          {/* X Axis Date/Day labels */}
          {maxPoints.map((pt, idx) => {
            const isHovered = hoverIndex === idx;
            return (
              <g key={`x-axis-${idx}`}>
                <text 
                  x={pt.x} 
                  y={svgHeight - padding.bottom + 20} 
                  textAnchor="middle" 
                  className={`text-xs font-medium transition-colors duration-150 ${isHovered ? 'fill-slate-900 font-bold' : 'fill-slate-400'}`}
                >
                  {getDayName(pt.date)}
                </text>
                <text 
                  x={pt.x} 
                  y={svgHeight - padding.bottom + 32} 
                  textAnchor="middle" 
                  className={`text-[9px] font-mono transition-colors duration-150 ${isHovered ? 'fill-slate-600 font-semibold' : 'fill-slate-300'}`}
                >
                  {new Date(pt.date).getDate()}
                </text>
              </g>
            );
          })}

          {/* Interactive slices / vertical hover bars to detect mouse easily */}
          {maxPoints.map((pt, idx) => {
            const colWidth = chartWidth / 6;
            const startX = idx === 0 
              ? padding.left 
              : pt.x - colWidth / 2;
            const endWidth = idx === 0 || idx === 6 
              ? colWidth / 2 
              : colWidth;

            return (
              <rect
                key={`slice-${idx}`}
                x={startX}
                y={padding.top}
                width={endWidth}
                height={svgHeight - padding.top - padding.bottom}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoverIndex(idx)}
                onMouseLeave={() => setHoverIndex(null)}
              />
            );
          })}
        </svg>

        {/* Dynamic Interactive Tooltip overlay below the chart */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between min-h-[44px]">
          {hoverIndex !== null ? (
            <div className="flex justify-between items-center w-full animate-fade-in">
              <span className="text-xs text-slate-500 flex items-center gap-1">
                Selected Day: 
                <span className="font-semibold text-slate-800">
                  {getDayName(dates[hoverIndex])}, {new Date(dates[hoverIndex]).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </span>
              </span>
              <div className="flex gap-4">
                <span className="text-xs text-amber-600 font-medium">
                  Max: <span className="font-mono font-bold text-sm">{formatTemp(maxList[hoverIndex], unit)}</span>
                </span>
                <span className="text-xs text-sky-600 font-medium">
                  Min: <span className="font-mono font-bold text-sm">{formatTemp(minList[hoverIndex], unit)}</span>
                </span>
                <span className="text-xs text-indigo-600 font-medium">
                  Range: <span className="font-mono font-bold text-sm">{formatTemp(maxList[hoverIndex] - minList[hoverIndex], 'C').replace('°C', '°')} diff</span>
                </span>
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-400 italic text-center w-full">
              Hover over points or columns to inspect precise daily metrics
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
