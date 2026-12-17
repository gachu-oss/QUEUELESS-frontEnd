export default function MobileActionBar({
  label,
  sublabel,
  actionText,
  onAction,
  disabled = false,
  variant = 'primary',
}) {
  const buttonStyle =
    variant === 'secondary'
      ? 'bg-brand-mint text-brand-green hover:opacity-90'
      : 'bg-brand-green text-white hover:opacity-90';

  return (
    <>
      <div className="h-20 md:hidden" aria-hidden="true" />
      <div
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-gray-200 px-4 py-3 shadow-lg"
        role="region"
        aria-label="Mobile quick action"
      >
        <div className="max-w-lg mx-auto flex items-center justify-between gap-3">
          <div className="min-w-0">
            {label && (
              <p className="text-sm font-bold text-brand-charcoal truncate">
                {label}
              </p>
            )}
            {sublabel && (
              <p className="text-xs text-gray-500 truncate">{sublabel}</p>
            )}
          </div>

          {actionText && (
            <button
              type="button"
              onClick={onAction}
              disabled={disabled}
              className={`shrink-0 px-4 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer disabled:opacity-50 ${buttonStyle}`}
            >
              {actionText}
            </button>
          )}
        </div>
      </div>
    </>
  );
}
