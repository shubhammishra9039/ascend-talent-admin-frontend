import { BrandLogo } from '@/components/common/brand-logo';

/** The path a student takes through the panel, drawn as a climb. Heights are % of the chart area. */
const STEPS = [
  { label: 'Application', height: 'h-[28%]', tone: 'bg-blue-400/15' },
  { label: 'Documents', height: 'h-[46%]', tone: 'bg-blue-400/25' },
  { label: 'Payment', height: 'h-[64%]', tone: 'bg-blue-400/40' },
  { label: 'Enrolled', height: 'h-[82%]', tone: 'bg-blue-600' },
];

/** Brand side of the auth pages (desktop only). Stays navy in both themes. */
export function AuthShowcase() {
  return (
    <aside className="relative hidden flex-col overflow-hidden bg-[#0f2154] text-white lg:flex dark:border-r">
      <div className="px-12 pt-10 xl:px-16">
        <BrandLogo />
       
      </div>

      <div className="px-12 pt-14 xl:px-16 xl:pt-20">
        <p className="max-w-md text-3xl leading-tight font-semibold tracking-tight text-balance xl:text-4xl">
          Every student, from application to enrolment.
        </p>
        <p className="mt-4 max-w-sm leading-relaxed text-blue-100/80">
          Admissions, payments and courses for the Ascend Talent team, in one place.
        </p>
      </div>

      <div className="mt-10 flex min-h-48 flex-1 items-end gap-1.5 pl-12 xl:pl-16" aria-hidden>
        {STEPS.map((step) => (
          <div key={step.label} className={`flex-1 rounded-t-md px-4 pt-3 text-sm font-medium ${step.height} ${step.tone}`}>
            {step.label}
          </div>
        ))}
      </div>
    </aside>
  );
}
