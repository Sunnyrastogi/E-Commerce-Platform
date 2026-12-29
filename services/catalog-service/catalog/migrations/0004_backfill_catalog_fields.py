from django.db import migrations
from django.utils.text import slugify


def backfill_catalog_fields(apps, schema_editor):
    ProductOption = apps.get_model("catalog", "ProductOption")
    ProductOptionValue = apps.get_model("catalog", "ProductOptionValue")
    ProductVariant = apps.get_model("catalog", "ProductVariant")
    VariantOptionValue = apps.get_model("catalog", "VariantOptionValue")

    for option in ProductOption.objects.filter(code="").iterator():
        option.code = slugify(option.name)[:100]
        option.save(update_fields=["code"])

    for opt_value in ProductOptionValue.objects.filter(code="").iterator():
        opt_value.code = slugify(opt_value.value)[:100]
        opt_value.save(update_fields=["code"])

    for selection in VariantOptionValue.objects.filter(option__isnull=True).select_related(
        "option_value"
    ):
        selection.option_id = selection.option_value.option_id
        selection.save(update_fields=["option"])

    for variant in ProductVariant.objects.filter(combination_key="").iterator():
        value_ids = list(
            VariantOptionValue.objects.filter(variant_id=variant.pk).values_list(
                "option_value_id", flat=True
            )
        )
        if value_ids:
            variant.combination_key = "|".join(sorted({str(value_id) for value_id in value_ids}))
            variant.save(update_fields=["combination_key"])


def noop_reverse(apps, schema_editor):
    # Backfilled values remain valid if rolling back the NOT NULL enforcement step.
    pass


class Migration(migrations.Migration):
    dependencies = [
        ("catalog", "0003_expand_catalog_domain"),
    ]

    operations = [
        migrations.RunPython(backfill_catalog_fields, reverse_code=noop_reverse),
    ]
