from django.shortcuts import render
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Farm, Weather, Advice
from .serializers import FarmSerializer, WeatherSerializer, AdviceSerializer
from .yield_projection import train_yield_model, predict_yield
import requests
from django.conf import settings
from datetime import datetime
import hmac
import hashlib
import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator

# SMS Configuration
TEXTBEE_API_KEY = getattr(settings, 'TEXTBEE_API_KEY', '')
TEXTBEE_DEVICE_ID = getattr(settings, 'TEXTBEE_DEVICE_ID', '')
TEXTBEE_SIGNING_SECRET = getattr(settings, 'TEXTBEE_SIGNING_SECRET', '')
TEXTBEE_BASE_URL = 'https://api.textbee.dev/api/v1'

def verify_textbee_signature(request):
    """Verify TextBee webhook signature"""
    signature = request.META.get('HTTP_X_SIGNATURE')
    if not signature:
        return False

    payload = json.dumps(request.POST.dict() if request.POST else json.loads(request.body.decode('utf-8')))
    expected_signature = f"sha256={hmac.new(TEXTBEE_SIGNING_SECRET.encode(), payload.encode(), hashlib.sha256).hexdigest()}"

    return hmac.compare_digest(signature, expected_signature)

def send_sms(recipient, message):
    """Send SMS using TextBee API"""
    try:
        # Ensure recipient has proper format (add + if missing for international numbers)
        if recipient and not recipient.startswith('+'):
            recipient = f"+{recipient}"

        url = f"{TEXTBEE_BASE_URL}/gateway/devices/{TEXTBEE_DEVICE_ID}/send-sms"
        headers = {
            'x-api-key': TEXTBEE_API_KEY,
            'Content-Type': 'application/json'
        }
        payload = {
            'recipients': [recipient],
            'message': message
        }

        print(f"Sending SMS to {recipient}: {message[:50]}...")

        response = requests.post(url, json=payload, headers=headers)

        if response.status_code in [200, 201]:
            try:
                response_data = response.json()
                if response_data.get('data', {}).get('success') == True:
                    print(f"SMS queued successfully to {recipient}")
                    return True
                else:
                    print(f"SMS failed to queue to {recipient}: {response.text}")
                    return False
            except json.JSONDecodeError:
                # Handle malformed JSON from TextBee API
                response_text = response.text
                if '"success":true' in response_text and '"message":"SMS added to queue' in response_text:
                    print(f"SMS queued successfully to {recipient} (malformed JSON)")
                    return True
                else:
                    print(f"SMS failed to send to {recipient}: {response_text}")
                    return False
        else:
            print(f"Failed to send SMS to {recipient}: {response.text}")
            return False

    except Exception as e:
        print(f"Error sending SMS to {recipient}: {str(e)}")
        return False

def amharic_to_english(text):
    """Convert common Amharic farming terms to English"""
    translation_map = {
        'ጤፍ': 'Teff',
        'ስንዴ': 'Wheat',
        'ሽንኩርት': 'Onion',
        'ቲማቲም': 'Tomato',
        'ድንች': 'Potato',
        'ማር': 'Honey',
        'ቡና': 'Coffee',
        'በቆሎ': 'Corn',
        'ምስር': 'Lentils',
        'ዳቦ': 'Bread',
        'ነጭ ሽንኩርት': 'Garlic',
        'ባቄላ': 'Beans'
    }

    for amharic, english in translation_map.items():
        text = text.replace(amharic, english)

    return text

def send_sms_to_farm(farm, message, language='english'):
    """Send SMS to a farm's registered phone number with language support"""
    if not farm.phone_number:
        print(f"No phone number available for farm {farm.name}")
        return False

    # Language-specific prefixes
    language_prefixes = {
        'amharic': 'እርሻ ምክር: ',
        'oromifa': 'Qajeelfama Warraa: ',
        'tigrigna': 'ምክሮ እርሻ: ',
        'english': 'Farm Alert: '
    }

    prefix = language_prefixes.get(language.lower(), language_prefixes['english'])
    full_message = f"{prefix}{message}"

    return send_sms(farm.phone_number, full_message)

class FarmViewSet(viewsets.ModelViewSet):
    queryset = Farm.objects.all()
    serializer_class = FarmSerializer

    @action(detail=True, methods=['get'])
    def projected_yield(self, request, pk=None):
        farm = self.get_object()
        
        # Get the latest weather for the farm
        latest_weather = Weather.objects.filter(farm=farm).order_by('-timestamp').first()
        
        if not latest_weather:
            return Response({"error": "No weather data available for this farm. Please fetch weather data first."}, status=status.HTTP_400_BAD_REQUEST)
            
        # Train the model
        model, encoder = train_yield_model()
        
        # Make a prediction
        predicted_yield = predict_yield(
            model,
            encoder,
            farm.crop_type,
            farm.soil_type,
            latest_weather.temperature,
            latest_weather.rain
        )
        
        return Response({"projected_yield": predicted_yield})

class WeatherViewSet(viewsets.ViewSet):
    @action(detail=False, methods=['get'])
    def get_weather(self, request):
        lat = request.query_params.get('lat')
        lon = request.query_params.get('lon')
        if not lat or not lon:
            return Response({"error": "lat and lon are required"}, status=status.HTTP_400_BAD_REQUEST)
        # Call OpenWeather API
        url = f"http://api.openweathermap.org/data/2.5/weather?lat={lat}&lon={lon}&appid={settings.OPENWEATHER_API_KEY}&units=metric"
        response = requests.get(url)
        if response.status_code != 200:
            return Response({"error": "Failed to fetch weather data"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        data = response.json()
        # Save to Weather model
        farm_id = request.query_params.get('farm_id')
        if farm_id:
            try:
                farm = Farm.objects.get(id=farm_id)
                weather = Weather.objects.create(
                    farm=farm,
                    temperature=data['main']['temp'],
                    humidity=data['main']['humidity'],
                    rain=data.get('rain', {}).get('1h', 0.0),
                    wind_speed=data['wind']['speed'],
                    timestamp=datetime.utcfromtimestamp(data['dt'])
                )
                weather.save()

                # Check for extreme weather conditions and send SMS alerts
                temp = data['main']['temp']
                rain = data.get('rain', {}).get('1h', 0.0)
                wind_speed = data['wind']['speed']

                alert_messages = []

                # Temperature alerts
                if temp > 35:
                    alert_messages.append(f"High temperature alert: {temp}°C - Take precautions for your crops")
                elif temp < 5:
                    alert_messages.append(f"Low temperature alert: {temp}°C - Protect crops from frost")

                # Rain alerts
                if rain > 10:
                    alert_messages.append(f"Heavy rain alert: {rain}mm - Prepare for flooding and soil erosion")

                # Wind alerts
                if wind_speed > 15:
                    alert_messages.append(f"High wind alert: {wind_speed}m/s - Secure your farm equipment")

                # Send SMS alerts for extreme conditions
                for alert_msg in alert_messages:
                    send_sms_to_farm(farm, alert_msg)

            except Farm.DoesNotExist:
                pass
        return Response({
            "temperature": data['main']['temp'],
            "humidity": data['main']['humidity'],
            "rain": data.get('rain', {}).get('1h', 0.0),
            "wind_speed": data['wind']['speed']
        })

    @action(detail=False, methods=['get'])
    def weather_history(self, request):
        farm_id = request.query_params.get('farm_id')
        if not farm_id:
            return Response({"error": "farm_id is required"}, status=status.HTTP_400_BAD_REQUEST)
        
        weather_data = Weather.objects.filter(farm_id=farm_id).order_by('timestamp')
        serializer = WeatherSerializer(weather_data, many=True)
        return Response(serializer.data)

class AdviceViewSet(viewsets.ViewSet):
    def list(self, request):
        queryset = Advice.objects.all().order_by('-created_at')
        serializer = AdviceSerializer(queryset, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['post'])
    def generate_advice(self, request):
        farm_id = request.data.get('farm_id')
        crop = request.data.get('crop')
        soil_type = request.data.get('soil_type')
        weather = request.data.get('weather')
        language = request.data.get('language', 'english')  # Default to English
        if not all([farm_id, crop, soil_type, weather]):
            return Response({"error": "Missing parameters"}, status=status.HTTP_400_BAD_REQUEST)
        try:
            farm = Farm.objects.get(id=farm_id)
        except Farm.DoesNotExist:
            return Response({"error": "Farm not found"}, status=status.HTTP_404_NOT_FOUND)

        # Language-specific instructions
        language_instructions = {
            'amharic': "እባክዎ ምክሮን በአማርኛ ቋንቋ ያስተላልፉ። ለአማርኛ ተናጋሪ እርሻ ምክሮን በቀላል እና ተግባራዊ ቋንቋ ያስተላልፉ።",
            'oromifa': "Mee qajeelfama kanaaf qajeelfama oromiffaatiin kenni. Qajeelfama warraa oromiffaa irratti hundaa'u, salphaa fi hojii irratti xiyyeeffate kennuudhaan.",
            'tigrigna': "ብትግርኛ ቋንቋ ምክሮ ኣብ ልዕሊ እዩ። ንምግባር ምክሮ ኣብ ቀላል ቋንቋ ንተናጋሪ ትግርኛ ክትህቦ እዩ።",
            'english': "Provide the advice in English language."
        }

        lang_instruction = language_instructions.get(language.lower(), language_instructions['english'])

        # Call Groq AI API with weather-focused prompt
        prompt = f"""{lang_instruction}

As an agricultural expert, provide specific farming recommendations for {crop} crop with {soil_type} soil type.

Current weather conditions:
- Temperature: {weather.get('temperature', 'N/A')}°C
- Humidity: {weather.get('humidity', 'N/A')}%
- Rainfall: {weather.get('rain', 'N/A')} mm
- Wind Speed: {weather.get('wind_speed', 'N/A')} m/s

Please provide actionable advice considering these weather conditions, including:
1. Immediate actions needed based on current weather
2. Potential risks or opportunities from the weather
3. Best practices for this crop under these conditions
4. Any precautions or preparations needed

Keep the advice practical and specific to the current weather situation."""
        groq_api_key = settings.GROQ_API_KEY
        groq_url = "https://api.groq.com/openai/v1/chat/completions"
        headers = {"Authorization": f"Bearer {groq_api_key}", "Content-Type": "application/json"}
        payload = {
            "model": "llama-3.1-8b-instant",
            "messages": [{"role": "user", "content": prompt}]
        }
        groq_response = requests.post(groq_url, json=payload, headers=headers)
        if groq_response.status_code != 200:
            return Response({"error": "Failed to get advice from AI"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        advice_text = groq_response.json()['choices'][0]['message']['content']

        # Generate summary for farmer notification
        summary_prompt = f"""{lang_instruction}

Summarize this weather-based farming advice in 2-3 clear, actionable sentences for a farmer.
Focus on the most important immediate actions and weather-related recommendations: {advice_text}"""
        summary_payload = {
            "model": "llama-3.1-8b-instant",
            "messages": [{"role": "user", "content": summary_prompt}]
        }
        summary_response = requests.post(groq_url, json=summary_payload, headers=headers)
        summary_text = ""
        if summary_response.status_code == 200:
            summary_text = summary_response.json()['choices'][0]['message']['content']

        advice = Advice.objects.create(farm=farm, advice_text=advice_text, summary=summary_text)
        advice.save()

        # Send SMS notification with the summary if available
        if summary_text and farm.phone_number:
            send_sms_to_farm(farm, summary_text, language)

        return Response({"advice": advice_text, "summary": summary_text})

class SMSViewSet(viewsets.ViewSet):
    @action(detail=False, methods=['post'])
    def send_sms_to_farm(self, request):
        """Send SMS to a specific farm's phone number"""
        farm_id = request.data.get('farm_id')
        message = request.data.get('message')

        if not all([farm_id, message]):
            return Response({"error": "Missing farm_id or message"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            farm = Farm.objects.get(id=farm_id)
        except Farm.DoesNotExist:
            return Response({"error": "Farm not found"}, status=status.HTTP_404_NOT_FOUND)

        if not farm.phone_number:
            return Response({"error": "Farm does not have a phone number"}, status=status.HTTP_400_BAD_REQUEST)

        # Send SMS using TextBee API
        success = send_sms(farm.phone_number, message)

        if success:
            # Store the SMS as an advice entry for tracking
            advice = Advice.objects.create(
                farm=farm,
                advice_text=f"SMS ALERT: {message}",
                summary=f"SMS sent to {farm.phone_number}"
            )
            return Response({
                "status": "SMS sent successfully",
                "farm": farm.name,
                "phone": farm.phone_number
            })
        else:
            return Response({"error": "Failed to send SMS"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @method_decorator(csrf_exempt)
    @action(detail=False, methods=['post'])
    def receive_sms_webhook(self, request):
        """Handle incoming SMS webhooks from TextBee"""
        # Verify signature for security
        if not verify_textbee_signature(request):
            return Response({"error": "Invalid signature"}, status=status.HTTP_401_UNAUTHORIZED)

        try:
            data = json.loads(request.body.decode('utf-8'))
            sender = data.get('sender')
            message = data.get('message', '').strip()

            print(f"Incoming SMS from {sender}: {message}")

            # Process the incoming message (you can add custom logic here)
            # For example, translate Amharic terms
            translated_message = amharic_to_english(message)

            return Response({
                "status": "SMS received",
                "sender": sender,
                "original_message": message,
                "translated_message": translated_message
            })

        except Exception as e:
            print(f"Error processing SMS webhook: {str(e)}")
            return Response({"error": "Failed to process SMS"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class AlertViewSet(viewsets.ViewSet):
    def list(self, request):
        queryset = Advice.objects.filter(advice_text__startswith='ALERT:').order_by('-created_at')
        serializer = AdviceSerializer(queryset, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['post'])
    def send_alert(self, request):
        farm_id = request.data.get('farm_id')
        message = request.data.get('message')
        if not all([farm_id, message]):
            return Response({"error": "Missing parameters"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            farm = Farm.objects.get(id=farm_id)
        except Farm.DoesNotExist:
            return Response({"error": "Farm not found"}, status=status.HTTP_404_NOT_FOUND)

        # Send SMS alert if phone number is available
        sms_sent = False
        if farm.phone_number:
            sms_sent = send_sms(farm.phone_number, f"Farm Alert: {message}")

        # Store alert in database
        advice = Advice.objects.create(farm=farm, advice_text=f"ALERT: {message}")
        advice.save()

        response_data = {"status": "Alert created"}
        if sms_sent:
            response_data["sms_status"] = "SMS sent successfully"
        elif farm.phone_number:
            response_data["sms_status"] = "SMS failed to send"
        else:
            response_data["sms_status"] = "No phone number available"

        return Response(response_data)

class ReportViewSet(viewsets.ViewSet):
    @action(detail=False, methods=['post'])
    def generate_full_report(self, request):
        """Generate a comprehensive report for all farms using weather data and AI"""
        language = request.data.get('language', 'english')

        # Get all farms
        farms = Farm.objects.all()
        if not farms:
            return Response({"error": "No farms found"}, status=status.HTTP_404_NOT_FOUND)

        # Language-specific instructions
        language_instructions = {
            'amharic': "እባክዎ ምክሮን በአማርኛ ቋንቋ ያስተላልፉ። ለአማርኛ ተናጋሪ እርሻ ምክሮን በቀላል እና ተግባራዊ ቋንቋ ያስተላልፉ።",
            'oromifa': "Mee qajeelfama kanaaf qajeelfama oromiffaatiin kenni. Qajeelfama warraa oromiffaa irratti hundaa'u, salphaa fi hojii irratti xiyyeeffate kennuudhaan.",
            'tigrigna': "ብትግርኛ ቋንቋ ምክሮ ኣብ ልዕሊ እዩ። ንምግባር ምክሮ ኣብ ቀላል ቋንቋ ንተናጋሪ ትግርኛ ክትህቦ እዩ።",
            'english': "Provide the report in English language."
        }

        lang_instruction = language_instructions.get(language.lower(), language_instructions['english'])

        # Collect weather data for all farms
        farm_weather_data = []
        for farm in farms:
            try:
                # Fetch weather data for this farm
                weather_url = f"http://api.openweathermap.org/data/2.5/weather?lat={farm.lat}&lon={farm.lon}&appid={settings.OPENWEATHER_API_KEY}&units=metric"
                weather_response = requests.get(weather_url)

                if weather_response.status_code == 200:
                    weather_data = weather_response.json()
                    condition = None
                    try:
                        condition = weather_data.get('weather', [{}])[0].get('main')
                    except Exception:
                        condition = None

                    farm_weather_data.append({
                        'farm_id': farm.id,
                        'name': farm.name,
                        'crop': farm.crop_type,
                        'soil': farm.soil_type,
                        'lat': farm.lat,
                        'lon': farm.lon,
                        'temperature': weather_data.get('main', {}).get('temp'),
                        'humidity': weather_data.get('main', {}).get('humidity'),
                        'rain': weather_data.get('rain', {}).get('1h') or weather_data.get('rain', {}).get('3h') or 0,
                        'wind_speed': weather_data.get('wind', {}).get('speed'),
                        'condition': condition,
                    })
                else:
                    farm_weather_data.append({
                        'farm_name': farm.name,
                        'location': f"{farm.lat}, {farm.lon}",
                        'crop_type': farm.crop_type,
                        'soil_type': farm.soil_type,
                        'weather': None,
                        'error': 'Failed to fetch weather data'
                    })
            except Exception as e:
                farm_weather_data.append({
                    'farm_name': farm.name,
                    'location': f"{farm.lat}, {farm.lon}",
                    'crop_type': farm.crop_type,
                    'soil_type': farm.soil_type,
                    'weather': None,
                    'error': str(e)
                })

        # Optional analytics using pandas / scikit-learn
        analytics = {}
        try:
            import pandas as pd  # type: ignore
            import numpy as np  # type: ignore
            try:
                from sklearn.cluster import KMeans  # type: ignore
            except Exception:  # sklearn optional
                KMeans = None  # type: ignore

            if farm_weather_data:
                df = pd.DataFrame(farm_weather_data)
                # Basic numeric summaries
                numeric_cols = [c for c in ['temperature', 'humidity', 'rain', 'wind_speed'] if c in df.columns]
                desc = df[numeric_cols].describe().round(2).to_dict()

                # Averages per crop
                if 'crop' in df.columns:
                    per_crop = (
                        df.groupby('crop')[numeric_cols]
                        .mean()
                        .round(2)
                        .reset_index()
                        .to_dict(orient='records')
                    )
                else:
                    per_crop = []

                # Simple clustering (if sklearn available)
                clusters = None
                if 'temperature' in df.columns and 'humidity' in df.columns and KMeans is not None and len(df) >= 3:
                    km = KMeans(n_clusters=min(3, len(df)), n_init=5, random_state=42)
                    features = df[['temperature', 'humidity']].fillna(0)
                    df['cluster'] = km.fit_predict(features)
                    centers = km.cluster_centers_.tolist()
                    clusters = {
                        'centers': [{'temperature': round(c[0], 2), 'humidity': round(c[1], 2)} for c in centers],
                        'assignments': df[['farm_id', 'cluster']].to_dict(orient='records') if 'farm_id' in df.columns else [],
                    }

                # Small histograms (temperature distribution)
                hist = None
                if 'temperature' in df.columns:
                    counts, bin_edges = np.histogram(df['temperature'].dropna(), bins=6)
                    hist = {
                        'bins': [round(float(b), 2) for b in bin_edges.tolist()],
                        'counts': counts.tolist(),
                    }

                analytics = {
                    'summary': desc,
                    'per_crop_means': per_crop,
                    'clusters': clusters,
                    'temperature_histogram': hist,
                    # Pie data: condition distribution from OpenWeather
                    'condition_counts': df['condition'].value_counts().to_dict() if 'condition' in df.columns else {},
                    # Line series for visualization
                    'series': {
                        'temperature': [{'label': str(r['name']), 'value': float(r['temperature']) if pd.notna(r['temperature']) else None} for _, r in df[['name','temperature']].iterrows()] if 'temperature' in df.columns else [],
                        'humidity': [{'label': str(r['name']), 'value': float(r['humidity']) if pd.notna(r['humidity']) else None} for _, r in df[['name','humidity']].iterrows()] if 'humidity' in df.columns else []
                    },
                    'total_farms': int(len(df)),
                }
        except Exception as _:
            # If analytics libraries are not available, keep analytics empty
            analytics = {}

        # Generate comprehensive report using Groq AI
        report_prompt = f"""{lang_instruction}

As an agricultural expert, analyze the following farm data and provide a comprehensive report:

Farm Data:
{farm_weather_data}

Please provide a detailed report that includes:

1. **Overall Farm Health Summary**: Overview of all farms' current status
2. **Weather Analysis**: Current weather conditions across all farms and their implications
3. **Crop-Specific Recommendations**: Advice for each crop type based on current conditions
4. **Risk Assessment**: Potential risks from weather patterns or other factors
5. **Actionable Recommendations**: Specific steps farmers should take immediately
6. **Long-term Strategies**: Suggestions for improving farm management and productivity

Structure the report clearly with headings and bullet points for easy reading."""

        groq_api_key = settings.GROQ_API_KEY
        groq_url = "https://api.groq.com/openai/v1/chat/completions"
        headers = {"Authorization": f"Bearer {groq_api_key}", "Content-Type": "application/json"}
        payload = {
            "model": "llama-3.1-8b-instant",
            "messages": [{"role": "user", "content": report_prompt}],
            "max_tokens": 2000
        }

        groq_response = requests.post(groq_url, json=payload, headers=headers)
        if groq_response.status_code != 200:
            return Response({"error": "Failed to generate report from AI"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        report_text = groq_response.json()['choices'][0]['message']['content']

        return Response({
            "report": report_text,
            "farms_analyzed": len(farm_weather_data),
            "generated_at": datetime.utcnow().isoformat(),
            "analytics": analytics,
        })

    @action(detail=False, methods=['get'])
    def get_analytics(self, request):
        """Get analytics data for all farms based on current weather data"""
        # Get all farms
        farms = Farm.objects.all()
        if not farms:
            return Response({"error": "No farms found"}, status=status.HTTP_404_NOT_FOUND)

        # Collect weather data for all farms
        farm_weather_data = []
        for farm in farms:
            try:
                # Fetch weather data for this farm
                weather_url = f"http://api.openweathermap.org/data/2.5/weather?lat={farm.lat}&lon={farm.lon}&appid={settings.OPENWEATHER_API_KEY}&units=metric"
                weather_response = requests.get(weather_url)

                if weather_response.status_code == 200:
                    weather_data = weather_response.json()
                    condition = None
                    try:
                        condition = weather_data.get('weather', [{}])[0].get('main')
                    except Exception:
                        condition = None

                    farm_weather_data.append({
                        'farm_id': farm.id,
                        'name': farm.name,
                        'crop': farm.crop_type,
                        'soil': farm.soil_type,
                        'lat': farm.lat,
                        'lon': farm.lon,
                        'temperature': weather_data.get('main', {}).get('temp'),
                        'humidity': weather_data.get('main', {}).get('humidity'),
                        'rain': weather_data.get('rain', {}).get('1h') or weather_data.get('rain', {}).get('3h') or 0,
                        'wind_speed': weather_data.get('wind', {}).get('speed'),
                        'condition': condition,
                    })
                else:
                    farm_weather_data.append({
                        'farm_id': farm.id,
                        'name': farm.name,
                        'crop': farm.crop_type,
                        'soil': farm.soil_type,
                        'lat': farm.lat,
                        'lon': farm.lon,
                        'temperature': None,
                        'humidity': None,
                        'rain': None,
                        'wind_speed': None,
                        'condition': None,
                        'error': 'Failed to fetch weather data'
                    })
            except Exception as e:
                farm_weather_data.append({
                    'farm_id': farm.id,
                    'name': farm.name,
                    'crop': farm.crop_type,
                    'soil': farm.soil_type,
                    'lat': farm.lat,
                    'lon': farm.lon,
                    'temperature': None,
                    'humidity': None,
                    'rain': None,
                    'wind_speed': None,
                    'condition': None,
                    'error': str(e)
                })

        # Generate analytics using pandas / scikit-learn
        analytics = {}
        try:
            import pandas as pd
            import numpy as np
            try:
                from sklearn.cluster import KMeans
            except Exception:
                KMeans = None

            if farm_weather_data:
                df = pd.DataFrame(farm_weather_data)
                # Basic numeric summaries
                numeric_cols = [c for c in ['temperature', 'humidity', 'rain', 'wind_speed'] if c in df.columns]
                desc = df[numeric_cols].describe().round(2).to_dict()

                # Averages per crop
                if 'crop' in df.columns:
                    per_crop = (
                        df.groupby('crop')[numeric_cols]
                        .mean()
                        .round(2)
                        .reset_index()
                        .to_dict(orient='records')
                    )
                else:
                    per_crop = []

                # Simple clustering (if sklearn available)
                clusters = None
                if 'temperature' in df.columns and 'humidity' in df.columns and KMeans is not None and len(df) >= 3:
                    km = KMeans(n_clusters=min(3, len(df)), n_init=5, random_state=42)
                    features = df[['temperature', 'humidity']].fillna(0)
                    df['cluster'] = km.fit_predict(features)
                    centers = km.cluster_centers_.tolist()
                    clusters = {
                        'centers': [{'temperature': round(c[0], 2), 'humidity': round(c[1], 2)} for c in centers],
                        'assignments': df[['farm_id', 'cluster']].to_dict(orient='records') if 'farm_id' in df.columns else [],
                    }

                # Small histograms (temperature distribution)
                hist = None
                if 'temperature' in df.columns:
                    counts, bin_edges = np.histogram(df['temperature'].dropna(), bins=6)
                    hist = {
                        'bins': [round(float(b), 2) for b in bin_edges.tolist()],
                        'counts': counts.tolist(),
                    }

                analytics = {
                    'summary': desc,
                    'per_crop_means': per_crop,
                    'clusters': clusters,
                    'temperature_histogram': hist,
                    # Pie data: condition distribution from OpenWeather
                    'condition_counts': df['condition'].value_counts().to_dict() if 'condition' in df.columns else {},
                    # Line series for visualization
                    'series': {
                        'temperature': [{'label': str(r['name']), 'value': float(r['temperature']) if pd.notna(r['temperature']) else None} for _, r in df[['name','temperature']].iterrows()] if 'temperature' in df.columns else [],
                        'humidity': [{'label': str(r['name']), 'value': float(r['humidity']) if pd.notna(r['humidity']) else None} for _, r in df[['name','humidity']].iterrows()] if 'humidity' in df.columns else []
                    },
                    'total_farms': int(len(df)),
                    'farm_weather_data': farm_weather_data,
                }
        except Exception as _:
            # If analytics libraries are not available, keep analytics empty
            analytics = {}

        return Response({
            "analytics": analytics,
            "farms_analyzed": len(farm_weather_data),
            "generated_at": datetime.utcnow().isoformat(),
        })
