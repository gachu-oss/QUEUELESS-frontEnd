export default function ErrorBanner({ message }) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="bg-red-50 border border-red-300 text-red-700 px-4 py-3 rounded-lg text-sm"
    >
      {message}
    </div>
  );
}
