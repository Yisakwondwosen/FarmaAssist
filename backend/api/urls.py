from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import FarmViewSet, WeatherViewSet, AdviceViewSet, AlertViewSet, SMSViewSet, ReportViewSet

router = DefaultRouter()
router.register(r'farms', FarmViewSet)
router.register(r'weather', WeatherViewSet, basename='weather')
router.register(r'advice', AdviceViewSet, basename='advice')
router.register(r'alerts', AlertViewSet, basename='alerts')
router.register(r'sms', SMSViewSet, basename='sms')
router.register(r'reports', ReportViewSet, basename='reports')

urlpatterns = [
    path('', include(router.urls)),
]
