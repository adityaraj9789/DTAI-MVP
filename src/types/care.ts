export type NavTab = 'home' | 'care-plan' | 'updates' | 'discharge' | 'campus' | 'settings';

export type TaskStatus = 'completed' | 'in-progress' | 'upcoming';

export type TaskCategory = 'medication' | 'nursing' | 'meals' | 'tests' | 'physio';

export interface CareTask {
  id: string;
  title: string;
  time: string;
  subtitle: string;
  location?: string;
  status: TaskStatus;
  category: TaskCategory;
  icon: string;
  tone: 'secondary' | 'yellow' | 'sky' | 'lavender' | 'peach';
}

export interface DoctorQuestion {
  id: string;
  text: string;
  answered: boolean;
  createdAt: string;
}

export interface HandoverNote {
  id: string;
  shift: 'Morning Shift' | 'Afternoon Shift' | 'Night Shift';
  fromStaff: string;
  toStaff: string;
  summary: string;
  timestamp: string;
}

export interface CampusFacility {
  id: string;
  name: string;
  floor: string;
  wing: string;
  hours: string;
  category: 'diagnostics' | 'amenities' | 'care';
  icon: string;
  note: string;
}

export interface CareTeamMember {
  id: string;
  name: string;
  role: string;
  department: string;
  availability: string;
  icon: string;
  tone: 'sky' | 'peach' | 'lavender';
}
