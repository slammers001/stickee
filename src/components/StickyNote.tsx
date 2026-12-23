import { useMemo, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Pin, Smile, CheckSquare, Archive, Copy, Share, Bell } from "lucide-react";
import { EmojiPicker } from "./EmojiPicker";
import { ReactionSummary } from "@/types/emojiReaction";
import { toggleReaction } from "@/services/emojiReactionService";
import { shareNote } from "@/services/notesService";
import { toast } from "sonner";
import { LinkableText } from "./LinkableText";
import { analytics, AnalyticsEvents } from "@/utils/analytics";
import { memo } from "react";
import { formatReminderDate, formatReminderTime, isOverdue, isToday } from "@/utils/reminderTime";

export type NoteStatus = 'To-Do' | 'Doing' | 'Done' | 'Backlog';

interface StickyNoteProps {
  id: string;
  title?: string;
  content: string;
  color: string;
  status: NoteStatus;
  index?: number;
  lastUpdated?: number;
  pinned: boolean;
  reactions?: ReactionSummary[];
  onClick: () => void;
  onTogglePin: () => void;
  onArchive?: () => void;
  onReactionUpdate?: (reactions: ReactionSummary[]) => void;
  onToggleSelect?: () => void;
  isSelected?: boolean;
  showSelectionCheckbox?: boolean;
  fontFamily?: string;
  /** ISO UTC time of the note's reminder, when it has one */
  remindAt?: string | null;
  /** True once the reminder has been completed or dismissed */
  remindDone?: boolean;
}

const colorMap: Record<string, string> = {
  yellow: "bg-[hsl(var(--note-yellow))]",
  pink: "bg-[hsl(var(--note-pink))]",
  blue: "bg-[hsl(var(--note-blue))]",
  green: "bg-[hsl(var(--note-green))]",
  purple: "bg-[hsl(var(--note-purple))]",
  orange: "bg-[hsl(var(--note-orange))]",
  teal: "bg-[hsl(var(--note-teal))]",
  lavender: "bg-[hsl(var(--note-lavender))]",
  peach: "bg-[hsl(var(--note-peach))]",
  mint: "bg-[hsl(var(--note-mint))]",
};

const statusColors: Record<NoteStatus, string> = {
  "To-Do": "bg-red-100 text-red-800 border-red-200",
  "Doing": "bg-blue-100 text-blue-800 border-blue-200",
  "Done": "bg-green-100 text-green-800 border-green-200",
  "Backlog": "bg-gray-200 text-gray-800 border-gray-300",
};

export const StickyNote = memo(({ 
  id, 
  title, 
  content, 
  color, 
  status, 
  pinned, 
  reactions = [], 
  onClick, 
  onTogglePin,
  onArchive,
  onReactionUpdate,
  onToggleSelect,
  isSelected = false,
  showSelectionCheckbox = false,
  fontFamily,
  remindAt,
  remindDone = false
}: Omit<StickyNoteProps, 'index' | 'lastUpdated'>) => {
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [emojiPickerPosition, setEmojiPickerPosition] = useState({ x: 0, y: 0 });

  // Generate unique random rotation between -4 and 4 degrees
  const rotation = useMemo(() => {
    // Generate a random angle between 1 and 4 degrees
    const magnitude = Math.random() * 3 + 1; // 1 to 4 degrees
    // Randomly choose left (-) or right (+) direction
    const direction = Math.random() < 0.5 ? -1 : 1;
    return magnitude * direction;
  }, []);
  
  // Limit to 13 lines (primary constraint)
  const displayContent = useMemo(() => {
    const lines = content.split('\n');
    return lines.length > 13 ? lines.slice(0, 13).join('\n') + '...' : content;
  }, [content]);

  const reminderTone = useMemo(() => {
    if (!remindAt || remindDone) return null;
    if (isOverdue(remindAt)) return 'overdue';
    if (isToday(remindAt)) return 'today';
    return 'upcoming';
  }, [remindAt, remindDone]);

  const handleEmojiClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    setEmojiPickerPosition({
      x: rect.left + rect.width / 2,
      y: rect.top
    });
    setShowEmojiPicker(true);
  };

  const handleEmojiSelect = async (emoji: string) => {
    try {
      const updatedReactions = await toggleReaction(id, emoji);
      onReactionUpdate?.(updatedReactions);
    } catch (error) {
      console.error('Error toggling reaction:', error);
      toast.error('Failed to add reaction');
    }
  };

  const handleReactionClick = async (emoji: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const updatedReactions = await toggleReaction(id, emoji);
      onReactionUpdate?.(updatedReactions);
    } catch (error) {
      console.error('Error toggling reaction:', error);
      toast.error('Failed to toggle reaction');
    }
  };

  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [shareWithUserId, setShareWithUserId] = useState<string>("");
  const [sharePermission, setSharePermission] = useState<'view' | 'edit'>('view');
  const { user } = useAuth();

  const handleCopyClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(title ? `${title}\n\n${content}` : content);
      toast.success('Note copied');
      analytics.track(AnalyticsEvents.NOTE_COPIED, {
        note_id: id,
        has_title: !!title,
        content_length: content.length,
      });
    } catch (error) {
      console.error('Error copying note:', error);
      toast.error('Failed to copy note');
    }
  };

  const handleShareClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setShareDialogOpen(true);
    setShareWithUserId("");
    setSharePermission("view");
  };

  const handleShare = async () => {
    if (!shareWithUserId) {
      toast.error("Please enter a user ID to share with");
      return;
    }
    try {
      await shareNote(id, shareWithUserId, sharePermission);
      toast.success("Note shared successfully");
      setShareDialogOpen(false);
      setShareWithUserId("");
    } catch (error: any) {
      console.error("Error sharing note:", error);
      toast.error(error.message || "Failed to share note");
    }
  };

  return (
    <>
      <Card
        className={cn(
          "p-5 w-full aspect-square max-w-[280px] mx-auto flex flex-col justify-between sticky-note",
          "transition-all duration-200 hover:scale-105 cursor-pointer",
          "border-0 animate-in fade-in-0 zoom-in-95 relative select-none",
          "before:absolute before:top-0 before:left-1/2 before:-translate-x-1/2 before:w-16 before:h-6",
          "before:bg-background/40 before:shadow-sm before:-translate-y-2 before:rounded-sm",
          colorMap[color],
          isSelected && "ring-2 ring-primary ring-offset-2"
        )}
        style={{
          transform: `rotate(${rotation}deg)`,
          boxShadow: "var(--shadow-sticky)",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.boxShadow = "var(--shadow-sticky-hover)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.boxShadow = "var(--shadow-sticky)";
        }}
        onClick={onClick}
      >
        {/* Selection Checkbox Overlay */}
        {showSelectionCheckbox ? (
          <div 
            className="absolute top-2 left-2 z-10"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSelect?.();
            }}
          >
            <div className={cn(
              "w-6 h-6 rounded-md border-2 flex items-center justify-center transition-all cursor-pointer",
              isSelected 
                ? "bg-primary border-primary text-primary-foreground hover:bg-primary/90" 
                : "bg-background border-primary border-primary/50 hover:bg-primary/20"
            )}>
              {isSelected && <CheckSquare className="w-4 h-4" />}
            </div>
          </div>
        ) : null}
        
        <div className="flex-1">
          {title && (
            <h3 className="text-foreground text-xl font-bold mb-2 font-title leading-tight">
              {title.length > 20 ? `${title.substring(0, 20)}...` : title}
            </h3>
          )}
          <LinkableText 
            text={displayContent}
            className={`text-foreground text-lg leading-relaxed whitespace-pre-wrap break-words font-handwriting line-clamp-13 ${!title ? 'mt-2' : ''}`}
            style={fontFamily ? { fontFamily } : undefined}
          />
        </div>
        
        {/* Reactions Section */}
        {reactions.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2 mb-2">
            {reactions.map((reaction) => (
              <button
                key={reaction.emoji}
                onClick={(e) => handleReactionClick(reaction.emoji, e)}
                className={cn(
                  "flex items-center gap-1 px-2 py-1 rounded-full text-xs transition-all",
                  "hover:bg-accent active:scale-90",
                  reaction.hasCurrentUserReacted 
                    ? "bg-primary text-primary-foreground" 
                    : "bg-muted hover:bg-muted/80"
                )}
              >
                {reaction.emoji === 'stickee.png' ? (
                  <img src="/stickee.png" alt="Stickee" className="w-3 h-3" />
                ) : (
                  <span>{reaction.emoji}</span>
                )}
                <span className="text-xs">{reaction.count}</span>
              </button>
            ))}
          </div>
        )}
        
        <div className="flex items-center justify-between mt-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <Badge variant="outline" className={cn("text-xs font-handwriting shrink-0 note-status dark:text-white", statusColors[status])}>
              {status}
            </Badge>

            {reminderTone && remindAt && (
              <span
                className={cn(
                  "inline-flex items-center gap-1 text-xs px-1.5 py-0.5 rounded-full border shrink-0",
                  reminderTone === "overdue" && "border-red-300 text-red-600 bg-red-50 dark:bg-red-950/40",
                  reminderTone === "today" && "border-amber-300 text-amber-700 bg-amber-50 dark:bg-amber-950/40",
                  reminderTone === "upcoming" && "border-border text-muted-foreground bg-background/60"
                )}
                title={`Reminder: ${formatReminderDate(remindAt)}`}
              >
                <Bell size={12} />
                {formatReminderTime(remindAt)}
              </span>
            )}
          </div>
          
          <div className="flex items-center gap-1">
            <button
              onClick={handleCopyClick}
              className="p-1 rounded-full hover:bg-accent transition-colors"
              title="Copy note"
              aria-label="Copy note"
            >
              <Copy size={16} className="text-black/60 hover:text-black" />
            </button>

            {/* Share Button */}
            <button
              onClick={handleShareClick}
              className="p-1 rounded-full hover:bg-accent transition-colors"
              title="Share note"
              aria-label="Share note"
            >
              <Share size={16} className="text-black/60 hover:text-black" />
            </button>

            {/* Emoji Reaction Button */}
            <button
              onClick={handleEmojiClick}
              className="p-1 rounded-full hover:bg-accent transition-colors"
              title="Add reaction"
            >
              <Smile size={16} className="text-foreground/60 hover:text-foreground emoji-react-icon" />
            </button>
          </div>
        </div>
        
        <button
          onClick={(e) => {
            e.stopPropagation();
            onTogglePin();
          }}
          className={cn(
            "absolute top-3 right-3 w-6 h-6 rounded-full transition-all flex items-center justify-center pin-icon",
            "hover:bg-foreground/5 active:scale-90",
            pinned ? "text-red-500" : "text-foreground/40 hover:text-foreground/70"
          )}
          aria-label={pinned ? "Unpin note" : "Pin note"}
        >
          <Pin size={16} fill={pinned ? "currentColor" : "none"} />
        </button>

        {/* Archive Button */}
        {onArchive && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onArchive();
            }}
            className={cn(
              "absolute top-3 right-12 w-6 h-6 rounded-full transition-all flex items-center justify-center",
              "hover:bg-foreground/5 active:scale-90 text-black/60 hover:text-black/70"
            )}
            aria-label="Archive note"
          >
            <Archive size={16} />
          </button>
        )}
      </Card>

      {/* Emoji Picker */}
      {showEmojiPicker && (
        <EmojiPicker
          onSelect={handleEmojiSelect}
          onClose={() => setShowEmojiPicker(false)}
          position={emojiPickerPosition}
        />
      )}

      {/* Share Dialog */}
      {shareDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="bg-white rounded-lg p-6 max-w-md w-full shadow-xl transform scale-100 transition-transform">
            <h3 className="text-xl font-semibold mb-4">Share Note</h3>
            <div className="mb-4">
              <label className="block text-sm font-medium mb-1">
                Share with user ID:
              </label>
              <input
                type="text"
                value={shareWithUserId}
                onChange={(e) => setShareWithUserId(e.target.value)}
                className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-primary focus:border-transparent"
                placeholder={user?.id ? `user-${user.id.substring(0, 8)}...` : "user-uuid..."}
                aria-label="User ID to share with (enter full UUID)"
              />
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium mb-1">
                Permission:
              </label>
              <div className="space-y-1">
                <label
                  className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="radio"
                      name="permission"
                      value="view"
                      checked={sharePermission === "view"}
                      onChange={() => setSharePermission("view")}
                    />
                    <span>View only</span>
                  </label>
                  <label
                    className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="radio"
                      name="permission"
                      value="edit"
                      checked={sharePermission === "edit"}
                      onChange={() => setSharePermission("edit")}
                    />
                    <span>Edit permission</span>
                  </label>
                </div>
              </div>
            <div className="flex justify-between gap-2">
              <button
                onClick={() => setShareDialogOpen(false)}
                className="flex-1 py-2 px-4 rounded-md border border-gray-300 hover:bg-gray-100 cancel-btn"
              >
                Cancel
              </button>
              <button
                onClick={handleShare}
                className="flex-1 py-2 px-4 rounded-md bg-primary text-white hover:bg-primary/90"
                disabled={!shareWithUserId}
              >
                Share
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
});
