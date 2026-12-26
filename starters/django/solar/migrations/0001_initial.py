from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True
    dependencies = []

    operations = [
        migrations.CreateModel(
            name="Output",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("country", models.CharField(max_length=60)),
                ("year", models.PositiveSmallIntegerField()),
                ("twh", models.FloatField()),
            ],
            options={"constraints": [models.UniqueConstraint(fields=("country", "year"), name="one_row_a_year")]},
        ),
    ]
