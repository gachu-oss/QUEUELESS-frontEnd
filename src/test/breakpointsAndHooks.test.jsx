import { describe, test, expect, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { useViewport } from '../hooks/useViewport';
import {
  BREAKPOINTS,
  QA_VIEWPORTS,
  VIEWPORT_PRESETS,
  formatViewportLabel,
  getResponsiveColumnCount,
  getResponsivePaddingClass,
  getViewportCategory,
  getViewportDimensions,
  isDesktopWidth,
  isMobileWidth,
  isTabletWidth,
  matchesBreakpoint,
  normalizeWidth,
} from '../utils/breakpoints';

function setWindowSize(width, height) {
  Object.defineProperty(window, 'innerWidth', {
    writable: true,
    configurable: true,
    value: width,
  });
  Object.defineProperty(window, 'innerHeight', {
    writable: true,
    configurable: true,
    value: height,
  });
  window.dispatchEvent(new Event('resize'));
}

function ViewportConsumer() {
  const vp = useViewport();
  return (
    <div>
      <span data-testid="vp-category">{vp.category}</span>
      <span data-testid="vp-label">{vp.label}</span>
      <span data-testid="vp-width">{vp.width}</span>
      <span data-testid="vp-height">{vp.height}</span>
      <span data-testid="vp-columns">{vp.columns}</span>
      <span data-testid="vp-padding">{vp.paddingClass}</span>
      <span data-testid="vp-flags">
        {`${vp.isMobile}|${vp.isTablet}|${vp.isDesktop}`}
      </span>
      <span data-testid="vp-at-least-md">{String(vp.isAtLeast('md'))}</span>
      <span data-testid="vp-below-lg">{String(vp.isBelow('lg'))}</span>
    </div>
  );
}

afterEach(() => {
  setWindowSize(QA_VIEWPORTS.desktop.width, QA_VIEWPORTS.desktop.height);
});

describe('breakpoints utility module', () => {
  test('exposes expected Tailwind breakpoint constants and QA presets', () => {
    expect(BREAKPOINTS).toEqual({
      xs: 375,
      sm: 640,
      md: 768,
      lg: 1024,
      xl: 1280,
      '2xl': 1536,
    });
    expect(VIEWPORT_PRESETS).toHaveLength(3);
    expect(QA_VIEWPORTS.mobile.width).toBe(375);
    expect(QA_VIEWPORTS.tablet.width).toBe(768);
    expect(QA_VIEWPORTS.desktop.width).toBe(1280);
  });

  test('normalizeWidth falls back to desktop width for invalid values', () => {
    expect(normalizeWidth(375)).toBe(375);
    expect(normalizeWidth(768.6)).toBe(769);
    expect(normalizeWidth(0)).toBe(1280);
    expect(normalizeWidth(-120)).toBe(1280);
    expect(normalizeWidth(Number.NaN)).toBe(1280);
    expect(normalizeWidth(undefined)).toBe(1280);
  });

  test('classifies mobile, tablet, and desktop widths accurately', () => {
    expect(getViewportCategory(320)).toBe('mobile');
    expect(getViewportCategory(375)).toBe('mobile');
    expect(getViewportCategory(767)).toBe('mobile');
    expect(getViewportCategory(768)).toBe('tablet');
    expect(getViewportCategory(1023)).toBe('tablet');
    expect(getViewportCategory(1024)).toBe('desktop');
    expect(getViewportCategory(1280)).toBe('desktop');
    expect(getViewportCategory(1536)).toBe('desktop');

    expect(isMobileWidth(375)).toBe(true);
    expect(isMobileWidth(768)).toBe(false);
    expect(isTabletWidth(768)).toBe(true);
    expect(isTabletWidth(1024)).toBe(false);
    expect(isDesktopWidth(1280)).toBe(true);
    expect(isDesktopWidth(768)).toBe(false);
  });

  test('evaluates matchesBreakpoint, column counts, padding classes, and labels', () => {
    expect(matchesBreakpoint(375, 'sm')).toBe(false);
    expect(matchesBreakpoint(768, 'md')).toBe(true);
    expect(matchesBreakpoint(1280, 'xl')).toBe(true);
    expect(matchesBreakpoint(1280, 'unknown')).toBe(false);

    expect(getResponsiveColumnCount(375)).toBe(1);
    expect(getResponsiveColumnCount(768)).toBe(2);
    expect(getResponsiveColumnCount(1280)).toBe(3);

    expect(getResponsivePaddingClass(375)).toBe('px-4 py-6');
    expect(getResponsivePaddingClass(768)).toBe('px-6 py-8');
    expect(getResponsivePaddingClass(1280)).toBe('px-8 py-10');

    expect(formatViewportLabel(375, 812)).toBe('Mobile (375x812)');
    expect(formatViewportLabel(768, 1024)).toBe('Tablet (768x1024)');
    expect(formatViewportLabel(1280, 0)).toBe('Desktop (1280x800)');
  });

  test('getViewportDimensions handles null window safely', () => {
    expect(getViewportDimensions(null)).toEqual({
      width: 1280,
      height: 800,
    });
  });
});

describe('useViewport hook', () => {
  test('tracks initial viewport and updates dynamically on window resize', () => {
    setWindowSize(375, 812);
    render(<ViewportConsumer />);

    expect(screen.getByTestId('vp-category')).toHaveTextContent('mobile');
    expect(screen.getByTestId('vp-label')).toHaveTextContent('Mobile (375x812)');
    expect(screen.getByTestId('vp-width')).toHaveTextContent('375');
    expect(screen.getByTestId('vp-height')).toHaveTextContent('812');
    expect(screen.getByTestId('vp-columns')).toHaveTextContent('1');
    expect(screen.getByTestId('vp-padding')).toHaveTextContent('px-4 py-6');
    expect(screen.getByTestId('vp-flags')).toHaveTextContent('true|false|false');
    expect(screen.getByTestId('vp-at-least-md')).toHaveTextContent('false');
    expect(screen.getByTestId('vp-below-lg')).toHaveTextContent('true');

    act(() => {
      setWindowSize(768, 1024);
    });
    expect(screen.getByTestId('vp-category')).toHaveTextContent('tablet');
    expect(screen.getByTestId('vp-columns')).toHaveTextContent('2');
    expect(screen.getByTestId('vp-flags')).toHaveTextContent('false|true|false');
    expect(screen.getByTestId('vp-at-least-md')).toHaveTextContent('true');
    expect(screen.getByTestId('vp-below-lg')).toHaveTextContent('true');

    act(() => {
      setWindowSize(1280, 800);
    });
    expect(screen.getByTestId('vp-category')).toHaveTextContent('desktop');
    expect(screen.getByTestId('vp-columns')).toHaveTextContent('3');
    expect(screen.getByTestId('vp-flags')).toHaveTextContent('false|false|true');
    expect(screen.getByTestId('vp-at-least-md')).toHaveTextContent('true');
    expect(screen.getByTestId('vp-below-lg')).toHaveTextContent('false');
  });
});
