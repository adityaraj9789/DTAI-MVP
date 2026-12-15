import { useState } from 'react';
import {
  Activity,
  ArrowLeftRight,
  Bed,
  CheckCircle2,
  Coffee,
  Copy,
  Headphones,
  Heart,
  Home,
  MapPin,
  Pill,
  Stethoscope,
} from 'lucide-react';
import { FloatingActionButton } from '../components/ui/FloatingActionButton';
import { GlassButton } from '../components/ui/GlassButton';
import { GlassCard } from '../components/ui/GlassCard';
import { GlassSegmentedControl } from '../components/ui/GlassSegmentedControl';
import { StatusBubble } from '../components/ui/StatusBubble';
import { useCare } from '../context/CareContext';
import { CAMPUS_FACILITIES, CARE_TEAM, PATIENT_PROFILE } from '../data/initialCareData';
import { CampusFacility } from '../types/care';

function getFacilityIcon(iconKey: string) {
  switch (iconKey) {
    case 'bed':
      return Bed;
    case 'radiology':
      return Activity;
    case 'local_pharmacy':
      return Pill;
    case 'local_cafe':
      return Coffee;
    default:
      return MapPin;
  }
}

function getTeamIcon(iconKey: string) {
  switch (iconKey) {
    case 'stethoscope':
      return Stethoscope;
    case 'favorite':
      return Heart;
    default:
      return ArrowLeftRight;
  }
}

export function CampusView() {
  const { setActiveTab, showToast } = useCare();
  const [categoryFilter, setCategoryFilter] = useState<'all' | CampusFacility['category']>('all');
  const [nurseRequested, setNurseRequested] = useState(false);

  const visibleFacilities =
    categoryFilter === 'all'
      ? CAMPUS_FACILITIES
      : CAMPUS_FACILITIES.filter((item) => item.category === categoryFilter);

  const handleRequestNurse = () => {
    setNurseRequested(true);
    showToast('Assistance request noted for Room 402 · Bed B');
  };

  const handleCopyRoomDetails = () => {
    const details = `${PATIENT_PROFILE.hospitalName} · ${PATIENT_PROFILE.wing} · ${PATIENT_PROFILE.roomAndBed}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(details).catch(() => {});
    }
    showToast('Room & wing details copied');
  };

  return (
    <div className="flex flex-col gap-5 lg:gap-6">
      {/* Header */}
      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {PATIENT_PROFILE.hospitalName}
          </p>
          <h1 className="font-headline text-headline-lg lg:text-display-lg text-light-on-surface dark:text-dark-on-surface">
            Hospital Campus
          </h1>
        </div>
        <FloatingActionButton
          icon={<Home className="w-5 h-5" aria-hidden="true" />}
          label="Back to Overview"
          tone="glass"
          onClick={() => setActiveTab('home')}
        />
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        {/* Left Column: Ward Info + Care Team */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Patient Room & Visiting Hours Hero Card */}
          <GlassCard
            variant="sky-clinical"
            enableTilt
            delayIndex={0}
            ariaLabel="Ward and visiting information"
            className="p-5 flex flex-col gap-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-label text-label-sm text-light-primary dark:text-dark-primary">
                  Current Inpatient Location
                </p>
                <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface mt-0.5 tabular-nums">
                  {PATIENT_PROFILE.roomAndBed}
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {PATIENT_PROFILE.wing}
                </p>
              </div>
              <FloatingActionButton
                icon={<Copy className="w-4 h-4" aria-hidden="true" />}
                label="Copy room details"
                tone="glass"
                onClick={handleCopyRoomDetails}
              />
            </div>

            <div className="liquid-glass-inset rounded-2xl p-3.5 flex flex-col gap-1">
              <p className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Family Visiting Hours
              </p>
              <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {PATIENT_PROFILE.visitingHours}
              </p>
            </div>

            <GlassButton
              variant="primary"
              size="lg"
              fullWidth
              isSuccess={nurseRequested}
              onClick={handleRequestNurse}
              leftIcon={
                nurseRequested ? (
                  <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                ) : (
                  <Headphones className="w-5 h-5" aria-hidden="true" />
                )
              }
            >
              {nurseRequested ? 'Nurse Call Logged for Room 402' : 'Request Bedside Assistance'}
            </GlassButton>
          </GlassCard>

          {/* Care Team */}
          <GlassCard variant="clinical" interactive delayIndex={1} className="p-5 flex flex-col gap-3">
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Rahul&apos;s Care Team
            </h2>
            <div className="flex flex-col gap-2.5">
              {CARE_TEAM.map((member) => {
                const toneClass =
                  member.tone === 'sky'
                    ? 'bg-sky-card text-on-sky-card'
                    : member.tone === 'peach'
                    ? 'bg-peach-pill text-on-peach-pill'
                    : 'bg-lavender-card text-on-lavender-card';
                const Icon = getTeamIcon(member.icon);
                return (
                  <div
                    key={member.id}
                    className="rounded-2xl liquid-glass-inset p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`inline-flex items-center justify-center w-10 h-10 rounded-full shrink-0 ${toneClass}`}
                      >
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">
                          {member.name}
                        </p>
                        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                          {member.role} · {member.department}
                        </p>
                      </div>
                    </div>
                    <span className="font-label text-label-sm text-light-primary dark:text-dark-primary tabular-nums text-right shrink-0">
                      {member.availability}
                    </span>
                  </div>
                );
              })}
            </div>
          </GlassCard>
        </div>

        {/* Right Column: Campus Directory */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
              Floor &amp; Wing Directory
            </h2>
            <GlassSegmentedControl<'all' | CampusFacility['category']>
              layoutId="campus-filter-pill"
              ariaLabel="Filter campus directory"
              value={categoryFilter}
              onChange={setCategoryFilter}
              options={[
                { id: 'all', label: 'All' },
                { id: 'care', label: 'Care' },
                { id: 'diagnostics', label: 'Diagnostics' },
                { id: 'amenities', label: 'Amenities' },
              ]}
            />
          </div>

          <div className="flex flex-col gap-3">
            {visibleFacilities.map((fac, idx) => {
              const Icon = getFacilityIcon(fac.icon);
              return (
                <GlassCard
                  key={fac.id}
                  variant="clinical"
                  enableTilt
                  delayIndex={idx}
                  className="p-4 flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-sky-card text-on-sky-card shrink-0 mt-0.5">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <div className="flex flex-col gap-1">
                      <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                        {fac.name}
                      </p>
                      <p className="font-label text-label-sm text-light-primary dark:text-dark-primary">
                        {fac.floor} · {fac.wing}
                      </p>
                      <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {fac.note}
                      </p>
                    </div>
                  </div>
                  <StatusBubble tone="neutral" label={fac.hours} icon={null} />
                </GlassCard>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
