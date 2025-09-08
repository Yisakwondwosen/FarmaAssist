#!/usr/bin/env python
import os
import sys
import django

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'agrismart.settings')
sys.path.append('.')
django.setup()

from api.views import send_sms

# Test SMS sending
print("Testing SMS sending...")
result = send_sms('+251945395959', 'Test SMS from AgriSmart Advisor - Script Test!')
print(f'SMS send result: {result}')
