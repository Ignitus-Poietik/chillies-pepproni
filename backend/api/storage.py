import mimetypes
import os
import uuid
import boto3
from botocore.config import Config
from django.conf import settings as django_settings
from django.core.files.storage import default_storage


ALLOWED_IMAGE_EXTENSIONS = {'.jpg', '.jpeg', '.png', '.webp'}
CONTENT_TYPE_MAP = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
}
MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB


def is_neon_storage_configured():
    return bool(
        getattr(django_settings, 'AWS_ACCESS_KEY_ID', '')
        and getattr(django_settings, 'AWS_SECRET_ACCESS_KEY', '')
        and getattr(django_settings, 'AWS_ENDPOINT_URL_S3', '')
    )


def get_s3_client():
    """
    Returns a boto3 S3 client configured for Neon Object Storage
    (path-style addressing + SigV4 as required by Neon).
    """
    return boto3.client(
        's3',
        endpoint_url=django_settings.AWS_ENDPOINT_URL_S3,
        aws_access_key_id=django_settings.AWS_ACCESS_KEY_ID,
        aws_secret_access_key=django_settings.AWS_SECRET_ACCESS_KEY,
        region_name=getattr(django_settings, 'AWS_REGION', 'us-east-2') or 'us-east-2',
        config=Config(
            signature_version='s3v4',
            s3={'addressing_style': 'path'},
        ),
    )


def upload_dish_image(image_file):
    """
    Uploads a dish photo to Neon Object Storage (public_read bucket) when configured,
    or falls back to local MEDIA_ROOT storage when running offline without S3 credentials.

    Returns (public_url: str, key: str, backend_name: str).
    """
    ext = os.path.splitext(image_file.name or '')[1].lower()
    if ext not in ALLOWED_IMAGE_EXTENSIONS:
        raise ValueError('Only JPG, PNG, and WebP images are supported.')

    if getattr(image_file, 'size', 0) > MAX_IMAGE_BYTES:
        raise ValueError('Image file exceeds the 5 MB maximum upload size.')

    key = f"dishes/{uuid.uuid4().hex[:16]}{ext}"
    content_type = (
        CONTENT_TYPE_MAP.get(ext)
        or getattr(image_file, 'content_type', None)
        or mimetypes.guess_type(key)[0]
        or 'application/octet-stream'
    )

    if is_neon_storage_configured():
        bucket = getattr(django_settings, 'NEON_STORAGE_BUCKET', 'assets') or 'assets'
        endpoint = django_settings.AWS_ENDPOINT_URL_S3.rstrip('/')
        client = get_s3_client()
        image_file.seek(0)
        client.put_object(
            Bucket=bucket,
            Key=key,
            Body=image_file.read(),
            ContentType=content_type,
            CacheControl='public, max-age=31536000, immutable',
        )
        public_url = f"{endpoint}/{bucket}/{key}"
        return public_url, key, 'neon-object-storage'

    saved_path = default_storage.save(key, image_file)
    return f"/media/{saved_path}", saved_path, 'local'
