export default function ResponsiveDataView({
  columns = [],
  data = [],
  keyField = 'id',
  emptyTitle = 'No records found',
  emptyDescription = 'Items will appear here once available.',
  renderMobileActions,
}) {
  if (!Array.isArray(data) || data.length === 0) {
    return (
      <div className="bg-gray-50 border border-dashed border-gray-200 rounded-xl p-8 text-center">
        <p className="text-sm font-bold text-brand-charcoal">{emptyTitle}</p>
        <p className="text-xs text-gray-500 mt-1">{emptyDescription}</p>
      </div>
    );
  }

  return (
    <div>
      {/* Tablet & Desktop Table View */}
      <div className="hidden md:block responsive-table-scroll bg-white border border-gray-200 rounded-xl shadow-sm">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-50">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-gray-500"
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 bg-white">
            {data.map((row, rowIndex) => {
              const rowKey = row[keyField] ?? rowIndex;
              return (
                <tr key={rowKey} className="hover:bg-gray-50/80 transition">
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className="px-4 py-3.5 text-brand-charcoal whitespace-nowrap"
                    >
                      {column.render
                        ? column.render(row[column.key], row)
                        : row[column.key]}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Card View (< 768px) */}
      <div className="md:hidden space-y-3" data-testid="mobile-card-list">
        {data.map((row, rowIndex) => {
          const rowKey = row[keyField] ?? rowIndex;
          return (
            <article
              key={rowKey}
              className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm space-y-2.5"
            >
              {columns.map((column) => (
                <div
                  key={column.key}
                  className="flex items-start justify-between gap-3 text-sm"
                >
                  <span className="text-xs font-semibold uppercase tracking-wide text-gray-500 shrink-0">
                    {column.label}
                  </span>
                  <span className="text-right font-medium text-brand-charcoal break-words">
                    {column.render
                      ? column.render(row[column.key], row)
                      : row[column.key]}
                  </span>
                </div>
              ))}

              {renderMobileActions && (
                <div className="pt-2.5 border-t border-gray-100 flex flex-wrap gap-2">
                  {renderMobileActions(row)}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
