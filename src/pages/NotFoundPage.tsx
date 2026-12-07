import { Link } from 'react-router-dom';
import { DoorClosed, Home } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <main className="hall-wall flex min-h-[calc(100vh-57px)] items-center justify-center px-4 py-16">
      <div className="ink-card max-w-md rounded-3xl bg-white p-8 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#0e0e2c] bg-[#ff86b8] text-[#0e0e2c] shadow-[0_3px_0_0_#0e0e2c]">
          <DoorClosed className="h-8 w-8" />
        </div>
        <h1 className="font-display text-3xl font-extrabold text-[#0e0e2c]">
          Wrong door!
        </h1>
        <p className="mt-2 text-sm font-medium text-[#4b4b63]">
          Looks like this hallway doesn&apos;t lead to a room in our house yet.
        </p>
        <Link
          to="/hall"
          className="ink-pill mt-6 inline-flex items-center gap-2 rounded-full bg-[#3ed48c] px-6 py-3 text-sm font-extrabold text-[#0e0e2c]"
        >
          <Home className="h-4 w-4" />
          Return to the Hall
        </Link>
      </div>
    </main>
  );
}
