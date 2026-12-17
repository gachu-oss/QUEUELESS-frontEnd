const SIZE_CLASSES = {
  narrow: 'max-w-3xl',
  default: 'max-w-6xl',
  wide: 'max-w-7xl',
  full: 'max-w-full',
};

export default function ResponsiveContainer({
  children,
  size = 'default',
  padded = true,
  as = 'div',
  className = '',
}) {
  const Tag = as;
  const maxWidthClass = SIZE_CLASSES[size] || SIZE_CLASSES.default;
  const paddingClass = padded ? 'px-4 sm:px-6 lg:px-8' : '';

  return (
    <Tag className={`w-full mx-auto ${maxWidthClass} ${paddingClass} ${className}`.trim()}>
      {children}
    </Tag>
  );
}
