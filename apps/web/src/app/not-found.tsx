import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-4">
      <h2 className="text-4xl font-black text-slate-900 dark:text-white">404 - Page Not Found</h2>
      <p className="mt-2 text-sm text-slate-500">The civic page you are looking for does not exist.</p>
      <Link
        href="/"
        className="mt-6 px-4 py-2 rounded-lg bg-teal-600 text-white text-xs font-bold hover:bg-teal-700"
      >
        Return to Home
      </Link>
    </div>
  );
}
