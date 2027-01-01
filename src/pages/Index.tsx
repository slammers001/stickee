import { useState, useEffect, Suspense } from "react";
import {
  IconAlertCircle,
  IconCheckbox,
  IconMenu2,
  IconPlus,
  IconSettings,
  IconTrash,
  IconX,
} from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { 
  getNotes as fetchNotes, 
  createNote as createNoteService, 
  updateNote as updateNoteService, 
  deleteNote as deleteNoteService,
  updateNotePinStatus as updateNotePinStatusService,
  updateNoteStatus as updateNoteStatusService
} from "@/services/notesService";
import { archiveNote } from "@/services/archiveService";
import { ensureUserExists, updateUserVersion } from "@/services/userService";
import { getReactionsForNote } from "@/services/emojiReactionService";
import { soundEffects } from "@/utils/soundEffects";
import type { ReactionSummary } from "@/types/emojiReaction";
import { TermsPopup } from "@/components/TermsPopup";
import { applyAppFont, getCssFontFamily } from "@/utils/fonts";
import { IssueReportButton } from "@/components/IssueReportButton";
import { IssueReportDialog } from "@/components/IssueReportDialog";
import { SearchBar } from "@/components/SearchBar";
import { ChangelogPage } from "@/components/ChangelogPage";
import { StickyNote } from "@/components/StickyNote";
import { AddNoteDialog } from "@/components/AddNoteDialog";
import { MassDeleteDialog } from "@/components/MassDeleteDialog";
import { useChecklist } from "@/hooks/useChecklist";
import { cn } from "@/lib/utils";
import type { Note } from "@/types/note";
import type { StickyNoteStatus } from "@/types/note";
import { analytics, AnalyticsEvents } from "@/utils/analytics";
import { NoteDetailDialog } from "@/components/NoteDetailDialog";
import { StickelistPanel } from "@/components/StickelistPanel";
import { StickyNoteWindow } from "@/components/StickyNoteWindow";
import { SettingsPanel } from "@/components/SettingsPanel";
import { ArchivedNotesPanel } from "@/components/ArchivedNotesPanel";
import { TrashedNotesPanel } from "@/components/TrashedNotesPanel";
import { AppSidebar, type SidebarTab } from "@/components/AppSidebar";
import { KanbanBoard } from "@/components/KanbanBoard";
import { TemplatesPanel, type NoteTemplate } from "@/components/TemplatesPanel";
import { RemindersPanel } from "@/components/RemindersPanel";
import type { ReminderFormValues } from "@/components/ReminderFormDialog";
import { useReminders } from "@/hooks/useReminders";
import { useReminderScheduler } from "@/hooks/useReminderScheduler";
import { requestNotificationPermission } from "@/utils/notifications";
import type { ReminderDraft } from "@/components/AddNoteDialog";
import type { ReminderRepeat } from "@/types/note";
import type { ReminderItem } from "@/services/reminderService";
import {
  getAllAttachments as fetchAttachments,
  uploadAttachments,
  deleteAttachment as deleteAttachmentService,
} from "@/services/attachmentsService";
import { AttachmentsPanel } from "@/components/AttachmentsPanel";
import type { NoteAttachment } from "@/types/attachment";
import { AppTour } from "@/components/AppTour";
import { useTour } from "@/hooks/useTour";
import { TOUR_STEPS, type TourCloseReason } from "@/lib/tour";

// Using the Note interface from types/note.ts

// The PostHog product tour's first step anchors to this id, so exactly one
// "new note" control must carry it on every signed-in screen.
const NEW_NOTE_TOUR_TARGET_ID = "stickee-big-icon";

export default function Index() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [filteredNotes, setFilteredNotes] = useState<Note[]>([]);
  const [selectedNotes, setSelectedNotes] = useState<Set<string>>(new Set());
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [stickyNoteWindowOpen, setStickyNoteWindowOpen] = useState(false);
  const [termsAgreed, setTermsAgreed] = useState(() => {
    return localStorage.getItem("stickee-terms-agreed") === "true";
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);

  const [changelogEntries, setChangelogEntries] = useState<Array<{version: string, title: string, description: string, type: string}>>([]);

  const pinnedNotes = filteredNotes.filter(note => note.pinned);
  const unpinnedNotes = filteredNotes.filter(note => !note.pinned);
  const [currentFont, setCurrentFont] = useState(
    () => localStorage.getItem("stickee-font-family") || "onest"
  );
  const [issueDialogOpen, setIssueDialogOpen] = useState(false);
  const [showTermsDialog, setShowTermsDialog] = useState(false);
  const [noteReactions, setNoteReactions] = useState<Record<string, ReactionSummary[]>>({});
  const [attachments, setAttachments] = useState<NoteAttachment[]>([]);
  const [attachmentsLoading, setAttachmentsLoading] = useState(true);
  const [showMassDeleteDialog, setShowMassDeleteDialog] = useState(false);
  const [activeTab, setActiveTab] = useState<SidebarTab>("notes");
  const [focusedReminderId, setFocusedReminderId] = useState<string | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.innerWidth < 768;
  });

  // Guided tour: opens by itself the first time a user is on the app shell
  // (after agreeing to the terms) and can be replayed from the sidebar or Settings.
  const tour = useTour({
    ready: !loading && termsAgreed,
    totalSteps: TOUR_STEPS.length,
  });

  const handleTourClose = (reason: TourCloseReason) => {
    tour.close(reason);
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setSidebarCollapsed(true);
    }
  };

  const tourStep = tour.open ? TOUR_STEPS[tour.stepIndex] : undefined;
  const tourShowsSidebarItem = !!tourStep?.target?.startsWith('[data-tour="nav-');

  // Each tour step decides which tab should be visible behind it. On phones the
  // sidebar is a drawer, so it only slides in for the steps that point at it.
  useEffect(() => {
    if (!tourStep) return;
    setActiveTab(tourStep.tab);
    setFocusedReminderId(null);
    setSelectedNotes(new Set());
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setSidebarCollapsed(!tourShowsSidebarItem);
    }
  }, [tourStep, tourShowsSidebarItem]);

  // The app's phone stylesheet hides text inside every button; while the tour
  // is pointing at the drawer, let its labels show so there is something to see.
  useEffect(() => {
    const showLabels = tourShowsSidebarItem;
    document.body.classList.toggle("tour-sidebar-open", showLabels);
    return () => document.body.classList.remove("tour-sidebar-open");
  }, [tourShowsSidebarItem]);
  
  // Checklist state and handlers
  const {
    items: checklistItems,
    isLoading: checklistLoading,
    addItem: addChecklistItem,
    toggleItem: toggleChecklistItem,
    updateItem: updateChecklistItem,
    deleteItem: deleteChecklistItem,
  } = useChecklist();

  // Reminders
  const {
    reminders,
    remindersByNoteId,
    dueCount,
    loading: remindersLoading,
    refresh: refreshReminders,
    saveReminder,
    clearNoteReminder,
    addReminder,
    editReminder,
    removeReminder,
    snooze: snoozeReminder,
    complete: completeReminder,
    dismiss: dismissReminder,
  } = useReminders();

  // Fire reminders that come due while the app is open
  useReminderScheduler({
    onFired: () => {
      refreshReminders();
    },
  });

  // Check for terms agreement on mount and storage changes
  useEffect(() => {
    const checkTermsAgreement = () => {
      const agreed = localStorage.getItem("stickee-terms-agreed") === "true";
      setTermsAgreed(agreed);
    };

    checkTermsAgreement();

    // Listen for storage changes
    const handleStorageChange = () => {
      checkTermsAgreement();
    };

    window.addEventListener('storage', handleStorageChange);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  // Apply saved font preference immediately on page load
  useEffect(() => {
    const applyFontFamily = (font: string) => {
      applyAppFont(font);
    };

    // Load and apply the most recently saved fonts, falling back to the app default (Onest)
    const savedFont = localStorage.getItem("stickee-font-family") || "onest";
    const savedTitleFont = localStorage.getItem("stickee-title-font");
    
    if (savedFont) {
      applyFontFamily(savedFont);
    }
    
    // Apply title font
    if (savedTitleFont) {
      const root = document.documentElement;
      let titleFontValue = '';
      
      switch (savedTitleFont) {
        case "arbutus":
          titleFontValue = 'Arbutus, serif';
          break;
        case "agbalumo":
          titleFontValue = 'Agbalumo, display';
          break;
        case "walter-turncoat":
          titleFontValue = '"Walter Turncoat", cursive';
          break;
        case "yatra-one":
          titleFontValue = '"Yatra One", cursive';
          break;
      }
      
      // Load Google Font if needed
      if (savedTitleFont !== "arbutus") {
        const fontName = savedTitleFont.replace(/-/g, '+');
        const existingLink = document.querySelector(`link[href*="${fontName}"]`);
        
        if (!existingLink) {
          const link = document.createElement('link');
          link.href = `https://fonts.googleapis.com/css2?family=${fontName}&display=swap`;
          link.rel = 'stylesheet';
          document.head.appendChild(link);
        }
      }
      
      root.style.setProperty('--font-family-title', titleFontValue);
    }
  }, []);

  // Handle terms agreement
  const handleTermsAgree = () => {
    setTermsAgreed(true);
    localStorage.setItem("stickee-terms-agreed", "true");
    
    // Track terms agreement event
    analytics.track(AnalyticsEvents.TERMS_AGREED, {
      source: 'terms_popup'
    });
  };

  // Handle showing terms dialog
  const handleShowTermsDialog = (show: boolean) => {
    setShowTermsDialog(show);
  };

  // Keyboard shortcut for new note - optimized for INP
  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;
    
    const handleKeyDown = (e: KeyboardEvent) => {
      // Check if terms are agreed
      if (!termsAgreed) return;
      
      // Debounce rapid key presses to improve INP
      if (timeoutId) return;
      
      // Only trigger 'n' key if no input fields are focused and no dialogs are open
      if (
        e.key === 'n' && 
        !e.ctrlKey && 
        !e.metaKey && 
        !e.altKey &&
        !dialogOpen &&
        !detailDialogOpen &&
        !stickyNoteWindowOpen &&
        !tour.open &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        setDialogOpen(true);
        timeoutId = setTimeout(() => { timeoutId = undefined as any; }, 100);
        return;
      }
      
      // Sticky note window shortcut - Alt+P keys
      if (
        e.key.toLowerCase() === 'p' && 
        e.altKey &&
        !e.ctrlKey && 
        !e.metaKey &&
        !dialogOpen &&
        !detailDialogOpen &&
        !stickyNoteWindowOpen &&
        !tour.open
      ) {
        e.preventDefault();
        setStickyNoteWindowOpen(true);
        timeoutId = setTimeout(() => { timeoutId = undefined as any; }, 100);
      }
    };

    // Use passive listener for better performance
    document.addEventListener('keydown', handleKeyDown, { passive: false });
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [dialogOpen, detailDialogOpen, stickyNoteWindowOpen, termsAgreed, tour.open]);

  // Load reactions for all notes
  const loadReactions = async (notesToLoad: Note[]) => {
    if (notesToLoad.length === 0) return;
    
    try {
      const reactionPromises = notesToLoad.map(async (note) => {
        try {
          const reactions = await getReactionsForNote(note.id);
          return { noteId: note.id, reactions };
        } catch (error) {
          console.error('Error loading reactions for note:', error);
          return { noteId: note.id, reactions: [] };
        }
      });

      const reactionResults = await Promise.all(reactionPromises);
      
      const reactionsMap: Record<string, ReactionSummary[]> = {};
      reactionResults.forEach(({ noteId, reactions }) => {
        reactionsMap[noteId] = reactions;
      });
      
      setNoteReactions(prev => ({
        ...prev,
        ...reactionsMap
      }));
    } catch (error) {
      console.error('Error in loadReactions:', error);
    }
  };

  const handleReactionUpdate = (noteId: string, reactions: ReactionSummary[]) => {
    setNoteReactions(prev => ({
      ...prev,
      [noteId]: reactions
    }));
  };

  // Load notes function
  const loadNotes = async () => {
    try {
      setLoading(true);
      // Ensure user exists and update version
      await ensureUserExists();
      await updateUserVersion();
      
      const loadedNotes = await fetchNotes();
      setNotes(loadedNotes);
      setFilteredNotes(loadedNotes);
      
      // Load reactions after notes are loaded
      await loadReactions(loadedNotes);
    } catch (error) {
      console.error('Error loading notes:', error);
      toast.error('Failed to load notes');
    } finally {
      setLoading(false);
    }
  };

  const loadAttachments = async () => {
    try {
      setAttachmentsLoading(true);
      setAttachments(await fetchAttachments());
    } catch (error) {
      console.error('Error loading attachments:', error);
    } finally {
      setAttachmentsLoading(false);
    }
  };

  // Load notes on component mount
  useEffect(() => {
    loadNotes();
    loadAttachments();
  }, []);

  useEffect(() => {
    if (activeTab === "attachments") {
      loadAttachments();
    }
  }, [activeTab]);

  // Load changelog entries
  useEffect(() => {
    const loadChangelog = async () => {
      try {
        const response = await fetch('/changelog.json');
        const entries = await response.json();

        setChangelogEntries(entries.map((entry: any) => ({
          version: entry.version,
          title: entry.title,
          description: entry.description,
          type: entry.type || 'feature',
          date: entry.date
        })));
      } catch (error) {
        console.error('Error fetching changelog:', error);
      }
    };

    loadChangelog();
  }, []);

  // Filter notes based on search query
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredNotes(notes);
      return;
    }

    const query = searchQuery.toLowerCase();
    const filtered = notes.filter(note => 
      note.content.toLowerCase().includes(query) ||
      note.status.toLowerCase().includes(query) ||
      (note.title && note.title.toLowerCase().includes(query))
    );
    setFilteredNotes(filtered);
  }, [searchQuery, notes]);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    
    // Track search events
    if (query.trim()) {
      analytics.track(AnalyticsEvents.SEARCH_PERFORMED, {
        query_length: query.length,
        query_type: 'text_search'
      });
    }
  };

  const addNote = async (
    title: string,
    content: string,
    status: StickyNoteStatus,
    color: string,
    reminder?: ReminderDraft,
    files: File[] = []
  ) => {
    try {
      // Ask for notification permission while we are still in the click handler
      if (reminder?.remindAt) {
        requestNotificationPermission();
      }

      // Play new note sound immediately
      soundEffects.playNewNoteSound();
      
      // Create a temporary note for immediate UI feedback
      const tempId = `temp-${Date.now()}-${Math.random()}`;
      const tempNote: Note = {
        id: tempId,
        title: title || undefined,
        content,
        color,
        status,
        pinned: false,
        lastUpdated: Date.now(),
        created_at: new Date().toISOString(),
        user_id: '', // Will be filled by the actual response
        isTemp: true // Mark as temporary
      };
      
      // Add to UI immediately
      setNotes(prevNotes => [tempNote, ...prevNotes]);
      setFilteredNotes(prevNotes => [tempNote, ...prevNotes]);
      setDialogOpen(false);
      
      // Create the actual note in the background
      const newNote = await createNoteService({
        title: title || undefined,
        content,
        color,
        status,
        pinned: false,
        lastUpdated: Date.now()
      });
      
      // Replace the temporary note with the real one
      setNotes(prevNotes => 
        prevNotes.map(note => 
          note.id === tempId ? { ...newNote, isTemp: false } : note
        )
      );
      setFilteredNotes(prevNotes => 
        prevNotes.map(note => 
          note.id === tempId ? { ...newNote, isTemp: false } : note
        )
      );
      
      // Load reactions for the new note
      await loadReactions([newNote]);

      if (files.length > 0) {
        try {
          const uploaded = await uploadAttachments(newNote.id, files);
          setAttachments((previous) => [...uploaded, ...previous]);
          analytics.track(AnalyticsEvents.ATTACHMENT_UPLOADED, {
            note_id: newNote.id,
            file_count: uploaded.length,
          });
        } catch (attachmentError) {
          console.error('Error attaching files:', attachmentError);
          toast.error(attachmentError instanceof Error ? attachmentError.message : 'Note saved, but files could not be attached');
        }
      }

      // Attach the reminder, if one was picked in the dialog
      if (reminder?.remindAt) {
        try {
          await saveReminder(newNote.id, reminder.remindAt, reminder.repeat);
          analytics.track(AnalyticsEvents.REMINDER_SET, {
            note_id: newNote.id,
            repeat: reminder.repeat,
          });
        } catch (reminderError) {
          console.error('Error setting reminder:', reminderError);
          toast.error('Note saved, but the reminder could not be set');
        }
      }
      
      // Note added silently - no notification
      
      // Track note creation event
      analytics.track(AnalyticsEvents.NOTE_CREATED, {
        note_id: newNote.id,
        color: color,
        status: status,
        has_title: !!title,
        content_length: content.length
      });
      return true;
    } catch (error) {
      console.error('Error in addNote:', {
        error,
        content,
        status,
        color,
        timestamp: new Date().toISOString()
      });
      return false;
    }
  };

  const updateNote = async (
    id: string,
    title: string,
    content: string,
    status: StickyNoteStatus,
    color: string,
    files: File[] = []
  ) => {
    try {
      const updatedNote = await updateNoteService(id, { 
        title: title || undefined,
        content, 
        status, 
        color
      });
      
      if (updatedNote) {
        setNotes(prevNotes => 
          prevNotes.map(note => 
            note.id === id ? { ...updatedNote } : note
          )
        );
        setFilteredNotes(prevNotes => 
          prevNotes.map(note => 
            note.id === id ? { ...updatedNote } : note
          )
        );
        setDetailDialogOpen(false);
        analytics.track(AnalyticsEvents.NOTE_UPDATED, {
          note_id: id,
          status,
          color,
          has_title: !!title,
          content_length: content.length,
        });
        // Note updated silently - no notification
      }

      if (files.length > 0) {
        try {
          const uploaded = await uploadAttachments(id, files);
          setAttachments((previous) => [...uploaded, ...previous]);
          analytics.track(AnalyticsEvents.ATTACHMENT_UPLOADED, {
            note_id: id,
            file_count: uploaded.length,
          });
        } catch (attachmentError) {
          console.error('Error attaching files:', attachmentError);
          toast.error(attachmentError instanceof Error ? attachmentError.message : 'Note saved, but files could not be attached');
        }
      }
    } catch (error) {
      console.error('Error updating note:', error);
    }
  };

  const togglePin = async (id: string) => {
    try {
      const note = notes.find(n => n.id === id);
      if (!note) return;

      const updatedNote = await updateNotePinStatusService(id, !note.pinned);

      if (updatedNote) {
        setNotes(prevNotes =>
          prevNotes.map(note =>
            note.id === id ? { ...updatedNote } : note
          )
        );
        setFilteredNotes(prevNotes =>
          prevNotes.map(note =>
            note.id === id ? { ...updatedNote } : note
          )
        );
        analytics.track(
          note.pinned ? AnalyticsEvents.NOTE_UNPINNED : AnalyticsEvents.NOTE_PINNED,
          { note_id: id }
        );
      }
    } catch (error) {
      console.error('Error toggling pin:', error);
    }
  };

  const deleteNote = async (id: string) => {
    try {
      await deleteNoteService(id);
      analytics.track(AnalyticsEvents.NOTE_DELETED, {
        note_id: id,
        delete_method: 'single',
        note_count: 1,
      });
      setNotes(prevNotes => prevNotes.filter(note => note.id !== id));
      setFilteredNotes(prevNotes => prevNotes.filter(note => note.id !== id));
      setDetailDialogOpen(false);
      // Note deleted silently - no notification
    } catch (error) {
      console.error('Error deleting note:', error);
    }
  };

  const handleQuickNote = async (content: string, color: string) => {
    if (!termsAgreed) {
      return;
    }
    setStickyNoteWindowOpen(false);
    
    if (content.trim()) {
      try {
        const newNote = await createNoteService({
          content: content.trim(),
          color: color || "yellow",
          status: "To-Do",
          pinned: false,
          lastUpdated: Date.now()
        });
        
        setNotes(prevNotes => [newNote, ...prevNotes]);
        setFilteredNotes(prevNotes => [newNote, ...prevNotes]);
        
        // Load reactions for the new note immediately
        await loadReactions([newNote]);
        
        analytics.track(AnalyticsEvents.STICKY_NOTE_CREATED, {
          note_id: newNote.id,
          color: newNote.color,
          content_length: content.trim().length,
        });
        // Sticky note added silently - no notification
      } catch (error) {
        console.error('Error creating sticky note:', error);
      }
    }
  };

  const handleNoteClick = (note: Note) => {
    if (!termsAgreed) {
      return;
    }
    
    // Only open detail dialog - don't toggle selection
    setSelectedNote(note);
    setDetailDialogOpen(true);
  };

  const handleToggleSelect = (noteId: string) => {
    const newSelectedNotes = new Set(selectedNotes);
    if (newSelectedNotes.has(noteId)) {
      newSelectedNotes.delete(noteId);
    } else {
      newSelectedNotes.add(noteId);
    }
    setSelectedNotes(newSelectedNotes);
  };

  const handleMassDelete = async () => {
    try {
      const notesToDelete = Array.from(selectedNotes);
      await Promise.all(notesToDelete.map(noteId => deleteNoteService(noteId)));
      analytics.track(AnalyticsEvents.NOTE_DELETED, {
        delete_method: 'mass',
        note_count: notesToDelete.length,
      });
      
      setNotes(prevNotes => prevNotes.filter(note => !selectedNotes.has(note.id)));
      setFilteredNotes(prevNotes => prevNotes.filter(note => !selectedNotes.has(note.id)));
      
      // Clear selections
      setSelectedNotes(new Set());
      setShowMassDeleteDialog(false);
      
      // Notes deleted silently - no notification
    } catch (error) {
      console.error('Error mass deleting notes:', error);
    }
  };

  const handleArchive = async (noteId: string) => {
    try {
      // Play archive sound immediately
      soundEffects.playArchiveSound();
      
      // Remove from UI immediately for instant feedback
      setNotes(prevNotes => prevNotes.filter(note => note.id !== noteId));
      setFilteredNotes(prevNotes => prevNotes.filter(note => note.id !== noteId));
      
      // Perform the actual archive operation
      await archiveNote(noteId);
      analytics.track(AnalyticsEvents.NOTE_ARCHIVED, { note_id: noteId });
      
      // Note archived silently - no notification
    } catch (error) {
      console.error('Error archiving note:', error);
      // Re-add the note to the list if there was an error
      await loadNotes();
    }
  };

  const handleStatusChange = async (noteId: string, newStatus: StickyNoteStatus) => {
    const previousStatus = notes.find(n => n.id === noteId)?.status;
    setNotes(prev => prev.map(n => n.id === noteId ? { ...n, status: newStatus } : n));
    setFilteredNotes(prev => prev.map(n => n.id === noteId ? { ...n, status: newStatus } : n));
    try {
      await updateNoteStatusService(noteId, newStatus);
      if (previousStatus !== newStatus) {
        analytics.track(AnalyticsEvents.NOTE_STATUS_CHANGED, {
          note_id: noteId,
          from_status: previousStatus,
          to_status: newStatus,
        });
      }
    } catch (error) {
      console.error('Error updating note status:', error);
      loadNotes();
    }
  };

  const handleSaveReminder = async (noteId: string, remindAt: string | null, repeat: ReminderRepeat) => {
    // Ask for permission while we are still inside the click handler
    const permissionPromise = remindAt
      ? requestNotificationPermission()
      : Promise.resolve<NotificationPermission | 'unsupported'>('granted');

    try {
      if (remindAt) {
        await saveReminder(noteId, remindAt, repeat);
        analytics.track(AnalyticsEvents.REMINDER_SET, {
          note_id: noteId,
          repeat,
        });
        toast.success('Reminder set');

        const permission = await permissionPromise;
        if (permission === 'denied') {
          toast.info('Desktop notifications are blocked - reminders will show inside the app instead');
        }
      } else {
        await clearNoteReminder(noteId);
        analytics.track(AnalyticsEvents.REMINDER_CLEARED, { note_id: noteId });
        toast.success('Reminder removed');
      }
    } catch (error) {
      console.error('Error saving reminder:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to save reminder');
    }
  };

  const handleOpenReminderNote = (noteId: string) => {
    const note = notes.find(n => n.id === noteId);
    if (!note) return;
    setSelectedNote(note);
    setDetailDialogOpen(true);
  };

  const handleTabChange = (tab: SidebarTab) => {
    setActiveTab(tab);
    setFocusedReminderId(null);
    setSelectedNotes(new Set());
  };

  const handleOpenReminder = (reminder: ReminderItem) => {
    setFocusedReminderId(reminder.id);
    setActiveTab("reminders");
  };

  const handleOpenAttachmentNote = (noteId: string) => {
    const note = notes.find(n => n.id === noteId);
    if (!note) return;
    setActiveTab("notes");
    setSelectedNote(note);
    setDetailDialogOpen(true);
  };

  const handleRemoveAttachment = async (attachment: NoteAttachment) => {
    if (!window.confirm(`Remove "${attachment.name}" from this note?`)) return;
    try {
      await deleteAttachmentService(attachment);
      setAttachments(previous => previous.filter(item => item.id !== attachment.id));
      toast.success('Attachment removed');
    } catch (error) {
      console.error('Error removing attachment:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to remove attachment');
    }
  };

  const handleSnoozeReminder = async (reminder: ReminderItem, minutes: number) => {
    try {
      await snoozeReminder(reminder, minutes);
      analytics.track(AnalyticsEvents.REMINDER_SNOOZED, {
        note_id: reminder.noteId,
        minutes,
      });
      toast.success(minutes >= 60 ? `Snoozed for ${minutes / 60} hour(s)` : `Snoozed for ${minutes} minutes`);
    } catch (error) {
      console.error('Error snoozing reminder:', error);
      toast.error('Failed to snooze reminder');
    }
  };

  const handleCompleteReminder = async (reminder: ReminderItem) => {
    try {
      await completeReminder(reminder);
      analytics.track(AnalyticsEvents.REMINDER_COMPLETED, { note_id: reminder.noteId });
      toast.success('Reminder completed');
    } catch (error) {
      console.error('Error completing reminder:', error);
      toast.error('Failed to complete reminder');
    }
  };

  const handleDismissReminder = async (reminder: ReminderItem) => {
    try {
      await dismissReminder(reminder);
      analytics.track(AnalyticsEvents.REMINDER_DISMISSED, { note_id: reminder.noteId });
      toast.success('Reminder dismissed');
    } catch (error) {
      console.error('Error dismissing reminder:', error);
      toast.error('Failed to dismiss reminder');
    }
  };

  const handleRemoveReminder = async (reminder: ReminderItem) => {
    try {
      await removeReminder(reminder);
      analytics.track(AnalyticsEvents.REMINDER_CLEARED, { note_id: reminder.noteId });
      toast.success('Reminder removed');
    } catch (error) {
      console.error('Error removing reminder:', error);
      toast.error('Failed to remove reminder');
      throw error;
    }
  };

  const handleCreateReminder = async ({ title, remindAt, repeat }: ReminderFormValues) => {
    // Ask for permission while we are still inside the click handler
    const permissionPromise = requestNotificationPermission();

    try {
      await addReminder(title, remindAt, repeat);
      analytics.track(AnalyticsEvents.REMINDER_SET, {
        source: 'standalone',
        repeat,
      });
      toast.success('Reminder added');

      const permission = await permissionPromise;
      if (permission === 'denied') {
        toast.info('Desktop notifications are blocked - reminders will show inside the app instead');
      }
    } catch (error) {
      console.error('Error creating reminder:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to create reminder');
      throw error;
    }
  };

  const handleUpdateReminder = async (reminder: ReminderItem, { title, remindAt, repeat }: ReminderFormValues) => {
    try {
      await editReminder(reminder, {
        title: reminder.source === 'standalone' ? title : undefined,
        remindAt,
        repeat,
      });
      analytics.track(AnalyticsEvents.REMINDER_SET, {
        note_id: reminder.noteId,
        source: reminder.source,
        repeat,
      });
      toast.success('Reminder updated');
    } catch (error) {
      console.error('Error updating reminder:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to update reminder');
      throw error;
    }
  };

  const handleAddTemplate = async (template: NoteTemplate) => {
    if (!termsAgreed) {
      toast.error("You must agree to the Terms of Service to create notes");
      return;
    }

    // Return immediately, then add the template as a pre-filled board note.
    setActiveTab("stickeeboard");
    const created = await addNote(template.title, template.content, template.status, template.color);
    if (created) {
      analytics.track(AnalyticsEvents.TEMPLATE_USED, {
        template_id: template.id,
        status: template.status,
      });
    }
    toast.success(`Added "${template.title}" template to your board`);
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  const showEmptyStateIcon = activeTab === "notes" && filteredNotes.length === 0 && !searchQuery;

  const activeNotes = notes.filter(note => !note.archived && !note.deleted_at);
  const visibleAttachments = attachments.filter(attachment =>
    activeNotes.some(note => note.id === attachment.note_id),
  );
  const attachmentNoteTitles = Object.fromEntries(
    activeNotes.map(note => [note.id, note.title || 'Untitled note']),
  );

  return (
    <div className="min-h-screen bg-background flex">
      <AppSidebar
        activeTab={activeTab}
        onTabChange={handleTabChange}
        collapsed={sidebarCollapsed}
        onCollapsedChange={setSidebarCollapsed}
        reminderCount={dueCount}
        onStartTour={() => tour.start("sidebar")}
      />

      <div className="flex-1 min-w-0 flex flex-col">
      {/* Header */}
      <header className="border-b bg-card shadow-sm sticky top-0 z-20">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 flex-shrink-0">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="md:hidden border-2 border-foreground/15"
                onClick={() => setSidebarCollapsed((c) => !c)}
                aria-label="Toggle sidebar"
              >
                {sidebarCollapsed ? (
                  <IconMenu2 stroke={2} className="h-5 w-5" />
                ) : (
                  <IconX stroke={2} className="h-5 w-5" />
                )}
              </Button>
              <img 
                src="./stickee.png" 
                alt="Stickee" 
                className="h-14 w-14 object-contain icon-crisp no-select"
                onError={(e) => {
                  // Prevent infinite loop by setting a flag
                  const target = e.target as HTMLImageElement;
                  if (!target.dataset.errorHandled) {
                    target.dataset.errorHandled = "true";
                  }
                }}
              />
              <div className="flex flex-col">
                <h1 className="text-2xl sm:text-4xl font-bold text-foreground tracking-tight font-handwriting">
                  Stickee
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Made by{" "}
                  <a 
                    href="https://github.com/slammers001" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="underline hover:text-foreground transition-colors"
                  >
                    slammers001
                  </a>
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-4 ml-auto flex-shrink-0">
              <SearchBar onSearch={termsAgreed ? handleSearch : () => {}} disabled={!termsAgreed} />
              
              {/* Mobile Issue Icon Button */}
              <Button
                variant="outline"
                size="icon"
                onClick={() => setIssueDialogOpen(true)}
                className="md:hidden flex-shrink-0"
              >
                <IconAlertCircle stroke={2} className="h-4 w-4" />
              </Button>
              
              {/* Select All Button - Hidden on mobile and tablet */}
              {filteredNotes.length > 0 && activeTab === "notes" && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (selectedNotes.size === filteredNotes.length) {
                        setSelectedNotes(new Set());
                      } else {
                        setSelectedNotes(new Set(filteredNotes.map(note => note.id)));
                      }
                    }}
                    className="hidden md:flex"
                  >
                    {selectedNotes.size === filteredNotes.length ? (
                      <>
                        <IconCheckbox stroke={2} className="h-4 w-4 mr-2" />
                        Deselect All
                      </>
                    ) : (
                      <>
                        <IconCheckbox stroke={2} className="h-4 w-4 mr-2" />
                        Select All ({filteredNotes.length})
                      </>
                    )}
                  </Button>
                </>
              )}

              {/* Mass Delete Button - appears when notes are selected */}
              {selectedNotes.size > 0 && activeTab === "notes" && (
                <>
                  <div className="h-6 w-px bg-border"></div>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setShowMassDeleteDialog(true)}
                    className="bg-red-500 hover:bg-red-600 flex-shrink-0"
                  >
                    <IconTrash stroke={2} className="h-4 w-4 mr-2" />
                    <span className="hidden sm:inline">Delete ({selectedNotes.size})</span>
                    <span className="sm:hidden">({selectedNotes.size})</span>
                  </Button>
                </>
              )}
              
              {(filteredNotes.length > 0 || selectedNotes.size > 0) && activeTab === "notes" && (
                <div className="h-6 w-px bg-border hidden md:block"></div>
              )}
              
              {/* Issue Report Button - Hidden on mobile */}
              <IssueReportButton 
                size="sm"
                className="hidden md:flex flex-1 md:flex-none"
              />
              
              {activeTab === "notes" && <div className="h-6 w-px bg-border hidden md:block"></div>}
              <Button
                onClick={(e) => {
                  if (!termsAgreed) {
                    e.preventDefault();
                    e.stopPropagation();
                    toast.error("You must agree to the Terms of Service to create notes");
                    return;
                  }
                  e.stopPropagation();
                  setDialogOpen(true);
                }}
                disabled={!termsAgreed}
                className="bg-primary hover:bg-primary/90 flex-shrink-0"
                id={showEmptyStateIcon ? undefined : NEW_NOTE_TOUR_TARGET_ID}
                data-tour="new-note"
                aria-label="New note"
              >
                <IconPlus stroke={2} className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      {activeTab === "templates" ? (
        <TemplatesPanel
          onAddTemplate={handleAddTemplate}
          disabled={!termsAgreed}
        />
      ) : activeTab === "stickeeboard" ? (
        <KanbanBoard
          notes={filteredNotes}
          onStatusChange={handleStatusChange}
          onNoteClick={handleNoteClick}
          searchQuery={searchQuery}
          onCreateNote={() => {
            if (!termsAgreed) {
              toast.error("You must agree to the Terms of Service to create notes");
              return;
            }
            setDialogOpen(true);
          }}
        />
      ) : activeTab === "archive" ? (
        <ArchivedNotesPanel onNotesRefresh={loadNotes} />
      ) : activeTab === "trash" ? (
        <TrashedNotesPanel onNotesRefresh={loadNotes} />
      ) : activeTab === "stickelist" ? (
        <StickelistPanel
          items={checklistItems}
          loading={checklistLoading}
          reminders={reminders}
          remindersLoading={remindersLoading}
          onAdd={addChecklistItem}
          onToggle={toggleChecklistItem}
          onUpdate={updateChecklistItem}
          onDelete={deleteChecklistItem}
          onOpenReminder={handleOpenReminder}
        />
      ) : activeTab === "reminders" ? (
        <RemindersPanel
          reminders={reminders}
          loading={remindersLoading}
          focusedReminderId={focusedReminderId}
          onRefresh={refreshReminders}
          onOpenNote={handleOpenReminderNote}
          onSnooze={handleSnoozeReminder}
          onComplete={handleCompleteReminder}
          onDismiss={handleDismissReminder}
          onRemove={handleRemoveReminder}
          onCreate={handleCreateReminder}
          onUpdate={handleUpdateReminder}
        />
      ) : activeTab === "attachments" ? (
        <AttachmentsPanel
          attachments={visibleAttachments}
          noteTitles={attachmentNoteTitles}
          loading={attachmentsLoading}
          onRefresh={loadAttachments}
          onOpenNote={handleOpenAttachmentNote}
        />
      ) : activeTab === "shared" ? (
        <main className="container mx-auto px-4 py-8">
          <div className="flex flex-col items-center justify-center min-h-[80vh] text-center">
            <IconSettings stroke={1.5} className="h-16 w-16 text-muted-foreground mb-6" />
            <h2 className="text-2xl font-semibold text-foreground mb-2 font-handwriting">
              Shared is currently under development
            </h2>
            <p className="text-muted-foreground max-w-md">
              Stay tuned!
            </p>
          </div>
        </main>
      ) : activeTab === "settings" ? (
        <SettingsPanel onFontChange={setCurrentFont} onStartTour={() => tour.start("settings")} />
) : activeTab === "settings" ? (
        <SettingsPanel onFontChange={setCurrentFont} />
      ) : activeTab === "changelog" ? (
        <ChangelogPage
          entries={changelogEntries}
        />
      ) : (
      <main className="container mx-auto px-4 py-8">
        {filteredNotes.length === 0 ? (
          <div className="flex flex-col items-center justify-center min-h-[80vh] text-center">
            <img 
              id={showEmptyStateIcon ? NEW_NOTE_TOUR_TARGET_ID : undefined}
              src={searchQuery ? "./Stickee-Not-Found.png" : "./stickee.png"} 
              alt={searchQuery ? "No notes found" : "Stickee"} 
              className="mb-6 max-w-sm h-auto object-contain transition-all duration-200 hover:scale-110 hover:rotate-[-10deg] cursor-pointer"
              onClick={() => {
                if (!termsAgreed) {
                  toast.error("You must agree to the Terms of Service to create notes");
                  return;
                }
                setDialogOpen(true);
              }}
              onError={(e) => {
                console.error(`Failed to load ${searchQuery ? 'Stickee-Not-Found.png' : 'stickee.png'}`);
                const target = e.target as HTMLImageElement;
                target.style.display = 'none';
              }}
            />
            <h2 className="text-2xl font-semibold text-foreground mb-2 font-handwriting">
              {searchQuery ? "No matching notes found" : "No Stickee notes yet"}
            </h2>
            <p className="text-muted-foreground mb-6 max-w-md">
              {searchQuery 
                ? `No notes found matching "${searchQuery}". Try a different search term or clear the search.`
                : "Click the Stickee icon above to create your first Stickee note!"
              }
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-8">
            {/* Pinned notes - not draggable */}
            {pinnedNotes.map((note) => (
              <StickyNote
                key={note.id}
                id={note.id}
                title={note.title}
                content={note.content}
                color={note.color}
                status={note.status}
                pinned={note.pinned}
                reactions={noteReactions[note.id] || []}
                onReactionUpdate={(reactions) => handleReactionUpdate(note.id, reactions)}
                onClick={() => handleNoteClick(note)}
                onTogglePin={() => togglePin(note.id)}
                onArchive={() => handleArchive(note.id)}
                onToggleSelect={() => handleToggleSelect(note.id)}
                isSelected={selectedNotes.has(note.id)}
                showSelectionCheckbox={selectedNotes.size > 0}
                fontFamily={getCssFontFamily(currentFont)}
                remindAt={remindersByNoteId[note.id]?.remindAt}
                remindDone={remindersByNoteId[note.id]?.state !== 'pending'}
              />
            ))}
            {unpinnedNotes.map((note, index) => (
              <div
                key={note.id}
                className={cn("transition-all duration-200 relative cursor-move")}
              >
                <StickyNote
                  id={note.id}
                  title={note.title}
                  content={note.content}
                  color={note.color}
                  status={note.status}
                  pinned={note.pinned}
                  reactions={noteReactions[note.id] || []}
                  onReactionUpdate={(reactions) => handleReactionUpdate(note.id, reactions)}
                  onClick={() => handleNoteClick(note)}
                  onTogglePin={() => togglePin(note.id)}
                  onArchive={() => handleArchive(note.id)}
                  onToggleSelect={() => handleToggleSelect(note.id)}
                  isSelected={selectedNotes.has(note.id)}
                  showSelectionCheckbox={selectedNotes.size > 0}
                  fontFamily={getCssFontFamily(currentFont)}
                  remindAt={remindersByNoteId[note.id]?.remindAt}
                  remindDone={remindersByNoteId[note.id]?.state !== 'pending'}
                />
              </div>
            ))}
          </div>
        )}
      </main>
      )}

      {/* Add Note Dialog */}
      <AddNoteDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSave={addNote}
      />

      {/* Note Detail Dialog */}
      {selectedNote && (
        <Suspense fallback={<div>Loading...</div>}>
          <NoteDetailDialog
            open={detailDialogOpen}
            onOpenChange={setDetailDialogOpen}
            note={selectedNote}
            existingAttachments={attachments.filter(item => item.note_id === selectedNote?.id)}
            onSave={updateNote}
            onDelete={deleteNote}
            onAddNote={addNote}
            reminder={selectedNote ? remindersByNoteId[selectedNote.id] ? { remindAt: remindersByNoteId[selectedNote.id].remindAt, repeat: remindersByNoteId[selectedNote.id].repeat } : null : null}
            onSaveReminder={(remindAt, repeat) => {
              if (!selectedNote) return;
              return handleSaveReminder(selectedNote.id, remindAt, repeat);
            }}
            onRemoveAttachment={handleRemoveAttachment}
          />
        </Suspense>
      )}

      {/* Terms Popup */}
      {!termsAgreed && (
        <TermsPopup 
          onAgree={handleTermsAgree} 
          showTerms={showTermsDialog}
          onShowTermsChange={handleShowTermsDialog}
        />
      )}

      {/* Settings Dialog */}
      
      <StickyNoteWindow
        isOpen={stickyNoteWindowOpen}
        onClose={handleQuickNote}
      />

      {/* Mass Delete Dialog */}
      <MassDeleteDialog
        open={showMassDeleteDialog}
        selectedCount={selectedNotes.size}
        onConfirm={handleMassDelete}
        onCancel={() => setShowMassDeleteDialog(false)}
      />

      {/* Issue Report Dialog */}
      <IssueReportDialog
        open={issueDialogOpen}
        onOpenChange={setIssueDialogOpen}
      />

      {/* Version Display */}
      <div className="fixed bottom-4 left-4 text-xs text-muted-foreground bg-background/80 px-2 py-1 rounded shadow-sm" style={{ fontFamily: 'var(--font-family-handwriting)' }}>
        Version 2.2.0
      </div>
      </div>

      {/* Guided Tour */}
      <AppTour
        open={tour.open}
        stepIndex={tour.stepIndex}
        onNext={tour.next}
        onBack={tour.back}
        onClose={handleTourClose}
      />
    </div>
  );
};
