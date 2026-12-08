// All AWS S3 code lives here. The bucket stays private: images are only
// reachable through short-lived pre-signed URLs.
const { S3Client, PutObjectCommand, GetObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');

// Credentials are read from AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY automatically.
const s3 = new S3Client({ region: process.env.AWS_REGION });

async function uploadImage(key, buffer, contentType) {
  await s3.send(new PutObjectCommand({
    Bucket: process.env.S3_BUCKET,
    Key: key,
    Body: buffer,
    ContentType: contentType,
  }));
}

// URL that works for 5 minutes (a fresh one is made on every request).
function presignedUrl(key) {
  return getSignedUrl(s3, new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key }), { expiresIn: 300 });
}

module.exports = { uploadImage, presignedUrl };
