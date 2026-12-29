import uuid

from django.db import models


class TimeStampedModel(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class AnalyticsEvent(TimeStampedModel):
    event_type = models.CharField(max_length=100, db_index=True)
    session_id = models.CharField(max_length=120, blank=True)
    currency = models.CharField(max_length=3, default="INR")
    revenue_minor = models.PositiveBigIntegerField(default=0)
    properties = models.JSONField(default=dict, blank=True)

    class Meta:
        db_table = "analytics_events"
        ordering = ["-created_at"]
