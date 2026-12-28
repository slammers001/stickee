// PostHog analytics utility
declare global {
  interface Window {
    posthog: any;
  }
}

export const analytics = {
  // Track custom events
  track: (eventName: string, properties?: Record<string, any>) => {
    if (typeof window !== 'undefined' && window.posthog) {
      window.posthog.capture(eventName, properties);
    }
  },

  // Identify users
  identify: (userId: string, traits?: Record<string, any>) => {
    if (typeof window !== 'undefined' && window.posthog) {
      window.posthog.identify(userId, traits);
    }
  },

  // Track page views
  page: (pageName?: string, properties?: Record<string, any>) => {
    if (typeof window !== 'undefined' && window.posthog) {
      window.posthog.capture('$pageview', {
        ...(pageName && { page_name: pageName }),
        ...properties
      });
    }
  },

  // Reset user identification
  reset: () => {
    if (typeof window !== 'undefined' && window.posthog) {
      window.posthog.reset();
    }
  },

  // Check if PostHog is available
  isReady: () => {
    return typeof window !== 'undefined' && !!window.posthog;
  },

  // Get current user distinct ID
  getDistinctId: () => {
    if (typeof window !== 'undefined' && window.posthog) {
      return window.posthog.get_distinct_id();
    }
    return null;
  },

  // Alias user ID (useful for cross-subdomain tracking)
  alias: (aliasId: string, previousId?: string) => {
    if (typeof window !== 'undefined' && window.posthog) {
      window.posthog.alias(aliasId, previousId);
    }
  },

  // Show PostHog conversations widget
  showConversations: () => {
    if (typeof window !== 'undefined' && window.posthog?.conversations) {
      window.posthog.conversations.show();
    }
  },

  // Hide PostHog conversations widget
  hideConversations: () => {
    if (typeof window !== 'undefined' && window.posthog?.conversations) {
      window.posthog.conversations.hide();
    }
  }
};

// Common event names for the app
export const AnalyticsEvents = {
  NOTE_CREATED: 'note_created',
  NOTE_UPDATED: 'note_updated',
  NOTE_DELETED: 'note_deleted',
  NOTE_PINNED: 'note_pinned',
  NOTE_UNPINNED: 'note_unpinned',
  NOTE_COPIED: 'note_copied',
  SEARCH_PERFORMED: 'search_performed',
  VIEW_MODE_CHANGED: 'view_mode_changed',
  SETTINGS_OPENED: 'settings_opened',
  TERMS_AGREED: 'terms_agreed',
  STICKY_NOTE_CREATED: 'sticky_note_created',
  CHECKLIST_ITEM_ADDED: 'checklist_item_added',
  CHECKLIST_ITEM_COMPLETED: 'checklist_item_completed',
  REMINDER_SET: 'reminder_set',
  REMINDER_FIRED: 'reminder_fired',
  REMINDER_COMPLETED: 'reminder_completed',
  REMINDER_DISMISSED: 'reminder_dismissed',
  REMINDER_SNOOZED: 'reminder_snoozed',
  REMINDER_CLEARED: 'reminder_cleared',
  TOUR_STARTED: 'tour_started',
  TOUR_STEP_VIEWED: 'tour_step_viewed',
  TOUR_COMPLETED: 'tour_completed',
  TOUR_SKIPPED: 'tour_skipped'
} as const;
