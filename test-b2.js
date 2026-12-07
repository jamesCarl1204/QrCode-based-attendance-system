require('dotenv').config();
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');

const s3 = new S3Client({
  region: process.env.B2_REGION,
  endpoint: process.env.B2_ENDPOINT,
  credentials: { accessKeyId: process.env.B2_KEY_ID, secretAccessKey: process.env.B2_APP_KEY },
});

(async () => {
  try {
    await s3.send(new PutObjectCommand({
      Bucket: process.env.B2_BUCKET,
      Key: 'test/hello.txt',
      Body: 'hello world',
      ContentType: 'text/plain',
    }));
    console.log('OK: upload worked');
  } catch (e) {
    console.error('FAILED:', e.name, e.message);
  }
})();