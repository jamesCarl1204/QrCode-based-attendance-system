const crypto = require('crypto');
const { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');

const s3 = new S3Client({
  region: process.env.B2_REGION,
  endpoint: process.env.B2_ENDPOINT,
  credentials: {
    accessKeyId: process.env.B2_KEY_ID,
    secretAccessKey: process.env.B2_APP_KEY,
  },
});

const Bucket = () => process.env.B2_BUCKET;

// Checks the real file bytes, not the extension
function detectType(buf) {
  if (buf.length < 4) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { mime: 'image/jpeg', ext: 'jpg' };
  if (buf[0] === 0x89 && buf.toString('ascii', 1, 4) === 'PNG') return { mime: 'image/png', ext: 'png' };
  if (buf.toString('ascii', 0, 4) === '%PDF') return { mime: 'application/pdf', ext: 'pdf' };
  return null;
}

// Presigned PUT URL, then upload with Node's built-in fetch
async function uploadDocument(buffer, { mime, ext }) {
  const key = `student-docs/${crypto.randomUUID()}.${ext}`;

  const url = await getSignedUrl(
    s3,
    new PutObjectCommand({ Bucket: Bucket(), Key: key, ContentType: mime }),
    { expiresIn: 300 }
  );

  const res = await fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': mime },
    body: buffer,
    signal: AbortSignal.timeout(30000),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`B2 upload failed ${res.status}: ${text}`);
  }
  return key;
}

const getDocumentUrl = (key) =>
  getSignedUrl(s3, new GetObjectCommand({ Bucket: Bucket(), Key: key }), { expiresIn: 300 });

const deleteDocument = (key) =>
  s3.send(new DeleteObjectCommand({ Bucket: Bucket(), Key: key }))
    .catch((e) => console.error('B2 delete error:', e.message));

module.exports = { detectType, uploadDocument, getDocumentUrl, deleteDocument };