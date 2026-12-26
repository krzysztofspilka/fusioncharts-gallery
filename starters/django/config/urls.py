from django.urls import path

from solar.views import show_year

urlpatterns = [
    path("", show_year, name="latest"),
    path("<int:year>/", show_year, name="year"),
]
