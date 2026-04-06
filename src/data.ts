import { NavItem } from './types';

export const NAV_ITEMS: NavItem[] = [
  { id: 'salary', label: 'מחשבון שכר', shortLabel: 'שכר', icon: '₪', path: '/', accent: '#f0a500' },
  { id: 'refund', label: 'החזר מס', shortLabel: 'החזר', icon: '↺', path: '/refund', accent: '#22c55e' },
  { id: 'annual', label: 'דשבורד שנתי', shortLabel: 'שנתי', icon: '▦', path: '/annual', accent: '#00d4aa' },
  { id: 'payout', label: 'פנסיה חודשית', shortLabel: 'קצבה', icon: '◔', path: '/payout', accent: '#f0a500' },
  { id: 'projection', label: 'צבירת פנסיה', shortLabel: 'צבירה', icon: '◢', path: '/projection', accent: '#22c55e' },
  { id: 'fees', label: 'עלויות ניהול', shortLabel: 'עמלות', icon: '◎', path: '/fees', accent: '#ef4444' },
  { id: 'benefits', label: 'הטבות מס', shortLabel: 'הטבות', icon: '★', path: '/benefits', accent: '#00d4aa' },
];
