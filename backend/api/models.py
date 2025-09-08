from django.db import models

class Farm(models.Model):
    name = models.CharField(max_length=100)
    lat = models.FloatField()
    lon = models.FloatField()
    soil_type = models.CharField(max_length=50)
    crop_type = models.CharField(max_length=50)
    phone_number = models.CharField(max_length=20, blank=True, null=True)

    def __str__(self):
        return self.name

class Weather(models.Model):
    farm = models.ForeignKey(Farm, on_delete=models.CASCADE)
    temperature = models.FloatField()
    humidity = models.FloatField()
    rain = models.FloatField()
    wind_speed = models.FloatField()
    timestamp = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Weather for {self.farm.name} at {self.timestamp}"

class Advice(models.Model):
    farm = models.ForeignKey(Farm, on_delete=models.CASCADE)
    advice_text = models.TextField()
    summary = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Advice for {self.farm.name} at {self.created_at}"
