import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2Icon, LogOutIcon } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { errorMessage } from '../../lib/api';
import { Alert } from './Primitives';
import { Button } from './Button';
import { Dialog } from './Dialog';

/**
 * Confirmation shared by the student and administration shells. The existing
 * logout function still owns the session; this dialog only decides when it
 * runs, and reports a failure instead of pretending the student signed out.
 */
export function SignOutDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setBusy(false);
      setError(null);
    }
  }, [open]);

  const confirm = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await logout();
      onClose();
      navigate('/login', { replace: true });
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      busy={busy}
      title="Sign out of STRANDPATH?"
      description="Are you sure you want to sign out of your account? You will need to log in again to access your workspace."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={confirm} disabled={busy}>
            {busy ? (
              <>
                <Loader2Icon className="h-4 w-4 animate-spin" aria-hidden />
                Signing out…
              </>
            ) : (
              <>
                <LogOutIcon className="h-4 w-4" aria-hidden />
                Sign Out
              </>
            )}
          </Button>
        </>
      }
    >
      {error && (
        <Alert tone="danger" title="Could not sign out">
          {error} Your session is still active, so nothing was lost. Try again.
        </Alert>
      )}
    </Dialog>
  );
}
