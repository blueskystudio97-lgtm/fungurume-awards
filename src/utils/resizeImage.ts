/** Réduit une photo (max 1000 px, WebP) avant envoi : pages plus rapides sur mobile. */
export async function resizeImage(file: File, maxSize = 1000, quality = 0.85): Promise<File> {
  if (!file.type.startsWith('image/')) throw new Error('Le fichier doit être une image (JPG, PNG, WebP).');
  if (file.size > 15 * 1024 * 1024) throw new Error('Image trop lourde (15 Mo maximum).');

  const bitmap = await createImageBitmap(file);
  const ratio = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * ratio);
  const h = Math.round(bitmap.height * ratio);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, w, h);

  const blob: Blob | null = await new Promise((res) => canvas.toBlob(res, 'image/webp', quality));
  if (!blob) return file;
  return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webp', { type: 'image/webp' });
}
