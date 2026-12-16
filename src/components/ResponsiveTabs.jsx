export default function ResponsiveTabs({
  tabs = [],
  activeTab,
  onChange,
  ariaLabel = 'Section tabs',
}) {
  if (!Array.isArray(tabs) || tabs.length === 0) {
    return null;
  }

  function handleKeyDown(event, index) {
    if (!onChange) return;

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      const nextIndex = (index + 1) % tabs.length;
      onChange(tabs[nextIndex].id);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      const prevIndex = (index - 1 + tabs.length) % tabs.length;
      onChange(tabs[prevIndex].id);
    } else if (event.key === 'Home') {
      event.preventDefault();
      onChange(tabs[0].id);
    } else if (event.key === 'End') {
      event.preventDefault();
      onChange(tabs[tabs.length - 1].id);
    }
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-gray-200"
    >
      {tabs.map((tab, index) => {
        const selected = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange && onChange(tab.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={`shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-semibold border-b-2 transition cursor-pointer ${
              selected
                ? 'border-brand-green text-brand-green bg-brand-mint/40'
                : 'border-transparent text-gray-600 hover:text-brand-charcoal hover:bg-gray-50'
            }`}
          >
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                  selected
                    ? 'bg-brand-green text-white'
                    : 'bg-gray-100 text-gray-600'
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
