import { useCallback, useEffect, useState } from 'react';
import {
  formatViewportLabel,
  getResponsiveColumnCount,
  getResponsivePaddingClass,
  getViewportCategory,
  getViewportDimensions,
  matchesBreakpoint,
} from '../utils/breakpoints';

function createViewportSnapshot() {
  const { width, height } = getViewportDimensions();
  const category = getViewportCategory(width);

  return {
    width,
    height,
    category,
    label: formatViewportLabel(width, height),
    isMobile: category === 'mobile',
    isTablet: category === 'tablet',
    isDesktop: category === 'desktop',
    columns: getResponsiveColumnCount(width),
    paddingClass: getResponsivePaddingClass(width),
  };
}

export function useViewport() {
  const [viewport, setViewport] = useState(createViewportSnapshot);

  useEffect(() => {
    function handleResize() {
      setViewport(createViewportSnapshot());
    }

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isAtLeast = useCallback(
    (breakpointKey) => matchesBreakpoint(viewport.width, breakpointKey),
    [viewport.width]
  );

  const isBelow = useCallback(
    (breakpointKey) => !matchesBreakpoint(viewport.width, breakpointKey),
    [viewport.width]
  );

  return {
    ...viewport,
    isAtLeast,
    isBelow,
  };
}

export default useViewport;
