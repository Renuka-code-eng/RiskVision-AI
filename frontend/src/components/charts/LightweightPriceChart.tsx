import * as React from 'react';
import { ColorType, createChart, type Time } from 'lightweight-charts';

export interface OhlcvPoint {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface LightweightPriceChartProps {
  data: OhlcvPoint[];
  mode?: 'candlestick' | 'area';
  height?: number;
}

export function LightweightPriceChart({
  data,
  mode = 'candlestick',
  height = 290,
}: LightweightPriceChartProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const el = containerRef.current;
    if (!el || data.length === 0) return;

    const chart = createChart(el, {
      width: el.clientWidth,
      height,
      layout: {
        background: { type: ColorType.Solid, color: '#FFFFFF' },
        textColor: '#64748B',
        fontFamily: 'Inter, sans-serif',
      },
      grid: {
        vertLines: { color: '#F1F5F9' },
        horzLines: { color: '#F1F5F9' },
      },
      rightPriceScale: {
        borderColor: '#E5EAF1',
      },
      timeScale: {
        borderColor: '#E5EAF1',
      },
    });

    if (mode === 'candlestick') {
      const series = chart.addCandlestickSeries({
        upColor: '#16A34A',
        downColor: '#DC2626',
        borderVisible: false,
        wickUpColor: '#16A34A',
        wickDownColor: '#DC2626',
      });
      series.setData(
        data.map((d) => ({
          time: d.time as Time,
          open: d.open,
          high: d.high,
          low: d.low,
          close: d.close,
        }))
      );
    } else {
      const series = chart.addAreaSeries({
        lineColor: '#2563EB',
        topColor: 'rgba(37, 99, 235, 0.22)',
        bottomColor: 'rgba(37, 99, 235, 0.01)',
        lineWidth: 2,
      });
      series.setData(
        data.map((d) => ({
          time: d.time as Time,
          value: d.close,
        }))
      );
    }

    chart.timeScale().fitContent();

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        chart.applyOptions({ width: Math.floor(entry.contentRect.width) });
      }
    });
    observer.observe(el);

    return () => {
      observer.disconnect();
      chart.remove();
    };
  }, [data, mode, height]);

  return <div ref={containerRef} className="w-full" style={{ height }} />;
}
