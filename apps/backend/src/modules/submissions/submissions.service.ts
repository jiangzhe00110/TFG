import { Injectable } from '@nestjs/common';
import { Client } from 'minio';

@Injectable()
export class SubmissionsService {
  private readonly minio: Client;
  private readonly bucket: string;
  private readonly publicBase?: URL;

  constructor() {
    const accessKey = process.env.MINIO_ACCESS_KEY || 'minioadmin';
    const secretKey = process.env.MINIO_SECRET_KEY || 'minioadmin';
    const internalEndPoint = process.env.MINIO_ENDPOINT || '127.0.0.1';
    const internalPort = Number(process.env.MINIO_PORT || 9000);

    this.minio = new Client({
      endPoint: internalEndPoint,
      port: internalPort,
      useSSL: false,
      accessKey,
      secretKey,
    });
    this.bucket = process.env.MINIO_BUCKET || 'thesis';

    const publicUrl = process.env.MINIO_PUBLIC_URL;
    if (publicUrl) {
      try {
        this.publicBase = new URL(publicUrl);
      } catch (err) {
        console.warn(
          '[SubmissionsService] Invalid MINIO_PUBLIC_URL, will use internal host in presigned URLs:',
          publicUrl,
          err,
        );
      }
    }
  }

  private rewriteToPublic(url: string) {
    if (!this.publicBase) return url;
    try {
      const signed = new URL(url);
      signed.protocol = this.publicBase.protocol;
      signed.hostname = this.publicBase.hostname;
      signed.port = this.publicBase.port;
      return signed.toString();
    } catch {
      return url;
    }
  }

  async getUploadUrl(objectName: string) {
    const url = await this.minio.presignedPutObject(this.bucket, objectName, 24 * 60 * 60);
    return { url: this.rewriteToPublic(url), key: objectName };
  }

  async getDownloadUrl(objectName: string) {
    const url = await this.minio.presignedGetObject(this.bucket, objectName, 24 * 60 * 60);
    return { url: this.rewriteToPublic(url), key: objectName };
  }
}
