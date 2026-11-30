import {
  ArrowRight,
  CalendarDays,
  Clock,
  MousePointerClick,
  Search,
  ShieldCheck,
  Star,
} from 'lucide-react';

const trustItems = [
  {
    id: 'provider-review',
    icon: <ShieldCheck size={20} />,
    title: 'Provider applications are reviewed',
    body: 'Provider tools and listings stay unavailable until an administrator approves the account.',
  },
  {
    id: 'completed-reviews',
    icon: <Star size={20} />,
    title: 'Reviews follow completed bookings',
    body: 'Customers can leave a review after an appointment has been completed.',
  },
  {
    id: 'booking-status',
    icon: <Clock size={20} />,
    title: 'Booking status stays clear',
    body: 'See requests, confirmations, cancellations, and change requests in your account.',
  },
];

export default function LandingBento() {
  return (
    <section id="how-it-works" className="scroll-mt-20 border-t border-border py-16">
      <div className="mx-auto w-full max-w-[1280px] px-4 md:px-6 lg:px-12">
        <p className="eyebrow">How it works</p>
        <h2 className="mt-3 max-w-2xl text-3xl leading-tight text-foreground lg:text-4xl">
          A clear path from finding a service to managing a booking.
        </h2>

        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          <div className="landing-card flex flex-col rounded-lg border border-border bg-foreground p-7 text-background shadow-tier2 lg:row-span-2 lg:p-9">
            <span className="flex h-12 w-12 items-center justify-center rounded-md bg-background/10 text-primary">
              <Search size={22} />
            </span>
            <h3 className="mt-12 text-3xl text-background">Find a service that fits</h3>
            <p className="mt-3 max-w-sm text-base leading-relaxed text-background/75">
              Compare service details and provider profiles, then choose a time that works for you.
            </p>
            <div className="mt-8 flex flex-wrap gap-2" aria-label="Service categories">
              {['Massage', 'Tutoring', 'Home cleaning'].map((category) => (
                <span
                  key={category}
                  className="rounded-md border border-background/15 bg-background/5 px-3 py-2 text-sm text-background/85"
                >
                  {category}
                </span>
              ))}
            </div>
          </div>

          <div className="landing-card rounded-lg border border-border bg-card p-7 shadow-tier1">
            <span className="flex h-10 w-10 items-center justify-center rounded-md bg-secondary text-primary">
              <CalendarDays size={20} />
            </span>
            <h3 className="mt-5 text-xl text-card-foreground">Provider-set availability</h3>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
              Choose from the times a provider has listed. Booking requests are checked against the current schedule.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2 text-xs font-medium text-secondary-foreground">
              <span className="rounded-md bg-secondary px-3 py-2">Weekly hours</span>
              <ArrowRight size={14} aria-hidden="true" />
              <span className="rounded-md bg-secondary px-3 py-2">Open times</span>
            </div>
          </div>

          <div className="landing-card rounded-lg border border-border bg-card p-7 shadow-tier1">
            <span className="flex h-10 w-10 items-center justify-center rounded-md bg-secondary text-primary">
              <MousePointerClick size={20} />
            </span>
            <h3 className="mt-5 text-xl text-card-foreground">Manage each booking</h3>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
              Review the status, request a reschedule, or cancel from the booking details.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="rounded-md border border-border bg-background px-3 py-2 text-muted-foreground">Requested</span>
              <ArrowRight size={14} className="text-primary" aria-hidden="true" />
              <span className="rounded-md bg-success/15 px-3 py-2 text-success">Confirmed</span>
            </div>
          </div>
        </div>

        <div id="trust" className="mt-16 grid scroll-mt-24 gap-5 md:grid-cols-3">
          {trustItems.map((item) => (
            <article key={item.id} className="landing-card rounded-lg border border-border bg-card p-7 shadow-tier1">
              <span className="flex h-10 w-10 items-center justify-center rounded-md bg-secondary text-primary">
                {item.icon}
              </span>
              <h3 className="mt-5 text-xl text-card-foreground">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}