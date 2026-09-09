import { env } from '../config/env';
import { uploadAdminAsset } from './cityCenterGateway';

/**
 * Media upload — how an image gets from the admin interface into the site.
 *
 * Production rule: an uploaded image is POSTed to the media API, which stores it and
 * returns a public URL. Only that URL is written into the customization config. Image
 * bytes are never inlined into the config as a data URL, because the config is fetched
 * on every cold load by every customer.
 *
 * `LocalPreviewMediaAdapter` exists for design-time work before the media API is up. It
 * produces a data URL that lives in the browser only, refuses to run in a production
 * build, and reports `persistent: false` so the admin interface can say so on screen.
 */

export interface UploadedMedia {
  /** Public URL to store in the config. */
  url: string;
  id?: string;
  width?: number;
  height?: number;
  bytes?: number;
}

export interface MediaUploadAdapter {
  readonly kind: 'local-preview' | 'http';
  /** false = the result is not stored anywhere a customer can reach. */
  readonly persistent: boolean;
  upload(file: File, slot: string): Promise<UploadedMedia>;
  remove(id: string): Promise<void>;
}

export class LocalPreviewMediaAdapter implements MediaUploadAdapter {
  readonly kind = 'local-preview' as const;
  readonly persistent = false;
  async upload(file: File): Promise<UploadedMedia> {
    if (env.isProduction) {
      throw new Error(
        'City Center: image upload is not configured. Set VITE_MEDIA_SOURCE=api and VITE_MEDIA_API_URL — '
        + 'the local preview adapter never runs in production.',
      );
    }
    const url = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read the file'));
      reader.onload = () => resolve(String(reader.result));
      reader.readAsDataURL(file);
    });
    return { url, bytes: file.size };
  }
  async remove() { /* nothing is stored */ }
}

export class HttpMediaUploadAdapter implements MediaUploadAdapter {
  readonly kind = 'http' as const;
  readonly persistent = true;
  async upload(file: File, slot: string): Promise<UploadedMedia> {
    return uploadAdminAsset(file, slot);
  }
  async remove(): Promise<void> { /* old immutable uploads are garbage-collected server-side */ }
}

export const mediaUploadAdapter: MediaUploadAdapter =
  env.mediaSource === 'api' && env.mediaApiUrl ? new HttpMediaUploadAdapter() : new LocalPreviewMediaAdapter();
