'use client';

import React, { useMemo } from 'react';

interface PriceChartProps {
  priceHistory: number[];
  width?: number;
  height?: number;
}

export default function PriceChart({ priceHistory, width = 360, height = 90 }: PriceChartProps) {
  // Compute SVG points based on historical price array
  const { pathData, areaData, isUptrend, minPrice, maxPrice } = useMemo(() => {
    if (priceHistory.length < 2) {
      return { pathData: '', areaData: '', isUptrend: true, minPrice: 0, maxPrice: 0 };
    }

    const min = Math.min(...priceHistory);
    const max = Math.max(...priceHistory);
    const range = max - min || 0.01;

    // Detect trend: comparing last price to first price in set
    const first = priceHistory[0];
    const last = priceHistory[priceHistory.length - 1];
    const isUp = last >= first;

    const points = priceHistory.map((val, index) => {
      const x = (index / (priceHistory.length - 1)) * (width - 10) + 5;
      // Invert Y because SVG coordinates run top to bottom
      const y = height - 5 - ((val - min) / range) * (height - 10);
      return { x, y };
    });

    const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    
    // Create closed path for the gradient area under the line
    const area = `${path} L ${points[points.length - 1].x.toFixed(1)} ${height} L ${points[0].x.toFixed(1)} ${height} Z`;

    return {
      pathData: path,
      areaData: area,
      isUptrend: isUp,
      minPrice: min,
      maxPrice: max,
    };
  }, [priceHistory, width, height]);

  if (priceHistory.length < 2) {
    return (
      <div className="h-[90px] w-full flex items-center justify-center border-2 border-dashed border-[#2D2219]/20 dark:border-[#00FF66]/20 text-xs font-bold text-slate-400">
        WAITING FOR PRICE TICKERS...
      </div>
    );
  }

  const trendColor = isUptrend ? '#00FF66' : '#FF3366';

  return (
    <div className="w-full bg-[#faf7ee] dark:bg-[#070908] border-2 border-[#2D2219] dark:border-[#00FF66] rounded p-2 overflow-hidden flex flex-col font-retro">
      {/* Chart Headers */}
      <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-[#00FF66]/50 mb-1 border-b border-[#2D2219]/10 dark:border-[#00FF66]/10 pb-0.5">
        <span>LIVE COIN CHART ({priceHistory.length} TICKERS)</span>
        <span style={{ color: trendColor }} className="retro-glow">
          {isUptrend ? '▲ BULLISH TREND' : '▼ BEARISH TREND'}
        </span>
      </div>

      {/* SVG Canvas */}
      <div className="relative w-full flex-1">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible">
          {/* Gradients */}
          <defs>
            <linearGradient id="chartGradientUp" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00FF66" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#00FF66" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="chartGradientDown" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FF3366" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#FF3366" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Grid lines (horizontal) */}
          <line x1="0" y1={height * 0.25} x2={width} y2={height * 0.25} stroke="#2D2219" strokeWidth="1" strokeDasharray="3,3" opacity="0.1" className="dark:stroke-[#00ff66]/20" />
          <line x1="0" y1={height * 0.5} x2={width} y2={height * 0.5} stroke="#2D2219" strokeWidth="1" strokeDasharray="3,3" opacity="0.1" className="dark:stroke-[#00ff66]/20" />
          <line x1="0" y1={height * 0.75} x2={width} y2={height * 0.75} stroke="#2D2219" strokeWidth="1" strokeDasharray="3,3" opacity="0.1" className="dark:stroke-[#00ff66]/20" />

          {/* Gradient Area */}
          <path
            d={areaData}
            fill={isUptrend ? 'url(#chartGradientUp)' : 'url(#chartGradientDown)'}
          />

          {/* Trend Line */}
          <path
            d={pathData}
            fill="none"
            stroke={trendColor}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="drop-shadow-[0_0_4px_currentColor]"
          />
        </svg>

        {/* Max / Min Labels */}
        <div className="absolute top-1 left-2 text-[9px] font-black text-slate-400 select-none">
          MAX: ${maxPrice.toFixed(4)}
        </div>
        <div className="absolute bottom-1 left-2 text-[9px] font-black text-slate-400 select-none">
          MIN: ${minPrice.toFixed(4)}
        </div>
      </div>
    </div>
  );
}
