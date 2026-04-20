import { Construction } from 'lucide-react';

/**
 * Generic placeholder for admin sections that haven't been built yet.
 * The sidebar links to all of them, so this stops them from 404ing while
 * we ship modules one slice at a time.
 */
export default function ComingSoon({ title, description }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-12 text-center max-w-2xl mx-auto mt-8">
      <div className="w-16 h-16 mx-auto rounded-full bg-amber-100 text-amber-600 grid place-items-center mb-5">
        <Construction size={28} />
      </div>
      <h2 className="font-display text-2xl font-bold text-slate-900 mb-2">
        {title} — coming soon
      </h2>
      <p className="text-slate-500 max-w-md mx-auto">
        {description ||
          `The ${title.toLowerCase()} module is being built next. The backend endpoints are ready and waiting — we're shipping admin modules one at a time so each one is solid before the next.`}
      </p>
    </div>
  );
}
