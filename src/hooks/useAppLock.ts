import { useSettingsStore } from "../store/useSettingsStore";

// Utility to convert ArrayBuffer to Base64 (simplistic)
function bufferToBase64url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let str = "";
  for (const charCode of bytes) {
    str += String.fromCharCode(charCode);
  }
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}

// Utility to convert Base64 to ArrayBuffer
function base64urlToBuffer(base64url: string): ArrayBuffer {
  const padding = "=".repeat((4 - (base64url.length % 4)) % 4);
  const base64 = (base64url + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = atob(base64);
  const buffer = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    buffer[i] = rawData.charCodeAt(i);
  }
  return buffer.buffer;
}

export function useAppLock() {
  const { isAppLockEnabled, appLockCredentialId, setAppLockEnabled } = useSettingsStore();

  const setupAppLock = async (): Promise<boolean> => {
    if (!window.PublicKeyCredential) {
      alert("WebAuthn is not supported in this browser.");
      return false;
    }

    try {
      // Create a random user ID and challenge
      const userId = crypto.getRandomValues(new Uint8Array(16));
      const challenge = crypto.getRandomValues(new Uint8Array(32));

      const publicKey: PublicKeyCredentialCreationOptions = {
        challenge,
        rp: {
          name: "Giftly App",
          id: window.location.hostname,
        },
        user: {
          id: userId,
          name: "GiftlyUser",
          displayName: "Giftly User",
        },
        pubKeyCredParams: [
          { type: "public-key", alg: -7 }, // ES256
          { type: "public-key", alg: -257 }, // RS256
        ],
        authenticatorSelection: {
          authenticatorAttachment: "platform", // Force local device authenticator (FaceID/Passcode)
          userVerification: "required",
          residentKey: "preferred",
        },
        timeout: 60000,
        attestation: "none",
      };

      const credential = (await navigator.credentials.create({
        publicKey,
      })) as PublicKeyCredential;

      if (credential) {
        // Save the credential ID
        const credId = bufferToBase64url(credential.rawId);
        setAppLockEnabled(true, credId);
        return true;
      }
      return false;
    } catch (err) {
      console.error("Error setting up app lock:", err);
      alert("Failed to setup App Lock. Your device might not support it or you canceled the prompt.");
      return false;
    }
  };

  const verifyAppLock = async (): Promise<boolean> => {
    if (!isAppLockEnabled || !appLockCredentialId) return true;
    if (!window.PublicKeyCredential) return false;

    try {
      const challenge = crypto.getRandomValues(new Uint8Array(32));
      const credentialIdBuffer = base64urlToBuffer(appLockCredentialId);

      const publicKey: PublicKeyCredentialRequestOptions = {
        challenge,
        rpId: window.location.hostname,
        allowCredentials: [
          {
            type: "public-key",
            id: credentialIdBuffer,
          },
        ],
        userVerification: "required",
        timeout: 60000,
      };

      const assertion = await navigator.credentials.get({
        publicKey,
      });

      if (assertion) {
        return true;
      }
      return false;
    } catch (err) {
      console.error("Error verifying app lock:", err);
      return false;
    }
  };

  const removeAppLock = () => {
    setAppLockEnabled(false, null);
  };

  return {
    isAppLockEnabled,
    setupAppLock,
    verifyAppLock,
    removeAppLock,
  };
}
