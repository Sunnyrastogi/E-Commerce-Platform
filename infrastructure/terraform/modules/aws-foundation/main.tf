terraform {
  required_version = ">= 1.7.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

variable "environment" {
  type = string
}

variable "project_name" {
  type    = string
  default = "kinetik-ecommerce"
}

resource "aws_ecs_cluster" "main" {
  name = "${var.project_name}-${var.environment}"
  setting {
    name  = "containerInsights"
    value = "enabled"
  }
}

resource "aws_s3_bucket" "product_media" {
  bucket = "${var.project_name}-${var.environment}-media"
}

resource "aws_s3_bucket_public_access_block" "product_media" {
  bucket                  = aws_s3_bucket.product_media.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_sqs_queue" "domain_events_dlq" {
  name                      = "${var.project_name}-${var.environment}-events-dlq"
  message_retention_seconds = 1209600
}

resource "aws_sqs_queue" "domain_events" {
  name                       = "${var.project_name}-${var.environment}-events"
  visibility_timeout_seconds = 60
  redrive_policy = jsonencode({
    deadLetterTargetArn = aws_sqs_queue.domain_events_dlq.arn
    maxReceiveCount     = 5
  })
}

output "ecs_cluster_arn" {
  value = aws_ecs_cluster.main.arn
}

output "media_bucket_name" {
  value = aws_s3_bucket.product_media.id
}

output "events_queue_url" {
  value = aws_sqs_queue.domain_events.id
}
