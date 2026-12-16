import { AppError } from '../../common/errors.js';

export type ImageKitUpload = { fileId: string; url: string };

export class ImageKitStorage {
  constructor(private readonly privateKey: string, private readonly fetcher: typeof fetch = fetch) {}

  async upload(input: { buffer: Buffer; mime: string; fileName: string; folder: string }): Promise<ImageKitUpload> {
    const form = new FormData();
    form.set('file', new Blob([input.buffer], { type: input.mime }), input.fileName);
    form.set('fileName', input.fileName);
    form.set('folder', input.folder);
    form.set('useUniqueFileName', 'true');
    const response = await this.fetcher('https://upload.imagekit.io/api/v1/files/upload', {
      method: 'POST',
      headers: { authorization: this.authorization() },
      body: form,
    });
    const body = await response.json().catch(() => ({})) as { fileId?: string; url?: string; message?: string; help?: string };
    if (!response.ok || !body.fileId || !body.url) {
      throw new AppError(502, 'IMAGE_PROVIDER_ERROR', body.message ?? 'ImageKit could not store the product image.');
    }
    return { fileId: body.fileId, url: body.url };
  }

  async delete(fileId: string): Promise<void> {
    const response = await this.fetcher(`https://api.imagekit.io/v1/files/${encodeURIComponent(fileId)}`, {
      method: 'DELETE',
      headers: { authorization: this.authorization() },
    });
    if (!response.ok && response.status !== 404) {
      throw new AppError(502, 'IMAGE_PROVIDER_ERROR', 'ImageKit could not remove the previous product image.');
    }
  }

  private authorization() {
    return `Basic ${Buffer.from(`${this.privateKey}:`).toString('base64')}`;
  }
}
