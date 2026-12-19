const { S3Client, PutObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');
const region = process.env.AWS_REGION || 'ap-south-1';
const s3 = new S3Client({ region });

async function uploadImage(file, folder) {
  if (!process.env.AWS_S3_BUCKET) return null;
  const key = `${folder}/${Date.now()}-${Math.round(Math.random() * 1e9)}-${file.originalname}`;
  await s3.send(new PutObjectCommand({ Bucket: process.env.AWS_S3_BUCKET, Key: key, Body: file.buffer, ContentType: file.mimetype }));
  return key;
}

async function deleteImage(key) {
  if (key && process.env.AWS_S3_BUCKET) {
    await s3.send(new DeleteObjectCommand({ Bucket: process.env.AWS_S3_BUCKET, Key: key }));
  }
}

function getImageUrl(key) {
  if (!key) return '';
  if (/^https?:\/\//.test(key)) return key;
  if (!process.env.AWS_S3_BUCKET) return '';
  return `https://${process.env.AWS_S3_BUCKET}.s3.${process.env.AWS_REGION || 'ap-south-1'}.amazonaws.com/${key}`;
}

module.exports = { uploadImage, deleteImage, getImageUrl };
