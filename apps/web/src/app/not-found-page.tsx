import { Link } from 'react-router';

export default function NotFoundPage() {
  return (
    <main className="flex min-h-full flex-col items-center justify-center gap-3 p-8 text-center">
      <p className="text-sm font-semibold text-brand-600">404</p>
      <h1 className="text-3xl font-bold text-slate-900">Page not found</h1>
      <p className="text-sm text-slate-500">The page you are looking for does not exist.</p>
      <Link to="/" className="mt-3 text-sm font-medium text-brand-600 hover:underline">
        Back to TaskFlow
      </Link>
    </main>
  );
}
