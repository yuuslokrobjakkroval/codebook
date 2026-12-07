import type { Binary, Db } from 'mongodb';

/** Upper bound for a stored photo. The browser resizes to 256×256 first, which is far below this. */
export const MAX_AVATAR_BYTES = 512 * 1024;

export type AvatarDoc = {
  _id: string; // Better Auth user id
  data: Binary;
  contentType: 'image/png' | 'image/jpeg' | 'image/webp';
  updatedAt: Date;
};

export function avatarCollection(db: Db) {
  return db.collection<AvatarDoc>('avatars');
}

/** Identify an image by its magic bytes. Returns undefined for anything else. */
export function sniffImageType(bytes: Uint8Array): AvatarDoc['contentType'] | undefined {
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.subarray(start, end));
  if (bytes[0] === 0x89 && ascii(1, 4) === 'PNG') return 'image/png';
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'image/webp';
  return undefined;
}
