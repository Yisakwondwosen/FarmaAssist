#!/usr/bin/env python
import os
import sys
import django
import requests

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'agrismart.settings')
sys.path.append('.')
django.setup()

from api.views import send_sms

# Test SMS sending
print("Testing SMS sending...")
result = send_sms('+251945395959', 'Test SMS from AgriSmart Advisor - Debug Test!')
print(f'SMS send result: {result}')

# Let's also test the API directly to see the raw response
print("\nTesting TextBee API directly...")
TEXTBEE_API_KEY = '3a29a4a9-d965-4135-9a7b-33128324efae'
TEXTBEE_DEVICE_ID = '68bef08ec3eec747843ebe12'
TEXTBEE_BASE_URL = 'https://api.textbee.dev/api/v1'

url = f"{TEXTBEE_BASE_URL}/gateway/devices/{TEXTBEE_DEVICE_ID}/send-sms"
headers = {
    'x-api-key': TEXTBEE_API_KEY,
    'Content-Type': 'application/json'
}
payload = {
    'recipients': ['+251945395959'],
    'message': 'Direct API test message'
}

response = requests.post(url, json=payload, headers=headers)
print(f"Status Code: {response.status_code}")
print(f"Response Text: {response.text}")

try:
    response_data = response.json()
    print(f"Parsed JSON: {response_data}")
    print(f"Success value: {response_data.get('data', {}).get('success')}")
    print(f"Success type: {type(response_data.get('data', {}).get('success'))}")
except Exception as e:
    print(f"JSON parsing error: {e}")
