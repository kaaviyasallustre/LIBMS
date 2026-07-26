import os
import boto3
from flask import current_app

def upload_to_s3(file_path, object_name=None):
    """ Uploads a file to an S3 bucket """
    access_key = current_app.config.get('AWS_ACCESS_KEY_ID')
    secret_key = current_app.config.get('AWS_SECRET_ACCESS_KEY')
    bucket = current_app.config.get('AWS_S3_BUCKET')

    if not all([access_key, secret_key, bucket]):
        return False, "AWS credentials not fully configured in environment variables."

    if object_name is None:
        object_name = os.path.basename(file_path)

    try:
        s3_client = boto3.client(
            's3',
            aws_access_key_id=access_key,
            aws_secret_access_key=secret_key
        )
        s3_client.upload_file(file_path, bucket, object_name)
        url = f"https://{bucket}.s3.amazonaws.com/{object_name}"
        return True, url
    except Exception as e:
        return False, str(e)
