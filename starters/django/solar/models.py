from django.db import models


class Output(models.Model):
    """Solar electricity one country made in one year, in terawatt-hours."""

    country = models.CharField(max_length=60)
    year = models.PositiveSmallIntegerField()
    twh = models.FloatField()

    class Meta:
        constraints = [models.UniqueConstraint(fields=["country", "year"], name="one_row_a_year")]
