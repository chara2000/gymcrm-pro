'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';

interface SafeResponsiveContainerProps {
  children: React.ReactElement;
  height?: number | string;
  minHeight?: number;
}

function parseHeight(height: number | string | undefined, minHeight: number): number {
  if (typeof height === 'number' && height > 0) return height;
  if (typeof height === 'string') {
    const n = parseInt(height, 10);
    if (!Number.isNaN(n) && n > 0) return n;
  }
  return minHeight;
}

export function SafeResponsiveContainer({
  children,
  height = '100%',
  minHeight = 250,
}: SafeResponsiveContainerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);

  const measure = useCallback(() => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const width = rect.width;
    let h = rect.height;
    if (h <= 0) {
      h = parseHeight(height, minHeight);
    }
    if (width > 0 && h > 0) {
      setDimensions((prev) =>
        prev?.width === width && prev?.height === h ? prev : { width, height: h }
      );
    }
  }, [height, minHeight]);

  useEffect(() => {
    if (!containerRef.current) return;

    measure();

    const resizeObserver = new ResizeObserver(() => {
      measure();
    });

    resizeObserver.observe(containerRef.current);

    const t1 = requestAnimationFrame(measure);
    const t2 = setTimeout(measure, 100);

    return () => {
      cancelAnimationFrame(t1);
      clearTimeout(t2);
      resizeObserver.disconnect();
    };
  }, [measure]);

  const styleHeight =
    typeof height === 'number' ? `${height}px` : height === '100%' ? `${minHeight}px` : height;

  return (
    <div
      ref={containerRef}
      className="w-full min-h-0 min-w-0 relative"
      style={{ height: styleHeight, minHeight }}
    >
      {dimensions && dimensions.width > 0 && dimensions.height > 0 ? (
        React.cloneElement(children as React.ReactElement<{ width?: number; height?: number }>, {
          width: dimensions.width,
          height: dimensions.height,
        })
      ) : (
        <div
          className="w-full flex items-center justify-center bg-white/[0.01] rounded-3xl animate-pulse"
          style={{ height: styleHeight, minHeight }}
        />
      )}
    </div>
  );
}
