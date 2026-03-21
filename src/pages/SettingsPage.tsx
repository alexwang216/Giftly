import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  exportData,
  downloadJson,
  validateImportFile,
  importData,
} from "../lib/dataPortability";
import * as fileUtil from "../utils/fileUtil";
import { useAppLock } from "../hooks/useAppLock";

export default function SettingsPage() {
  const navigate = useNavigate();
  const { isAppLockEnabled, setupAppLock, removeAppLock } = useAppLock();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [password, setPassword] = useState("");

  async function handleExport() {
    setStatus(null);
    setExporting(true);
    try {
      const data = await exportData();
      await downloadJson(data, password);
      setStatus({ type: "success", message: "Data exported successfully." });
    } catch {
      setStatus({ type: "error", message: "Failed to export data." });
    } finally {
      setExporting(false);
    }
  }

  async function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatus(null);
    setImporting(true);
    try {
      const parsed = await fileUtil.readBackupFile(file, password);
      if (!validateImportFile(parsed)) {
        setStatus({ type: "error", message: "Invalid backup file format." });
        setImporting(false);
        e.target.value = "";
        return;
      }
      const result = await importData(parsed);
      setStatus({
        type: "success",
        message: `Imported ${result.groups} groups, ${result.cards} cards, and ${result.transactions} transactions.`,
      });
    } catch {
      setStatus({
        type: "error",
        message:
          "Failed to import data. Make sure the file is a valid Giftly backup.",
      });
    } finally {
      setImporting(false);
      e.target.value = "";
    }
  }

  return (
    <div className="flex flex-col gap-6 p-4">
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate("/")}
          className="text-primary hover:underline"
        >
          &larr; Back
        </button>
      </div>

      <h1 className="text-2xl font-bold">Settings</h1>

      <section className="rounded-xl bg-surface p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="mb-1 text-lg font-semibold">Security</h2>
            <p className="text-sm text-text-muted">
              Require Face ID / Passcode to open the app.
            </p>
          </div>
          <button
            onClick={async () => {
              if (isAppLockEnabled) {
                removeAppLock();
              } else {
                await setupAppLock();
              }
            }}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              isAppLockEnabled ? "bg-primary" : "bg-border-base"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                isAppLockEnabled ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>
      </section>

      <section className="rounded-xl bg-surface p-4 shadow-sm">
        <h2 className="mb-3 text-lg font-semibold">Data Management</h2>
        <p className="mb-4 text-sm text-text-muted">
          Export your data as a JSON file for backup or transfer to another
          device. On iOS, save the file to iCloud Drive for automatic sync.
          Importing will add data alongside your existing cards.
        </p>
        <div className="flex flex-col gap-3">
          <label>File password</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button
            onClick={handleExport}
            disabled={exporting}
            className="w-full rounded-lg bg-primary py-3 font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
          >
            {exporting ? "Exporting..." : "Export Data"}
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={importing}
            className="w-full rounded-lg border-2 border-primary py-3 font-semibold text-primary hover:bg-primary/10 disabled:opacity-50"
          >
            {importing ? "Importing..." : "Import Data"}
          </button>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json,.zip,application/zip"
          onChange={handleImportFile}
          className="hidden"
        />
      </section>

      {status && (
        <div
          className={`rounded-xl p-4 text-sm ${status.type === "success"
            ? "bg-success/10 text-success"
            : "bg-danger/10 text-danger"
            }`}
        >
          {status.message}
        </div>
      )}
    </div>
  );
}
