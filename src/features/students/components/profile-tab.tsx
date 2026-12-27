import { BadgeCheck, Briefcase, Contact, GraduationCap, Sparkles, UserRound, type LucideIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CATEGORY_LABELS, EDUCATION_LEVEL_LABELS, GENDER_LABELS, label } from '@/config/labels';
import { formatDate, formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { StudentDetail } from '../types';

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="text-sm font-medium break-words">{value || '—'}</dd>
    </div>
  );
}

function Section({
  icon: Icon,
  title,
  className,
  children,
}: {
  icon: LucideIcon;
  title: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="gap-0 py-0">
      <CardHeader className="gap-0 border-b px-5 py-4 [.border-b]:pb-4">
        <CardTitle className="flex items-center gap-2.5 text-base leading-6">
          <Icon className="text-muted-foreground size-4.5" aria-hidden /> {title}
        </CardTitle>
      </CardHeader>
      <CardContent className={cn('p-5', className)}>{children}</CardContent>
    </Card>
  );
}

export function ProfileTab({ data }: { data: StudentDetail }) {
  const { user, profile } = data;
  const a = profile.address;
  const address = [a.line1, a.line2, a.city, a.state, a.pincode, a.country].filter(Boolean).join(', ');

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <Section icon={UserRound} title="Personal details">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-5 lg:grid-cols-3">
            <Field label="Date of birth" value={profile.dob && formatDate(profile.dob)} />
            <Field label="Gender" value={label(GENDER_LABELS, profile.gender)} />
            <Field label="Category" value={label(CATEGORY_LABELS, profile.category)} />
            <Field label="Nationality" value={profile.nationality} />
            <Field label="Father's name" value={profile.fatherName} />
            <Field label="Mother's name" value={profile.motherName} />
            <Field label="Guardian's phone" value={profile.guardianPhone} />
            {/* Only the last 4 digits are ever stored. */}
            <Field label="Aadhaar" value={profile.aadhaarLast4 && `XXXX XXXX ${profile.aadhaarLast4}`} />
            <div className="col-span-2 lg:col-span-3">
              <Field label="Address" value={address} />
            </div>
          </dl>
        </Section>

        <Section icon={GraduationCap} title="Education">
          {profile.education.length ? (
            <ul className="divide-y">
              {profile.education.map((e) => (
                <li key={e.id} className="flex flex-wrap items-start justify-between gap-2 py-4 first:pt-0 last:pb-0">
                  <div>
                    <p className="font-medium">
                      {label(EDUCATION_LEVEL_LABELS, e.level)}
                      {e.stream && <span className="text-muted-foreground font-normal"> · {e.stream}</span>}
                    </p>
                    <p className="text-muted-foreground text-sm">
                      {[e.institution, e.boardOrUniversity].filter(Boolean).join(', ')}
                    </p>
                  </div>
                  <div className="text-right text-sm">
                    <p className="tabular">{e.isPursuing ? 'Pursuing' : (e.passingYear ?? '—')}</p>
                    {e.score !== null && (
                      <p className="text-muted-foreground tabular">
                        {e.scoreType === 'cgpa' ? `CGPA ${e.score}` : `${e.score}%`}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground text-sm">No education added yet.</p>
          )}
        </Section>

        <Section icon={Briefcase} title="Work experience">
          {profile.workExperience.length ? (
            <ul className="divide-y">
              {profile.workExperience.map((w) => (
                <li key={w.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap justify-between gap-2">
                    <p className="font-medium">
                      {w.designation} <span className="text-muted-foreground font-normal">· {w.company}</span>
                    </p>
                    <p className="text-muted-foreground tabular text-sm">
                      {formatDate(w.from, 'MMM yyyy')} – {w.current ? 'Present' : formatDate(w.to, 'MMM yyyy')}
                    </p>
                  </div>
                  {w.description && <p className="text-muted-foreground mt-1 text-sm">{w.description}</p>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground text-sm">No work experience added.</p>
          )}
        </Section>
      </div>

      <div className="space-y-4">
        <Section icon={Contact} title="Account">
          <dl className="space-y-4">
            <Field
              label="Mobile"
              value={
                user.phone && (
                  <span className="inline-flex items-center gap-1">
                    {user.phone}
                    {user.isPhoneVerified && <BadgeCheck className="text-success size-4" aria-label="Verified" />}
                  </span>
                )
              }
            />
            <Field
              label="Email"
              value={
                user.email && (
                  <span className="inline-flex items-center gap-1 break-all">
                    {user.email}
                    {user.isEmailVerified && (
                      <BadgeCheck className="text-success size-4 shrink-0" aria-label="Verified" />
                    )}
                  </span>
                )
              }
            />
            <Field label="Joined" value={formatDate(data.student.createdAt)} />
            <Field label="Last login" value={user.lastLoginAt && formatDateTime(user.lastLoginAt)} />
          </dl>
        </Section>

        <Section icon={Sparkles} title="Skills & interests" className="space-y-4">
          <TagList label="Skills" items={profile.skills} />
          <TagList label="Interests" items={profile.interests} />
        </Section>
      </div>
    </div>
  );
}

function TagList({ label, items }: { label: string; items: string[] }) {
  return (
    <div className="space-y-2">
      <p className="text-muted-foreground text-xs">{label}</p>
      {items.length ? (
        <div className="flex flex-wrap gap-1.5">
          {items.map((item) => (
            <Badge key={item} variant="secondary">
              {item}
            </Badge>
          ))}
        </div>
      ) : (
        <p className="text-sm">None added</p>
      )}
    </div>
  );
}
