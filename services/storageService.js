const crypto = require('crypto');
const { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const { Upload } = require('@aws-sdk/lib-storage');

const s3 = new S3Client({
  region: process.env.B2_REGION,
  endpoint: process.env.B2_ENDPOINT,
  credentials: { accessKeyId: process.env.B2_KEY_ID, secretAccessKey: process.env.B2_APP_KEY },
  // needed for Backblaze with newer AWS SDK versions
  requestChecksumCalculation: 'WHEN_REQUIRED',
  responseChecksumValidation: 'WHEN_REQUIRED',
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


async function uploadDocument(buffer, { mime, ext }) {
  const key = `student-docs/${crypto.randomUUID()}.${ext}`;
  await new Upload({
    client: s3,
    params: { Bucket: Bucket(), Key: key, Body: buffer, ContentType: mime },
  }).done();
  return key;
}

const getDocumentUrl = (key) =>
  getSignedUrl(s3, new GetObjectCommand({ Bucket: Bucket(), Key: key }), { expiresIn: 300 });

const deleteDocument = (key) =>
  s3.send(new DeleteObjectCommand({ Bucket: Bucket(), Key: key })).catch((e) => console.error('B2 delete error:', e.message));


module.exports = { detectType, uploadDocument, getDocumentUrl, deleteDocument };