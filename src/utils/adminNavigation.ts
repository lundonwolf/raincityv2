export type AdminWorkspaceId = 'dispatch' | 'customers' | 'catalog' | 'settings';

export type AdminTabId =
  | 'bookings'
  | 'calendar'
  | 'tasks'
  | 'customers'
  | 'services'
  | 'blog'
  | 'site'
  | 'analytics'
  | 'snippets'
  | 'import';

export interface AdminSubTabMeta {
  id: AdminTabId;
  label: string;
}

export interface AdminWorkspaceMeta {
  id: AdminWorkspaceId;
  label: string;
  description: string;
  defaultTab: AdminTabId;
  subTabs: readonly AdminSubTabMeta[];
}

export const ADMIN_WORKSPACES: readonly AdminWorkspaceMeta[] = [
  {
    id: 'dispatch',
    label: 'Bookings',
    description: 'Manage mobile repair appointments, calendar slots, and daily tasks.',
    defaultTab: 'bookings',
    subTabs: [
      { id: 'bookings', label: 'Queue' },
      { id: 'calendar', label: 'Calendar' },
      { id: 'tasks', label: 'Tasks' },
    ],
  },
  {
    id: 'customers',
    label: 'Customers',
    description: 'Saved rider profiles, scooter models, and contact history.',
    defaultTab: 'customers',
    subTabs: [],
  },
  {
    id: 'catalog',
    label: 'Services & Blog',
    description: 'Live repair pricing packages, blog posts, error codes, and P-settings.',
    defaultTab: 'services',
    subTabs: [
      { id: 'services', label: 'Service Pricing' },
      { id: 'blog', label: 'Blog & Guides' },
    ],
  },
  {
    id: 'settings',
    label: 'Site & Tools',
    description: 'Website design, schedule rules, analytics, SEO snippets, and imports.',
    defaultTab: 'site',
    subTabs: [
      { id: 'site', label: 'Website & Theme' },
      { id: 'analytics', label: 'Analytics' },
      { id: 'snippets', label: 'SEO & Snippets' },
      { id: 'import', label: 'Import Data' },
    ],
  },
] as const;

export function getWorkspaceForTab(tab: AdminTabId): AdminWorkspaceMeta {
  const match = ADMIN_WORKSPACES.find(
    (workspace) =>
      workspace.defaultTab === tab || workspace.subTabs.some((subTab) => subTab.id === tab),
  );
  return match ?? ADMIN_WORKSPACES[0];
}

export function getDefaultTabForWorkspace(workspaceId: AdminWorkspaceId): AdminTabId {
  const match = ADMIN_WORKSPACES.find((workspace) => workspace.id === workspaceId);
  return match?.defaultTab ?? 'bookings';
}

export type SiteEditorGroupId = 'design' | 'schedule' | 'pages' | 'assistant';

export type SiteEditorSectionId =
  | 'global'
  | 'theme'
  | 'typography'
  | 'availability'
  | 'home'
  | 'pricing'
  | 'reviews'
  | 'booking'
  | 'policies'
  | 'assistant';

export interface SiteEditorGroupMeta {
  id: SiteEditorGroupId;
  label: string;
  defaultSection: SiteEditorSectionId;
  sections: readonly { id: SiteEditorSectionId; label: string }[];
}

export const SITE_EDITOR_GROUPS: readonly SiteEditorGroupMeta[] = [
  {
    id: 'design',
    label: 'Design',
    defaultSection: 'theme',
    sections: [
      { id: 'theme', label: 'Theme & Layout' },
      { id: 'typography', label: 'Fonts & Typography' },
    ],
  },
  {
    id: 'schedule',
    label: 'Schedule & Slots',
    defaultSection: 'availability',
    sections: [{ id: 'availability', label: 'Schedule & Slots' }],
  },
  {
    id: 'pages',
    label: 'Pages & Copy',
    defaultSection: 'global',
    sections: [
      { id: 'global', label: 'Brand & Contact' },
      { id: 'home', label: 'Home Page' },
      { id: 'booking', label: 'Booking Page' },
      { id: 'pricing', label: 'Pricing Lists' },
      { id: 'reviews', label: 'Reviews & Brands' },
      { id: 'policies', label: 'Policies' },
    ],
  },
  {
    id: 'assistant',
    label: 'AI Assistant',
    defaultSection: 'assistant',
    sections: [{ id: 'assistant', label: 'AI Assistant' }],
  },
] as const;

export function getSiteEditorGroupForSection(section: SiteEditorSectionId): SiteEditorGroupMeta {
  const match = SITE_EDITOR_GROUPS.find((group) =>
    group.sections.some((item) => item.id === section),
  );
  return match ?? SITE_EDITOR_GROUPS[0];
}
