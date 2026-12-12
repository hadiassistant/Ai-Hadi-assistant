import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { storage } from '../lib/firebase';

export interface UploadedCloudMedia {
  url: string;
  storagePath: string;
}

/**
 * Upload an image, video, PDF, or binary file directly to Firebase Storage
 * so it gets a permanent HTTPS download URL accessible across every device.
 */
export async function uploadMediaToCloudStorage(
  file: File,
  folder: 'broadcast' | 'movies' | 'books' | 'docs' | 'photo_edits'
): Promise<UploadedCloudMedia> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
  const storagePath = `hadi_assistant/${folder}/${Date.now()}_${safeName}`;
  const storageRef = ref(storage, storagePath);

  await uploadBytes(storageRef, file, {
    contentType: file.type || 'application/octet-stream',
  });
  const url = await getDownloadURL(storageRef);
  return { url, storagePath };
}
