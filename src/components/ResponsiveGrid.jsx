const COLUMN_CLASSES = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
};

const GAP_CLASSES = {
  sm: 'gap-3 sm:gap-4',
  md: 'gap-4 sm:gap-6',
  lg: 'gap-6 lg:gap-8',
};

export default function ResponsiveGrid({
  children,
  cols = 3,
  gap = 'md',
  className = '',
}) {
  const gridColsClass = COLUMN_CLASSES[cols] || COLUMN_CLASSES[3];
  const gridGapClass = GAP_CLASSES[gap] || GAP_CLASSES.md;

  return (
    <div className={`grid ${gridColsClass} ${gridGapClass} ${className}`.trim()}>
      {children}
    </div>
  );
}
