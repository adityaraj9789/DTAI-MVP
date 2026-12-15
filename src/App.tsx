import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { DischargeRequestModal } from './components/discharge/DischargeRequestModal';
import { AmbientBackground } from './components/ui/AmbientBackground';
import { GlassNavigation } from './components/ui/GlassNavigation';
import { NotificationToast } from './components/ui/NotificationToast';
import { CareProvider, useCare } from './context/CareContext';
import { DischargeProvider } from './context/DischargeContext';
import { CampusView } from './views/CampusView';
import { CareTasksUpdatesView } from './views/CareTasksUpdatesView';
import { DailyCareRoundsView } from './views/DailyCareRoundsView';
import { DischargeManagementView } from './views/DischargeManagementView';
import { PatientOverviewView } from './views/PatientOverviewView';
import { SettingsView } from './views/SettingsView';

function CareNestShell() {
  const { activeTab, toastMessage } = useCare();
  const isCarePlan = activeTab === 'care-plan';

  return (
    <div className="min-h-screen w-full carenest-canvas text-light-on-surface dark:text-dark-on-surface relative overflow-x-hidden transition-colors duration-200">
      <AmbientBackground />

      <div className="relative z-10 w-full max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-start lg:gap-8 lg:px-8 lg:py-6">
        <GlassNavigation />

        <main
          className={`flex-1 min-w-0 pb-28 lg:pb-6 ${
            isCarePlan ? 'px-0 pt-0 lg:px-0 lg:pt-0' : 'px-5 pt-6 lg:px-0 lg:pt-0'
          }`}
        >
          <div className="mx-auto w-full max-w-[440px] lg:max-w-none">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 14, scale: 0.992 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.994 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              >
                {activeTab === 'home' && <PatientOverviewView />}
                {activeTab === 'care-plan' && <DailyCareRoundsView />}
                {activeTab === 'updates' && <CareTasksUpdatesView />}
                {activeTab === 'discharge' && <DischargeManagementView />}
                {activeTab === 'campus' && <CampusView />}
                {activeTab === 'settings' && <SettingsView />}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>

      <DischargeRequestModal />
      <NotificationToast message={toastMessage} />
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <CareProvider>
        <DischargeProvider>
          <CareNestShell />
        </DischargeProvider>
      </CareProvider>
    </MotionConfig>
  );
}
