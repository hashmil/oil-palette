// A small confirm card for actions that throw paint away.
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export type Confirm = {
  title: string;
  body: string;
  action: string;
  run: () => void;
};

// The last confirm stays in place while the card animates out, so open is separate.
export function ConfirmDialog({
  open,
  confirm,
  onClose,
}: {
  open: boolean;
  confirm: Confirm | null;
  onClose: () => void;
}) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      {confirm ? (
        <AlertDialogContent className="card confirm glass strong">
          <AlertDialogTitle>{confirm.title}</AlertDialogTitle>
          <AlertDialogDescription>{confirm.body}</AlertDialogDescription>
          <div className="row">
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="btn danger-fill"
              onClick={() => {
                confirm.run();
                onClose();
              }}
            >
              {confirm.action}
            </button>
          </div>
        </AlertDialogContent>
      ) : null}
    </AlertDialog>
  );
}
