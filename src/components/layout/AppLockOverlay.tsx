import { useEffect, useState, useCallback, useRef } from "react";
import { useAppLock } from "../../hooks/useAppLock";

const LOCK_GRACE_MS = 60_000; // re-lock after 1 minute of inactivity

export default function AppLockOverlay() {
  const { isAppLockEnabled, verifyAppLock } = useAppLock();
  const [isUnlocked, setIsUnlocked] = useState(!isAppLockEnabled);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState("");
  const verificationInProgress = useRef(false);
  const hiddenAt = useRef<number | null>(null);

  const handleVerify = useCallback(async () => {
    if (!isAppLockEnabled || verificationInProgress.current) return;
    
    verificationInProgress.current = true;
    setIsVerifying(true);
    setError("");
    
    const success = await verifyAppLock();
    if (success) {
      setIsUnlocked(true);
    } else {
      setError("Authentication failed or was canceled.");
    }
    
    setIsVerifying(false);
    verificationInProgress.current = false;
  }, [verifyAppLock, isAppLockEnabled]);

  // Try to verify immediately on mount or lock
  useEffect(() => {
    if (isAppLockEnabled && !isUnlocked) {
      const timer = setTimeout(() => {
        handleVerify();
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [isAppLockEnabled, isUnlocked, handleVerify]);

  // Effect to lock app when it comes back from background (Stage 4 prep)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!isAppLockEnabled) return;

      if (document.visibilityState === "hidden") {
        hiddenAt.current = Date.now();  // Record the time when the app went to background
      } else if (document.visibilityState === "visible") {
        if (hiddenAt.current !== null &&
            Date.now() - hiddenAt.current > LOCK_GRACE_MS) {
          setIsUnlocked(false);  // Lock the app if it was in background for too long
        }
        hiddenAt.current = null;  // Reset the hidden time
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [isAppLockEnabled]);

  if (!isAppLockEnabled || isUnlocked) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-bg/95 backdrop-blur-md">
      <div className="flex flex-col items-center gap-6 p-6 text-center">
        <div className="rounded-full bg-surface-active p-4">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="48"
            height="48"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-primary"
          >
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
        </div>
        <div>
          <h2 className="text-2xl font-bold">App Locked</h2>
          <p className="mt-2 text-text-muted">
            Please authenticate to continue using Giftly.
          </p>
        </div>
        {error && <p className="text-danger text-sm">{error}</p>}
        <button
          onClick={handleVerify}
          disabled={isVerifying}
          className="w-full rounded-lg bg-primary py-3 font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
        >
          {isVerifying ? "Verifying..." : "Unlock"}
        </button>
      </div>
    </div>
  );
}
