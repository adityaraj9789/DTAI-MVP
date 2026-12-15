import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  INITIAL_CARE_TASKS,
  INITIAL_HANDOVER,
  INITIAL_QUESTIONS,
  UPCOMING_VISITS,
} from '../data/initialCareData';
import { CareTask, DoctorQuestion, HandoverNote, NavTab, TaskStatus } from '../types/care';

interface CareContextValue {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  tasks: CareTask[];
  visits: CareTask[];
  toggleTaskStatus: (id: string) => void;
  setTaskStatus: (id: string, status: TaskStatus) => void;
  completedCount: number;
  totalCount: number;
  progressPercent: number;
  questions: DoctorQuestion[];
  addQuestion: (text: string) => boolean;
  removeQuestion: (id: string) => void;
  toggleQuestionAnswered: (id: string) => void;
  handover: HandoverNote;
  updateHandover: (note: Omit<HandoverNote, 'id' | 'timestamp'>) => void;
  slippersReminderDone: boolean;
  toggleSlippersReminder: () => void;
  hasUnreadUpdates: boolean;
  markUpdatesRead: () => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
  toastMessage: string | null;
  showToast: (message: string) => void;
  resetDemoData: () => void;
}

const STORAGE_KEY = 'carenest_state_v1';

interface PersistedState {
  tasks: CareTask[];
  visits: CareTask[];
  questions: DoctorQuestion[];
  handover: HandoverNote;
  slippersReminderDone: boolean;
  hasUnreadUpdates: boolean;
  darkMode: boolean;
}

const CareContext = createContext<CareContextValue | null>(null);

function loadPersistedState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        tasks: Array.isArray(parsed.tasks) && parsed.tasks.length > 0 ? parsed.tasks : INITIAL_CARE_TASKS,
        visits: Array.isArray(parsed.visits) && parsed.visits.length > 0 ? parsed.visits : UPCOMING_VISITS,
        questions: Array.isArray(parsed.questions) ? parsed.questions : INITIAL_QUESTIONS,
        handover: parsed.handover ?? INITIAL_HANDOVER,
        slippersReminderDone: Boolean(parsed.slippersReminderDone),
        hasUnreadUpdates: parsed.hasUnreadUpdates ?? true,
        darkMode: Boolean(parsed.darkMode),
      };
    }
  } catch {
    // Ignore storage read errors and fall back to defaults
  }
  return {
    tasks: INITIAL_CARE_TASKS,
    visits: UPCOMING_VISITS,
    questions: INITIAL_QUESTIONS,
    handover: INITIAL_HANDOVER,
    slippersReminderDone: false,
    hasUnreadUpdates: true,
    darkMode: false,
  };
}

export function CareProvider({ children }: { children: React.ReactNode }) {
  const initial = loadPersistedState();

  const [activeTab, setActiveTabState] = useState<NavTab>('home');
  const [tasks, setTasks] = useState<CareTask[]>(initial.tasks);
  const [visits, setVisits] = useState<CareTask[]>(initial.visits);
  const [questions, setQuestions] = useState<DoctorQuestion[]>(initial.questions);
  const [handover, setHandover] = useState<HandoverNote>(initial.handover);
  const [slippersReminderDone, setSlippersReminderDone] = useState<boolean>(initial.slippersReminderDone);
  const [hasUnreadUpdates, setHasUnreadUpdates] = useState<boolean>(initial.hasUnreadUpdates);
  const [darkMode, setDarkMode] = useState<boolean>(initial.darkMode);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    try {
      const stateToSave: PersistedState = {
        tasks,
        visits,
        questions,
        handover,
        slippersReminderDone,
        hasUnreadUpdates,
        darkMode,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
    } catch {
      // Ignore storage write errors
    }
  }, [tasks, visits, questions, handover, slippersReminderDone, hasUnreadUpdates, darkMode]);

  const showToast = (message: string) => {
    setToastMessage(message);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const setActiveTab = (tab: NavTab) => {
    setActiveTabState(tab);
    if (tab === 'updates') {
      setHasUnreadUpdates(false);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cycleStatus = (current: TaskStatus): TaskStatus => {
    if (current === 'upcoming') return 'in-progress';
    if (current === 'in-progress') return 'completed';
    return 'upcoming';
  };

  const toggleTaskStatus = (id: string) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === id ? { ...task, status: cycleStatus(task.status) } : task
      )
    );
    setVisits((prev) =>
      prev.map((visit) =>
        visit.id === id ? { ...visit, status: cycleStatus(visit.status) } : visit
      )
    );
  };

  const setTaskStatus = (id: string, status: TaskStatus) => {
    setTasks((prev) =>
      prev.map((task) => (task.id === id ? { ...task, status } : task))
    );
    setVisits((prev) =>
      prev.map((visit) => (visit.id === id ? { ...visit, status } : visit))
    );
  };

  const completedCount = tasks.filter((t) => t.status === 'completed').length;
  const totalCount = tasks.length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const addQuestion = (text: string): boolean => {
    const trimmed = text.trim();
    if (!trimmed || questions.length >= 3) return false;
    const now = new Date();
    const timeLabel = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    setQuestions((prev) => [
      ...prev,
      {
        id: `q-${Date.now()}`,
        text: trimmed,
        answered: false,
        createdAt: timeLabel,
      },
    ]);
    showToast('Question pinned for Dr. Meera Nair');
    return true;
  };

  const removeQuestion = (id: string) => {
    setQuestions((prev) => prev.filter((q) => q.id !== id));
    showToast('Pinned question removed');
  };

  const toggleQuestionAnswered = (id: string) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, answered: !q.answered } : q))
    );
  };

  const updateHandover = (note: Omit<HandoverNote, 'id' | 'timestamp'>) => {
    const timeLabel = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    setHandover({
      id: `handover-${Date.now()}`,
      ...note,
      timestamp: timeLabel,
    });
    setHasUnreadUpdates(true);
    showToast('Caregiver handover note saved');
  };

  const toggleSlippersReminder = () => {
    setSlippersReminderDone((prev) => {
      const next = !prev;
      showToast(next ? 'Gentle reminder marked ready' : 'Gentle reminder reopened');
      return next;
    });
  };

  const markUpdatesRead = () => {
    setHasUnreadUpdates(false);
  };

  const toggleDarkMode = () => {
    setDarkMode((prev) => !prev);
  };

  const resetDemoData = () => {
    setTasks(INITIAL_CARE_TASKS);
    setVisits(UPCOMING_VISITS);
    setQuestions(INITIAL_QUESTIONS);
    setHandover(INITIAL_HANDOVER);
    setSlippersReminderDone(false);
    setHasUnreadUpdates(true);
    showToast('Daily care plan reset to morning schedule');
  };

  return (
    <CareContext.Provider
      value={{
        activeTab,
        setActiveTab,
        tasks,
        visits,
        toggleTaskStatus,
        setTaskStatus,
        completedCount,
        totalCount,
        progressPercent,
        questions,
        addQuestion,
        removeQuestion,
        toggleQuestionAnswered,
        handover,
        updateHandover,
        slippersReminderDone,
        toggleSlippersReminder,
        hasUnreadUpdates,
        markUpdatesRead,
        darkMode,
        toggleDarkMode,
        toastMessage,
        showToast,
        resetDemoData,
      }}
    >
      {children}
    </CareContext.Provider>
  );
}

export function useCare() {
  const ctx = useContext(CareContext);
  if (!ctx) {
    throw new Error('useCare must be used inside CareProvider');
  }
  return ctx;
}
