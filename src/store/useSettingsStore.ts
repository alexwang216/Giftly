import { create } from "zustand";
import { persist } from "zustand/middleware";

interface SettingsState {
  isAppLockEnabled: boolean;
  appLockCredentialId: string | null;
  setAppLockEnabled: (enabled: boolean, credentialId?: string | null) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      isAppLockEnabled: false,
      appLockCredentialId: null,
      setAppLockEnabled: (enabled, credentialId = null) =>
        set({ isAppLockEnabled: enabled, appLockCredentialId: credentialId }),
    }),
    {
      name: "giftly-settings",
    }
  )
);
