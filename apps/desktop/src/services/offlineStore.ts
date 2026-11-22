import { LocalDraft, SyncQueueItem } from '@cityfix/types';

// Check if running inside native Tauri runtime
const isTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

export async function getLocalDrafts(): Promise<LocalDraft[]> {
  if (isTauri) {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      return await invoke<LocalDraft[]>('get_offline_drafts');
    } catch (e) {
      console.warn('Tauri invoke error, falling back to local storage', e);
    }
  }

  // Fallback to localStorage
  const raw = localStorage.getItem('cityfix_offline_drafts');
  if (!raw) {
    return [
      {
        id: 'draft-101',
        title: 'Draft: Clogged storm drain on Ring Road service line',
        description: 'Water ponding near bus stand during light rain. Need suction tanker.',
        category: 'drainage',
        severity: 'high',
        location: {
          lat: 28.5677,
          lng: 77.2433,
          address: 'Ring Road Bus Stop 3',
          ward: 'Ward 104',
        },
        local_image_paths: [],
        created_at: new Date(Date.now() - 3600 * 1000).toISOString(),
        updated_at: new Date(Date.now() - 3600 * 1000).toISOString(),
        sync_status: 'draft',
      },
    ];
  }
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export async function saveLocalDraft(draft: LocalDraft): Promise<boolean> {
  if (isTauri) {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      await invoke('save_offline_draft', {
        draft: {
          id: draft.id,
          title: draft.title,
          description: draft.description,
          category: draft.category,
          severity: draft.severity,
          address: draft.location.address,
          ward: draft.location.ward,
          lat: draft.location.lat,
          lng: draft.location.lng,
          created_at: draft.created_at,
          sync_status: draft.sync_status,
        },
      });
      return true;
    } catch (e) {
      console.warn('Tauri invoke error, saving to local storage', e);
    }
  }

  const existing = await getLocalDrafts();
  const index = existing.findIndex(d => d.id === draft.id);
  if (index >= 0) {
    existing[index] = draft;
  } else {
    existing.unshift(draft);
  }
  localStorage.setItem('cityfix_offline_drafts', JSON.stringify(existing));
  return true;
}

export async function deleteLocalDraft(id: string): Promise<boolean> {
  if (isTauri) {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      await invoke('delete_offline_draft', { id });
      return true;
    } catch (e) {
      console.warn('Tauri invoke error', e);
    }
  }

  const existing = await getLocalDrafts();
  const filtered = existing.filter(d => d.id !== id);
  localStorage.setItem('cityfix_offline_drafts', JSON.stringify(filtered));
  return true;
}
