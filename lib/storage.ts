import "server-only";
import { AwsClient } from "aws4fetch";

// STORAGE_* wins, because some hosts (such as Vercel) use the AWS_* names for themselves.
const env = (name: string, aws: string) => process.env[`STORAGE_${name}`] ?? process.env[aws] ?? "";
const client = () => new AwsClient({ accessKeyId: env("ACCESS_KEY_ID", "AWS_ACCESS_KEY_ID"), secretAccessKey: env("SECRET_ACCESS_KEY", "AWS_SECRET_ACCESS_KEY"), region: env("REGION", "AWS_REGION"), service: "s3" });
const url = (key: string) => `${env("ENDPOINT", "AWS_ENDPOINT_URL_S3").replace(/\/$/, "")}/uploads/${key}`;

// Signs here, then sends the bytes with plain fetch. Next's fetch turns a signed Request's body into a stream, which storage refuses.
async function send(key: string, method: "GET" | "PUT" | "DELETE", body?: Uint8Array<ArrayBuffer>) {
  const { headers } = await client().sign(url(key), { method, body, headers: body && { "content-type": "image/webp" } });
  return fetch(url(key), { method, body, headers, cache: "no-store", signal: AbortSignal.timeout(20_000) });
}

/** The bucket is private. Only call these after checking who is asking. */
export async function putFile(key: string, body: Uint8Array<ArrayBuffer>) {
  const r = await send(key, "PUT", body);
  if (!r.ok) throw new Error(`Storage upload failed (${r.status})`);
}
export async function getFile(key: string) {
  const r = await send(key, "GET");
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`Storage read failed (${r.status})`);
  return r.body;
}
export async function deleteFile(key: string) {
  const r = await send(key, "DELETE");
  if (!r.ok && r.status !== 404) console.error(`Storage delete failed (${r.status})`);
}
