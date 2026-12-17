import { useState, useEffect, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { NoteStatus } from "@/components/StickyNote";
import { UnsavedChangesDialog } from "@/components/UnsavedChangesDialog";
import { cn, limitInsertedText } from "@/lib/utils";
import { toast } from "sonner";
import { soundEffects } from "@/utils/soundEffects";
import { useVoiceRecognition } from "@/hooks/useVoiceRecognition";
import { Bell, ChevronDown, Mic, MicOff, Paperclip } from "lucide-react";
import { ReminderEditor } from "@/components/ReminderEditor";
import { AttachmentPicker } from "@/components/AttachmentPicker";
import type { ReminderRepeat } from "@/types/note";

export interface ReminderDraft {
  remindAt: string | null;
  repeat: ReminderRepeat;
}

interface AddNoteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (
    title: string,
    content: string,
    status: NoteStatus,
    color: string,
    reminder?: ReminderDraft,
    files?: File[]
  ) => void;
}

const colors = ["yellow", "pink", "blue", "green", "purple", "orange", "teal", "lavender", "peach", "mint"];

const colorClasses: Record<string, string> = {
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

const statuses: NoteStatus[] = ["Backlog", "To-Do", "Doing", "Done"];

const statusColors: Record<NoteStatus, string> = {
  "To-Do": "bg-red-100 text-red-800 border-red-200 hover:bg-red-200",
  "Doing": "bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-200",
  "Done": "bg-green-100 text-green-800 border-green-200 hover:bg-green-200",
  "Backlog": "bg-gray-200 text-gray-800 border-gray-300 hover:bg-gray-300",
};

export const AddNoteDialog = ({ open, onOpenChange, onSave }: AddNoteDialogProps) => {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [status, setStatus] = useState<NoteStatus>("To-Do");
  const [color, setColor] = useState(colors[0]);
  const [showUnsavedDialog, setShowUnsavedDialog] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [remindAt, setRemindAt] = useState<string | null>(null);
  const [remindRepeat, setRemindRepeat] = useState<ReminderRepeat>("none");
  const [attachments, setAttachments] = useState<File[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const {
    transcript,
    isSupported,
    error,
    startListening,
    stopListening,
    resetTranscript,
    setCallbacks
  } = useVoiceRecognition();

  const hasUnsavedChanges = title.trim() !== "" || content.trim() !== "" || remindAt !== null || attachments.length > 0;

  const resetForm = () => {
    setTitle("");
    setContent("");
    setStatus("To-Do");
    setColor(colors[0]);
    setRemindAt(null);
    setRemindRepeat("none");
    setAttachments([]);
  };

  const handleSave = () => {
    if (!content.trim()) return;
    soundEffects.playNewNoteSound();
    onSave(title.trim(), content, status, color, { remindAt, repeat: remindRepeat }, attachments);
    resetForm();
    setShowUnsavedDialog(false);
    onOpenChange(false);
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen && hasUnsavedChanges) {
      setShowUnsavedDialog(true);
      return;
    }
    onOpenChange(newOpen);
    if (!newOpen) {
      resetForm();
    }
  };

  const handleDiscardAndClose = () => {
    resetForm();
    setShowUnsavedDialog(false);
    onOpenChange(false);
  };

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const textarea = e.target;
    const { text, removed } = limitInsertedText(content, textarea.value, textarea.selectionEnd, 1500);
    setContent(text);
    if (removed > 0) {
      const caret = textarea.selectionEnd - removed;
      requestAnimationFrame(() => textarea.setSelectionRange(caret, caret));
      toast.info("Notes can have a maximum of 1500 characters", { id: "note-content-limit" });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      handleSave();
    }
  };

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.value.length <= 20) {
      setTitle(e.target.value);
    }
  };

  const handleTitleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      handleSave();
    }
  };

  const handleVoiceResult = (result: string) => {
    setContent(prev => prev + (prev ? "\n" : "") + result);
  };

  const handleVoiceResultRef = useRef(handleVoiceResult);
  handleVoiceResultRef.current = handleVoiceResult;

  useEffect(() => {
    setCallbacks(
      (result) => {
        if (result.isFinal) {
          handleVoiceResultRef.current(result.transcript);
        }
      },
      () => {
        setIsListening(false);
      }
    );
  }, [setCallbacks]);

  useEffect(() => {
    if (!open && isListening) {
      stopListening();
      setIsListening(false);
      resetTranscript();
    }
  }, [open, isListening, stopListening, resetTranscript]);

  useEffect(() => {
    if (open) {
      resetTranscript();
    }
  }, [open, resetTranscript]);

  const toggleListening = () => {
    if (isListening) {
      stopListening();
      setIsListening(false);
    } else {
      startListening();
      setIsListening(true);
      textareaRef.current?.focus();
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] flex flex-col gap-0 overflow-hidden p-0 mx-4 sm:mx-0">
          <DialogHeader className="px-6 pt-4 pb-2">
            <DialogTitle className="text-base">New stickee note</DialogTitle>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto px-6 pb-2">
            <div className="flex gap-3">
              <aside
                aria-label="Note color"
                className="flex w-8 shrink-0 flex-col items-center gap-1 border-r border-foreground/10 pr-2 pt-1"
              >
                {colors.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    title={`${c} note`}
                    aria-label={`Select ${c} color`}
                    aria-pressed={color === c}
                    className={cn(
                      "note-composer-swatch h-5 w-5 shrink-0 rounded-full border-2 transition-all",
                      colorClasses[c],
                      color === c
                        ? "scale-110 border-foreground shadow-sm"
                        : "border-border/80 hover:scale-105"
                    )}
                  />
                ))}
              </aside>

              <div className="min-w-0 flex-1">
                <div>
                  <Input
                    aria-label="Note title (optional)"
                    placeholder="Title (optional)"
                    value={title}
                    onChange={handleTitleChange}
                    onKeyDown={handleTitleKeyDown}
                    className="note-composer-field h-auto border-0 bg-transparent p-0 font-title text-lg text-foreground shadow-none focus-visible:ring-0 dark:text-white dark:placeholder:text-gray-400"
                  />
                  <Textarea
                    ref={textareaRef}
                    aria-label="Note content"
                    placeholder="Write your note here..."
                    value={content}
                    onChange={handleContentChange}
                    onKeyDown={handleKeyDown}
                    className="note-composer-field mt-1 min-h-[90px] w-full resize-none border-0 bg-transparent p-0 font-handwriting text-base leading-relaxed text-foreground shadow-none focus-visible:ring-0 dark:text-white dark:placeholder:text-gray-400"
                    autoFocus
                  />
                  <div className="mt-1 flex items-center justify-between gap-2 border-t border-foreground/10 pt-1.5">
                    <small className="text-[11px] text-muted-foreground">
                      {content.length}/1500 · Title {title.length}/20
                    </small>
                    {isSupported && (
                      <button
                        type="button"
                        onClick={toggleListening}
                        aria-label={isListening ? "Stop recording" : "Dictate note"}
                        className={cn(
                          "note-composer-mic inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors",
                          isListening
                            ? "border-destructive/40 bg-destructive/10 text-destructive"
                            : "text-muted-foreground hover:bg-background/60 hover:text-foreground"
                        )}
                      >
                        {isListening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                        {isListening ? "Stop" : "Dictate"}
                      </button>
                    )}
                  </div>
                  {isListening && (
                    <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        {[...Array(3)].map((_, i) => (
                          <i
                            key={i}
                            className="h-3 w-1 animate-pulse rounded-full bg-destructive"
                            style={{ animationDelay: `${i * 0.1}s`, animationDuration: "1s" }}
                          />
                        ))}
                      </span>
                      Listening...
                    </div>
                  )}
                  {transcript && (
                    <p className="mt-1 truncate text-xs text-muted-foreground">Heard: {transcript}</p>
                  )}
                  {error && <p className="mt-1 text-xs text-destructive">{error}</p>}

                  <div className="mt-3 space-y-2 border-t border-foreground/10 pt-2">
                    <div className="flex items-center gap-3">
                      <label className="w-12 shrink-0 text-xs font-medium text-muted-foreground">Status</label>
                      <div className="flex flex-1 flex-wrap gap-1.5">
                        {statuses.map((s) => (
                          <button
                            key={s}
                            type="button"
                            aria-pressed={status === s}
                            onClick={() => setStatus(s)}
                            className={cn(
                              "note-composer-status rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                              "font-handwriting status-text text-base leading-tight",
                              status === s ? `selected ${statusColors[s]}` : "hover:bg-muted"
                            )}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>

                    <details className="group rounded-lg border border-foreground/10 bg-muted/20">
                      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium hover:bg-muted/50 [&::-webkit-details-marker]:hidden">
                        <span className="flex-1">More options</span>
                        {remindAt && (
                          <span className="inline-flex items-center gap-1 text-xs font-normal text-muted-foreground">
                            <Bell className="h-3.5 w-3.5" /> Reminder set
                          </span>
                        )}
                        {attachments.length > 0 && (
                          <span className="inline-flex items-center gap-1 text-xs font-normal text-muted-foreground">
                            <Paperclip className="h-3.5 w-3.5" /> {attachments.length}
                          </span>
                        )}
                        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
                      </summary>
                      <div className="space-y-2 border-t border-foreground/10 p-2">
                        <ReminderEditor
                          compact
                          value={remindAt}
                          repeat={remindRepeat}
                          onChange={(value, repeat) => {
                            setRemindAt(value);
                            setRemindRepeat(repeat);
                          }}
                        />
                        <AttachmentPicker
                          pending={attachments}
                          onChange={setAttachments}
                          buttonClassName="w-full justify-start"
                        />
                      </div>
                    </details>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="flex-row items-center justify-between gap-2 border-t px-6 py-3 sm:flex-row">
            <small className="hidden text-xs text-muted-foreground sm:block">Ctrl+Enter to save</small>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => {
                resetForm();
                onOpenChange(false);
              }}>
                Cancel
              </Button>
              <Button onClick={handleSave} disabled={!content.trim()}>
                Save note
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <UnsavedChangesDialog
        open={showUnsavedDialog}
        onSave={handleSave}
        onDiscard={handleDiscardAndClose}
        onCancel={() => setShowUnsavedDialog(false)}
      />
    </>
  );
};
