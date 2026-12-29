import uuid

from django.db import models


class TimeStampedModel(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class NotificationTemplate(TimeStampedModel):
    code = models.SlugField(max_length=80, unique=True)
    channel = models.CharField(max_length=20, default="EMAIL")  # EMAIL, SMS, WHATSAPP
    subject = models.CharField(max_length=200)
    body_template = models.TextField()
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "notifications_templates"


class NotificationLog(TimeStampedModel):
    idempotency_key = models.CharField(max_length=200, unique=True)
    template_code = models.CharField(max_length=80)
    recipient = models.CharField(max_length=200)
    channel = models.CharField(max_length=20, default="EMAIL")
    rendered_subject = models.CharField(max_length=200, blank=True)
    rendered_body = models.TextField(blank=True)
    status = models.CharField(max_length=20, default="QUEUED")  # QUEUED, SENT, FAILED

    class Meta:
        db_table = "notifications_logs"
