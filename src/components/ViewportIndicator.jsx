import { useViewport } from '../hooks/useViewport';

export default function ViewportIndicator({ visible = false }) {
  const viewport = useViewport();

  if (!visible) return null;

  return (
    <aside
      aria-label="Current viewport breakpoint"
      className="fixed bottom-3 right-3 z-40 rounded-full bg-brand-charcoal/90 text-white px-3 py-1.5 text-xs font-semibold shadow-md border border-white/15 flex items-center gap-2"
    >
      <span className="w-2 h-2 rounded-full bg-brand-amber" />
      <span>{viewport.label}</span>
    </aside>
  );
}
