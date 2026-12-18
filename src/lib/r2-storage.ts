import "server-only";
import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { eq } from "drizzle-orm";
import { getDatabase } from "@/db";
import { propertyImages } from "@/db/schema";

export const MAX_PROPERTY_IMAGE_BYTES = 8 * 1024 * 1024;
export const MAX_PROPERTY_IMAGES = 20;

const imageTypes = {
  "image/jpeg": { extension: "jpg", signature: (bytes: Buffer) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff },
  "image/png": { extension: "png", signature: (bytes: Buffer) => bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  "image/webp": { extension: "webp", signature: (bytes: Buffer) => bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP" },
} as const;

let client: S3Client | null = null;

function getStorageConfig() {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET_NAME;
  const publicBaseUrl = process.env.R2_PUBLIC_BASE_URL;

  if (!accountId || !accessKeyId || !secretAccessKey || !bucket || !publicBaseUrl) {
    return null;
  }

  let baseUrl: URL;
  try {
    baseUrl = new URL(publicBaseUrl);
  } catch {
    return null;
  }
  if (
    !/^[a-f\d]{32}$/i.test(accountId) ||
    baseUrl.protocol !== "https:" ||
    baseUrl.username ||
    baseUrl.password
  ) {
    return null;
  }

  client ??= new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    forcePathStyle: true,
    credentials: { accessKeyId, secretAccessKey },
  });

  return {
    client,
    bucket,
    publicBaseUrl: publicBaseUrl.replace(/\/+$/, ""),
  };
}

export function isR2StorageConfigured() {
  return getStorageConfig() !== null;
}

export function identifyImageType(bytes: Buffer) {
  for (const [mimeType, details] of Object.entries(imageTypes)) {
    if (details.signature(bytes)) {
      return { mimeType, extension: details.extension };
    }
  }
  return null;
}

export async function uploadPropertyImageObject(
  propertyId: string,
  bytes: Buffer,
  mimeType: string,
) {
  const config = getStorageConfig();
  if (!config) throw new Error("Safeknap property image storage is not configured.");

  const type = imageTypes[mimeType as keyof typeof imageTypes];
  if (!type) throw new Error("This image format is not supported.");

  const objectKey = `properties/${propertyId}/${crypto.randomUUID()}.${type.extension}`;
  await config.client.send(
    new PutObjectCommand({
      Bucket: config.bucket,
      Key: objectKey,
      Body: bytes,
      ContentLength: bytes.byteLength,
      ContentType: mimeType,
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );

  const publicUrl = `${config.publicBaseUrl}/${objectKey
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;
  return { objectKey, publicUrl };
}

export async function deletePropertyImageObject(objectKey: string) {
  const config = getStorageConfig();
  if (!config) throw new Error("Safeknap property image storage is not configured.");
  if (!objectKey.startsWith("properties/") || objectKey.includes("..")) {
    throw new Error("The property image storage key is invalid.");
  }
  await config.client.send(
    new DeleteObjectCommand({ Bucket: config.bucket, Key: objectKey }),
  );
}

export async function loadPropertyImages(propertyId: string) {
  return getDatabase()
    .select({
      id: propertyImages.id,
      url: propertyImages.publicUrl,
      altText: propertyImages.altText,
      sortOrder: propertyImages.sortOrder,
      isCover: propertyImages.isCover,
    })
    .from(propertyImages)
    .where(eq(propertyImages.propertyId, propertyId))
    .orderBy(propertyImages.sortOrder);
}
