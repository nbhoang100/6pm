import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { BackupError } from './backup-error';
import { MAX_BACKUP_FILE_BYTES } from './local-backup-service';

export interface PickedBackupFile {
  readonly name: string;
  readonly bytes: Uint8Array;
}

const TYPES = ['application/json', 'public.json'];
const PREFIX = 'SpendMate-sao-luu-';
const SUFFIX = '.json';

/**
 * Opens the system file picker for one backup file. The size is checked from the
 * picker's metadata and again on the copied file before it is read whole, so a
 * file over the stated 40 MB limit is refused without loading it into memory.
 * `null` when the person backs out.
 */
export async function pickBackupFile(): Promise<PickedBackupFile | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: TYPES,
    copyToCacheDirectory: true,
    multiple: false,
  });
  const asset = result.canceled ? undefined : result.assets[0];
  if (asset === undefined) return null;
  if (asset.size !== undefined && asset.size > MAX_BACKUP_FILE_BYTES) {
    throw new BackupError('too_large');
  }
  const file = new File(asset.uri);
  if (file.size > MAX_BACKUP_FILE_BYTES) throw new BackupError('too_large');
  return { name: asset.name, bytes: await file.bytes() };
}

function removeQuietly(name: string): void {
  try {
    const file = new File(Paths.cache, name);
    if (file.exists) file.delete();
  } catch {
    // Already gone, or iOS cleared the cache itself.
  }
}

/**
 * Writes the sealed backup to cache only while the iOS share sheet has it, then
 * deletes the cache copy whether it was saved, sent or cancelled. The file the
 * person keeps is the one they save from the sheet; SpendMate keeps no copy.
 */
export async function shareBackupFile(name: string, text: string): Promise<void> {
  const cache = new Directory(Paths.cache);
  if (cache.exists) {
    for (const entry of cache.list()) {
      if (entry.name.startsWith(PREFIX) && entry.name.endsWith(SUFFIX)) {
        removeQuietly(entry.name);
      }
    }
  }
  const file = new File(Paths.cache, name);
  await file.write(text);
  try {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      UTI: 'public.json',
      dialogTitle: name,
    });
  } finally {
    removeQuietly(name);
  }
}
