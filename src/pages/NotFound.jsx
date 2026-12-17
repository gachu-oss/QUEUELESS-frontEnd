import { Link } from 'react-router-dom';
import Card from '../components/Card';

export default function NotFound() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4 py-12">
      <Card className="max-w-md w-full text-center p-8 space-y-4">
        <img
          src="/logo-mark.png"
          alt="QueueLess"
          className="w-14 h-14 mx-auto object-contain"
        />
        <p className="text-xs font-bold uppercase tracking-widest text-brand-amber">
          Error 404
        </p>
        <h1 className="text-3xl font-extrabold text-brand-green">Page Not Found</h1>
        <p className="text-sm text-gray-600">
          The page you are looking for does not exist or may have moved.
        </p>
        <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
          <Link
            to="/"
            className="bg-brand-green text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:opacity-90 transition"
          >
            Back Home
          </Link>
          <Link
            to="/organisations"
            className="bg-brand-mint text-brand-green px-5 py-2.5 rounded-xl text-sm font-semibold hover:opacity-90 transition"
          >
            Browse Organisations
          </Link>
        </div>
      </Card>
    </div>
  );
}
