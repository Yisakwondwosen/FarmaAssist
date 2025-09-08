export interface Farm {
  id: number;
  name: string;
  lat: number;
  lon: number;
  soil_type: string;
  crop_type: string;
  phone_number?: string;
}

export interface Weather {
  temperature: number;
  humidity: number;
  rain: number;
  wind_speed: number;
}

export interface Advice {
  id: number;
  farm: number;
  advice_text: string;
  summary: string;
  created_at: string;
}
