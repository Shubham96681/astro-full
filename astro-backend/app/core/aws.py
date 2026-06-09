import boto3
from app.core.config import settings

# Initialize AWS DynamoDB
dynamodb = boto3.resource(
    "dynamodb",
    region_name=settings.AWS_DEFAULT_REGION,
    aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
    aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY
)

sessions_table = dynamodb.Table("sessions")
messages_table = dynamodb.Table("messages")