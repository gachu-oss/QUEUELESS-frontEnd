export const BREAKPOINTS = {
  xs: 375,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
};

export const QA_VIEWPORTS = {
  mobile: {
    name: 'Mobile',
    category: 'mobile',
    width: 375,
    height: 812,
  },
  tablet: {
    name: 'Tablet',
    category: 'tablet',
    width: 768,
    height: 1024,
  },
  desktop: {
    name: 'Desktop',
    category: 'desktop',
    width: 1280,
    height: 800,
  },
};

export const VIEWPORT_PRESETS = [
  QA_VIEWPORTS.mobile,
  QA_VIEWPORTS.tablet,
  QA_VIEWPORTS.desktop,
];

export function normalizeWidth(width) {
  return Number.isFinite(width) && width > 0 ? Math.round(width) : BREAKPOINTS.xl;
}

export function getViewportCategory(width) {
  const safeWidth = normalizeWidth(width);
  if (safeWidth < BREAKPOINTS.md) return 'mobile';
  if (safeWidth < BREAKPOINTS.lg) return 'tablet';
  return 'desktop';
}

export function isMobileWidth(width) {
  return getViewportCategory(width) === 'mobile';
}

export function isTabletWidth(width) {
  return getViewportCategory(width) === 'tablet';
}

export function isDesktopWidth(width) {
  return getViewportCategory(width) === 'desktop';
}

export function matchesBreakpoint(width, breakpointKey) {
  const minWidth = BREAKPOINTS[breakpointKey];
  if (!minWidth) return false;
  return normalizeWidth(width) >= minWidth;
}

export function getResponsiveColumnCount(width) {
  const category = getViewportCategory(width);
  if (category === 'mobile') return 1;
  if (category === 'tablet') return 2;
  return 3;
}

export function getResponsivePaddingClass(width) {
  const category = getViewportCategory(width);
  if (category === 'mobile') return 'px-4 py-6';
  if (category === 'tablet') return 'px-6 py-8';
  return 'px-8 py-10';
}

export function formatViewportLabel(width, height) {
  const safeWidth = normalizeWidth(width);
  const safeHeight =
    Number.isFinite(height) && height > 0
      ? Math.round(height)
      : QA_VIEWPORTS.desktop.height;
  const category = getViewportCategory(safeWidth);
  const title = category.charAt(0).toUpperCase() + category.slice(1);
  return `${title} (${safeWidth}x${safeHeight})`;
}

export function getViewportDimensions(
  win = typeof window !== 'undefined' ? window : null
) {
  if (!win) {
    return {
      width: QA_VIEWPORTS.desktop.width,
      height: QA_VIEWPORTS.desktop.height,
    };
  }

  return {
    width: win.innerWidth || QA_VIEWPORTS.desktop.width,
    height: win.innerHeight || QA_VIEWPORTS.desktop.height,
  };
}
