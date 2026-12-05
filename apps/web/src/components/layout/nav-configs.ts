import { NavItem } from './dashboard-shell';

export const CANDIDATE_NAV: NavItem[] = [
  { href: '/candidate', label: 'Dashboard' },
  { href: '/candidate/profile', label: 'My Profile' },
  { href: '/candidate/skills', label: 'Skills & Qualifications' },
  { href: '/candidate/portfolio', label: 'Portfolio' },
  { href: '/candidate/applications', label: 'My Applications' },
  { href: '/candidate/saved', label: 'Saved Opportunities' },
  { href: '/candidate/engagements', label: 'My Engagements' },
  { href: '/candidate/notifications', label: 'Notifications' },
  { href: '/candidate/settings', label: 'Settings' },
];

export const EMPLOYER_NAV: NavItem[] = [
  { href: '/employer', label: 'Dashboard' },
  { href: '/employer/organisation', label: 'Organisation Profile' },
  { href: '/employer/opportunities/new', label: 'Create Opportunity' },
  { href: '/employer/opportunities', label: 'Manage Opportunities' },
  { href: '/employer/applications', label: 'Applications' },
  { href: '/employer/shortlist', label: 'Shortlist' },
  { href: '/employer/engagements', label: 'Engagements' },
  { href: '/employer/technical-services', label: 'Technical Services' },
  { href: '/employer/notifications', label: 'Notifications' },
  { href: '/employer/settings', label: 'Settings' },
];

export const TRAINING_PROVIDER_NAV: NavItem[] = [
  { href: '/training-provider', label: 'Provider Dashboard' },
  { href: '/training-provider/notifications', label: 'Notifications' },
];

export const SERVICE_PROVIDER_NAV: NavItem[] = [
  { href: '/services', label: 'Service Requests' },
  { href: '/services/notifications', label: 'Notifications' },
];

export const ADMIN_NAV: NavItem[] = [
  { href: '/admin', label: 'Overview' },
  { href: '/admin/users', label: 'Users' },
  { href: '/admin/verifications', label: 'Org Verifications' },
  { href: '/admin/qualifications', label: 'Qualifications' },
  { href: '/admin/opportunities', label: 'Opportunities' },
  { href: '/admin/reports', label: 'Reports & Disputes' },
  { href: '/admin/categories', label: 'Categories & Skills' },
  { href: '/admin/knowledge-hub', label: 'Knowledge Hub CMS' },
  { href: '/admin/audit-logs', label: 'Audit Logs' },
];

