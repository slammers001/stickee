import { Note, NoteStatus } from '@/types/note';
import { supabase } from '@/lib/supabase';
import { getUserId } from './userService';
import { encryptContent, decryptContent, encryptTitle, decryptTitle } from '@/utils/encryption';

// Helper function to map Supabase note to our Note type
const mapSupabaseNote = (note: any): Note => {
  // Safely get the timestamp, trying different possible column names
  const timestamp = note.last_updated || note.updated_at || note.created_at || new Date().toISOString();
  
  console.log('Loading note from database:', note);
  
  return {
    id: note.id,
    title: decryptTitle(note.title),
    content: decryptContent(note.content),
    color: note.color || '#ffffff',
    status: (note.status as NoteStatus) || 'To-Do',
    lastUpdated: typeof timestamp === 'string' ? Date.parse(timestamp) : timestamp,
    pinned: Boolean(note.pinned),
    order_num: typeof note.order_num === 'number' ? note.order_num : undefined,
    last_updated: timestamp, // For Supabase compatibility
    created_at: note.created_at || timestamp, // For Supabase compatibility
    user_id: note.user_id, // Include user_id in the returned object
    archived: Boolean(note.archived), // Include archived status
    archived_at: note.archived_at, // Include archived timestamp
    deleted_at: note.deleted_at, // Include deleted timestamp
    remind_at: note.remind_at ?? null,
    remind_repeat: note.remind_repeat ?? 'none',
    remind_state: note.remind_state ?? 'pending',
    remind_fired_at: note.remind_fired_at ?? null,
    remind_snoozed_until: note.remind_snoozed_until ?? null,
  };
};

const isMissingOrderColumn = (error: { code?: string; message?: string } | null): boolean =>
  Boolean(
    error &&
      (error.code === '42703' ||
        error.code === 'PGRST204' ||
        error.message?.includes('order_num')),
  );

export const getNotes = async (): Promise<Note[]> => {
  try {
    const userId = await getUserId();
    const baseQuery = () =>
      supabase
        .from('notes')
        .select('*')
        .eq('user_id', userId) // Only get notes for current user
        .eq('archived', false) // Exclude archived notes
        .order('pinned', { ascending: false });

    let { data: notes, error } = await baseQuery()
      .order('order_num', { ascending: true, nullsFirst: false })
      .order('updated_at', { ascending: false });

    if (isMissingOrderColumn(error)) {
      const fallback = await baseQuery().order('updated_at', { ascending: false });
      notes = fallback.data;
      error = fallback.error;
    }

    if (error) throw error;
    return notes ? notes.map(mapSupabaseNote) : [];
  } catch (error) {
    console.error('Error fetching notes:', error);
    return [];
  }
};

// Create a new note
export const createNote = async (noteData: Omit<Note, 'id'>): Promise<Note> => {
  // Declare cleanNote in the outer scope so it's available in the catch block
  let cleanNote: Record<string, any> | null = null;
  
  try {
    // Get current user ID from our local service
    const userId = await getUserId();

    let orderNum: number | undefined;
    const { data: firstNote, error: orderError } = await supabase
      .from('notes')
      .select('order_num')
      .eq('user_id', userId)
      .eq('pinned', noteData.pinned)
      .not('order_num', 'is', null)
      .order('order_num', { ascending: true })
      .limit(1)
      .maybeSingle();

    if (!orderError) {
      const firstOrder = firstNote?.order_num;
      orderNum = typeof firstOrder === 'number' ? firstOrder - 1 : 0;
    }

    // Prepare the note data to send to Supabase
    const noteDataToSend = {
      title: encryptTitle(noteData.title),
      content: encryptContent(noteData.content),
      color: noteData.color,
      status: noteData.status,
      pinned: noteData.pinned,
      ...(orderNum !== undefined ? { order_num: orderNum } : {}),
      updated_at: new Date().toISOString(),
      user_id: userId, // Always include user_id from our local service
      remind_at: noteData.remind_at ?? null,
      remind_repeat: noteData.remind_repeat ?? 'none',
      remind_state: noteData.remind_state ?? 'pending',
      remind_fired_at: noteData.remind_fired_at ?? null,
      remind_snoozed_until: noteData.remind_snoozed_until ?? null,
    };

    console.log('Saving note with data:', noteDataToSend);

    // Remove undefined values but keep null values for database
    cleanNote = Object.fromEntries(
      Object.entries(noteDataToSend)
        .filter(([_, v]) => v !== undefined)
    ) as Record<string, any>;

    const { data, error } = await supabase
      .from('notes')
      .insert([cleanNote])
      .select()
      .single();

    if (error) {
      console.error('Supabase error:', error);
      throw new Error(`Failed to create note: ${error.message}`);
    }
    
    if (!data) {
      throw new Error('No data returned from Supabase');
    }
    
    return mapSupabaseNote(data);
  } catch (error) {
    console.error('Error in createNote:', {
      error,
      cleanNote,
      timestamp: new Date().toISOString()
    });
    throw error;
  }
};

// Update an existing note
export const updateNote = async (id: string, updates: Partial<Omit<Note, 'id'>>): Promise<Note | null> => {
  const userId = await getUserId();
  
  // Create update data with proper field names for Supabase
  const updateData: any = {
    updated_at: new Date().toISOString(),
  };

  // Only include fields that exist in the database schema
  if (updates.content !== undefined) updateData.content = encryptContent(updates.content);
  if (updates.color !== undefined) updateData.color = updates.color;
  if (updates.status !== undefined) updateData.status = updates.status;
  if (updates.pinned !== undefined) updateData.pinned = updates.pinned;
  if (updates.title !== undefined) updateData.title = encryptTitle(updates.title);
  if (updates.remind_at !== undefined) updateData.remind_at = updates.remind_at;
  if (updates.remind_repeat !== undefined) updateData.remind_repeat = updates.remind_repeat;
  if (updates.remind_state !== undefined) updateData.remind_state = updates.remind_state;
  if (updates.remind_fired_at !== undefined) updateData.remind_fired_at = updates.remind_fired_at;
  if (updates.remind_snoozed_until !== undefined) updateData.remind_snoozed_until = updates.remind_snoozed_until;

  // Remove fields that shouldn't be sent to Supabase
  delete updateData.lastUpdated;
  delete updateData.last_updated;
  
  // Remove any undefined values
  const cleanUpdateData = Object.fromEntries(
    Object.entries(updateData).filter(([_, v]) => v !== undefined)
  );

  try {
    const { data, error } = await supabase
      .from('notes')
      .update(cleanUpdateData)
      .eq('id', id)
      .eq('user_id', userId) // Ensure we only update the user's own note
      .select()
      .single();

    if (error) throw error;
    return data ? mapSupabaseNote(data) : null;
  } catch (error) {
    console.error('Error updating note:', error);
    throw error;
  }
};

// Soft-delete a note (move to trash). Falls back to permanent delete if deleted_at column doesn't exist.
export const deleteNote = async (id: string): Promise<boolean> => {
  const userId = await getUserId();
  
  try {
    // Try soft-delete first
    const { error } = await supabase
      .from('notes')
      .update({ 
        deleted_at: new Date().toISOString(),
        remind_at: null,
        remind_repeat: 'none',
        remind_state: 'pending',
        remind_fired_at: null,
        remind_snoozed_until: null,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      // If the column doesn't exist, fall back to permanent delete
      if (error.message?.includes('deleted_at') || error.code === '42703') {
        console.warn('deleted_at column not found, performing permanent delete');
        const { error: deleteError } = await supabase
          .from('notes')
          .delete()
          .eq('id', id)
          .eq('user_id', userId);
        if (deleteError) throw deleteError;
        return true;
      }
      throw error;
    }
    return true;
  } catch (error) {
    console.error('Error deleting note:', error);
    throw error;
  }
};

// Update note status
export const updateNoteStatus = async (id: string, status: NoteStatus): Promise<Note | null> => {
  return updateNote(id, { status });
};

// Toggle pin status
export const updateNotePinStatus = async (id: string, pinned: boolean): Promise<Note | null> => {
  return updateNote(id, { pinned });
};

export const reorderNotes = async (notes: Note[]): Promise<void> => {
  try {
    const userId = await getUserId();
    const pinned = notes.filter((note) => note.pinned);
    const unpinned = notes.filter((note) => !note.pinned);
    const positions = [
      ...pinned.map((note, index) => ({ note, order_num: index + 1 })),
      ...unpinned.map((note, index) => ({ note, order_num: index + 1 })),
    ];

    const results = await Promise.all(
      positions.map(({ note, order_num }) =>
        supabase
          .from('notes')
          .update({ order_num })
          .eq('id', note.id)
          .eq('user_id', userId),
      ),
    );

    const failed = results.find((result) => result.error);
    if (failed?.error) {
      if (!isMissingOrderColumn(failed.error)) throw failed.error;

      const baseTimestamp = Date.now() - (notes.length + 60) * 1000;
      const fallbackUpdates = notes.map((note, index) => {
        const newTimestamp = baseTimestamp + (notes.length - index) * 1000;
        return supabase
          .from('notes')
          .update({ updated_at: new Date(newTimestamp).toISOString() })
          .eq('id', note.id)
          .eq('user_id', userId);
      });
      const fallbackResults = await Promise.all(fallbackUpdates);
      const fallbackFailed = fallbackResults.find((result) => result.error);
      if (fallbackFailed?.error) throw fallbackFailed.error;
    }
  } catch (error) {
    console.error('Error reordering notes:', error);
    throw error;
  }
};
