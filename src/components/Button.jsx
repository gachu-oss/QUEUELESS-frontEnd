export default function Button({
  children,
  onClick,
  type = 'button',
  variant = 'primary',
  disabled = false,
  className = '',
}) {
  const variantStyles = {
    primary: 'bg-brand-green text-white hover:opacity-90',
    secondary: 'bg-brand-mint text-brand-green hover:opacity-90',
    accent: 'bg-brand-amber text-brand-charcoal hover:opacity-90',
    danger: 'bg-red-600 text-white hover:bg-red-700',
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`px-4 py-2 rounded-lg font-medium transition cursor-pointer disabled:opacity-50 ${variantStyles[variant]} ${className}`}
    >
      {children}
    </button>
  );
}
