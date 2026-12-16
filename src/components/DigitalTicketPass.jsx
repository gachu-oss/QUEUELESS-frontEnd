import {
  formatWaitDuration,
  getTicketStatusMeta,
  isActiveTicketStatus,
} from '../utils/queueFormatters';

export default function DigitalTicketPass({
  ticket,
  organisationName = 'QueueLess Service Center',
  counterName,
  onRefresh,
  onCancel,
  isUpdating = false,
}) {
  if (!ticket) {
    return null;
  }

  const meta = getTicketStatusMeta(ticket.status);
  const active = isActiveTicketStatus(ticket.status);
  const waitLabel = formatWaitDuration(ticket.estimated_wait_minutes);

  return (
    <section
      aria-label={`Digital ticket ${ticket.ticket_number}`}
      className="w-full max-w-lg mx-auto bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden"
    >
      {/* Top Pass Header */}
      <div className="bg-brand-green text-white px-5 sm:px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-brand-amber">
            {organisationName}
          </p>
          <h2 className="text-lg sm:text-xl font-extrabold mt-0.5">
            {ticket.service_name || 'General Queue'}
          </h2>
        </div>

        <span
          className={`self-start sm:self-auto inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border ${meta.badgeClass}`}
        >
          {meta.shortLabel}
        </span>
      </div>

      {/* Ticket Number Display */}
      <div className="px-5 sm:px-6 py-6 text-center bg-gray-50/70">
        <p className="text-xs font-bold uppercase tracking-widest text-gray-500">
          Your Queue Ticket
        </p>
        <p className="text-4xl sm:text-5xl font-black tracking-tight text-brand-charcoal mt-1.5">
          {ticket.ticket_number}
        </p>
        <p className="text-xs sm:text-sm text-gray-600 mt-2 max-w-sm mx-auto">
          {meta.description}
        </p>
      </div>

      {/* Perforated Divider */}
      <div className="relative flex items-center justify-between px-3">
        <span className="w-4 h-4 -ml-5 rounded-full bg-gray-100 border border-gray-200" />
        <div className="w-full border-t-2 border-dashed border-gray-200" />
        <span className="w-4 h-4 -mr-5 rounded-full bg-gray-100 border border-gray-200" />
      </div>

      {/* Responsive Metrics Grid */}
      <div className="px-5 sm:px-6 py-5 grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
        <div className="bg-gray-50 rounded-xl p-3">
          <p className="text-xs text-gray-500">Position</p>
          <p className="text-lg font-extrabold text-brand-charcoal mt-0.5">
            {active && ticket.position ? `#${ticket.position}` : '—'}
          </p>
        </div>

        <div className="bg-gray-50 rounded-xl p-3">
          <p className="text-xs text-gray-500">Est. Wait</p>
          <p className="text-lg font-extrabold text-brand-green mt-0.5">
            {active ? waitLabel : 'Closed'}
          </p>
        </div>

        <div className="bg-gray-50 rounded-xl p-3">
          <p className="text-xs text-gray-500">Counter</p>
          <p className="text-lg font-extrabold text-brand-charcoal mt-0.5">
            {counterName || ticket.counter_name || (ticket.counter_id ? 'Assigned' : 'Pending')}
          </p>
        </div>
      </div>

      {/* Action Buttons */}
      {(onRefresh || (onCancel && ticket.status === 'WAITING')) && (
        <div className="px-5 sm:px-6 pb-5 flex flex-col sm:flex-row gap-2.5">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isUpdating}
              className="w-full px-4 py-2.5 rounded-xl text-sm font-semibold bg-brand-mint text-brand-green hover:opacity-90 transition cursor-pointer disabled:opacity-50"
            >
              Refresh Status
            </button>
          )}

          {onCancel && ticket.status === 'WAITING' && (
            <button
              type="button"
              onClick={() => onCancel(ticket.id)}
              disabled={isUpdating}
              className="w-full px-4 py-2.5 rounded-xl text-sm font-semibold bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 transition cursor-pointer disabled:opacity-50"
            >
              Leave Queue
            </button>
          )}
        </div>
      )}
    </section>
  );
}
