export default function Badge({ status }) {
  const statusColors = {
    WAITING: 'bg-brand-mint text-brand-green',
    CALLED: 'bg-brand-amber text-brand-charcoal',
    SERVING: 'bg-blue-100 text-blue-800',
    COMPLETED: 'bg-green-100 text-green-800',
    CANCELLED: 'bg-red-100 text-red-700',
    SKIPPED: 'bg-gray-200 text-gray-700',
  };

  const colorClass = statusColors[status] || 'bg-gray-100 text-gray-800';

  return (
    <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${colorClass}`}>
      {status}
    </span>
  );
}
