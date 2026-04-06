export type Gender = 'male' | 'female';
export type MaritalStatus = 'single' | 'married' | 'single-parent';
export type DegreeLevel = 'none' | 'bachelor' | 'master';

export type NavItem = {
  id: string;
  label: string;
  shortLabel: string;
  icon: string;
  path: string;
  accent: string;
};
