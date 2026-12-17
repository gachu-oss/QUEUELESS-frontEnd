export default function Loading({ message = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 p-8 text-brand-green font-medium">
      <img
        src="/logo-mark.png"
        alt="QueueLess"
        className="w-10 h-10 object-contain animate-pulse"
      />
      <span>{message}</span>
    </div>
  );
}
