import { GiftlyExportFile } from "../types";
import { ZipReader, BlobReader, TextWriter } from "@zip.js/zip.js";

export async function readBackupFile(file: File, password: string): Promise<GiftlyExportFile> {
    const header = await readFileHeader(file);

    if (isZip(header)) {
        return await readZipBackup(file, password);
    } else {
        return await readJsonBackup(file);
    }
}

// Read just the first 4 bytes
async function readFileHeader(file: File): Promise<Uint8Array> {
    const slice = file.slice(0, 4);
    const buffer = await slice.arrayBuffer();
    return new Uint8Array(buffer);
}

// ZIP magic bytes are PK (0x50 0x4B 0x03 0x04)
function isZip(header: Uint8Array): boolean {
    return header[0] === 0x50 && header[1] === 0x4B;
}

// JSON (old version)
async function readJsonBackup(file: File): Promise<GiftlyExportFile> {
    const text = await file.text();
    return JSON.parse(text) as GiftlyExportFile;
}

// ZIP (new version) — password prompt handled by you
async function readZipBackup(file: File, password: string): Promise<GiftlyExportFile> {
    const zipReader = new ZipReader(new BlobReader(file), { password });
    const entries = await zipReader.getEntries({});

    for (const entry of entries) {
        if (entry.filename === "data.json" && !entry.directory) {
            const text = await entry.getData(new TextWriter(), { password });
            await zipReader.close();
            return JSON.parse(text) as GiftlyExportFile;
        }
    }

    throw new Error("Invalid backup file");
}