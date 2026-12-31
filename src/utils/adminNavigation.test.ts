import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADMIN_WORKSPACES,
  SITE_EDITOR_GROUPS,
  getDefaultTabForWorkspace,
  getSiteEditorGroupForSection,
  getWorkspaceForTab,
  type AdminTabId,
  type SiteEditorSectionId,
} from './adminNavigation';

test('ADMIN_WORKSPACES consolidates all 10 admin tabs into exactly 4 top-level workspaces', () => {
  assert.equal(ADMIN_WORKSPACES.length, 4);

  const allTabs: AdminTabId[] = [
    'bookings',
    'calendar',
    'tasks',
    'customers',
    'services',
    'blog',
    'site',
    'analytics',
    'snippets',
    'import',
  ];

  const mappedTabs = new Set<AdminTabId>();
  for (const workspace of ADMIN_WORKSPACES) {
    assert.ok(workspace.subTabs.length <= 4, `Workspace ${workspace.id} should stay compact (<= 4 sub-tabs)`);
    mappedTabs.add(workspace.defaultTab);
    for (const sub of workspace.subTabs) {
      mappedTabs.add(sub.id);
    }
  }

  for (const tab of allTabs) {
    assert.ok(mappedTabs.has(tab), `Expected tab "${tab}" to be reachable from ADMIN_WORKSPACES`);
  }
});

test('getWorkspaceForTab and getDefaultTabForWorkspace map deterministically', () => {
  assert.equal(getWorkspaceForTab('bookings').id, 'dispatch');
  assert.equal(getWorkspaceForTab('calendar').id, 'dispatch');
  assert.equal(getWorkspaceForTab('tasks').id, 'dispatch');
  assert.equal(getWorkspaceForTab('customers').id, 'customers');
  assert.equal(getWorkspaceForTab('services').id, 'catalog');
  assert.equal(getWorkspaceForTab('blog').id, 'catalog');
  assert.equal(getWorkspaceForTab('site').id, 'settings');
  assert.equal(getWorkspaceForTab('analytics').id, 'settings');
  assert.equal(getWorkspaceForTab('snippets').id, 'settings');
  assert.equal(getWorkspaceForTab('import').id, 'settings');

  assert.equal(getDefaultTabForWorkspace('dispatch'), 'bookings');
  assert.equal(getDefaultTabForWorkspace('customers'), 'customers');
  assert.equal(getDefaultTabForWorkspace('catalog'), 'services');
  assert.equal(getDefaultTabForWorkspace('settings'), 'site');
});

test('SITE_EDITOR_GROUPS consolidates all 10 site editor sections into 4 clean menus', () => {
  assert.equal(SITE_EDITOR_GROUPS.length, 4);

  const allSections: SiteEditorSectionId[] = [
    'global',
    'theme',
    'typography',
    'availability',
    'home',
    'pricing',
    'reviews',
    'booking',
    'policies',
    'assistant',
  ];

  for (const section of allSections) {
    const group = getSiteEditorGroupForSection(section);
    assert.ok(
      group.sections.some((item) => item.id === section),
      `Section "${section}" should belong to a site editor group`,
    );
  }

  assert.equal(getSiteEditorGroupForSection('theme').id, 'design');
  assert.equal(getSiteEditorGroupForSection('typography').id, 'design');
  assert.equal(getSiteEditorGroupForSection('availability').id, 'schedule');
  assert.equal(getSiteEditorGroupForSection('booking').id, 'pages');
  assert.equal(getSiteEditorGroupForSection('assistant').id, 'assistant');
});
