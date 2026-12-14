export default function Loading({ message = 'Loading...' }) {
  return (
    <div className="flex items-center justify-center p-8 text-brand-green font-medium">
      {message}
    </div>
  );
}
