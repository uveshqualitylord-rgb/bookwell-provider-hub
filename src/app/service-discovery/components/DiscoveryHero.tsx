import { Clock, MapPin, ShieldCheck } from 'lucide-react';

const highlights = [
  { id: 'provider-review', icon: <ShieldCheck size={16} />, label: 'Provider applications reviewed' },
  { id: 'availability', icon: <Clock size={16} />, label: 'Availability set by each provider' },
  { id: 'booking-management', icon: <MapPin size={16} />, label: 'Bookings managed in your account' },
];

export default function DiscoveryHero() {
  return (
    <section className="border-b border-border bg-secondary/50">
      <div className="mx-auto w-full max-w-screen-2xl px-4 py-10 lg:px-8 lg:py-14 xl:px-10 2xl:px-16">
        <p className="eyebrow">BookNest services</p>
        <h1 className="mt-3 max-w-3xl text-4xl font-extrabold text-foreground">
          Find a service. Pick a time. Done.
        </h1>
        <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
          Browse provider profiles and service details, then request a time that fits your schedule.
        </p>
        <ul className="mt-6 flex flex-wrap gap-3">
          {highlights.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-2 text-xs font-semibold text-card-foreground"
            >
              <span className="text-primary">{item.icon}</span>
              {item.label}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}