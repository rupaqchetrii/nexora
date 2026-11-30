import { BookOpen } from 'lucide-react';
import { Link } from 'react-router-dom';

export function BrandLogo({ to = '/' }: { to?: string }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-2.5 font-heading font-semibold tracking-tight text-text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-control"
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-control bg-accent text-white">
        <BookOpen className="h-4 w-4" aria-hidden="true" />
      </span>
      <span className="text-lg">NEXORA</span>
    </Link>
  );
}
