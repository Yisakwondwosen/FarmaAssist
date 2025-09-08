import axios from 'axios';
import { Farm, Weather, Advice } from '../types';

const apiClient = axios.create({
  baseURL: 'http://127.0.0.1:8000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

export const getFarms = () => apiClient.get<Farm[]>('/farms/');

export const getFarm = (id: number) => apiClient.get<Farm>(`/farms/${id}/`);

export const createFarm = (farm: Omit<Farm, 'id'>) => apiClient.post<Farm>('/farms/', farm);

export const updateFarm = (id: number, farm: Partial<Farm>) => apiClient.put<Farm>(`/farms/${id}/`, farm);

export const deleteFarm = (id: number) => apiClient.delete(`/farms/${id}/`);

export const getWeather = (lat: number, lon: number, farm_id: number) => apiClient.get<Weather>(`/weather/get_weather/?lat=${lat}&lon=${lon}&farm_id=${farm_id}`);

export const getWeatherHistory = (farm_id: number) => apiClient.get<Weather[]>(`/weather/weather_history/?farm_id=${farm_id}`);

export const getAdvice = () => apiClient.get<Advice[]>('/advice/');

export const generateAdvice = (farm_id: number, crop: string, soil_type: string, weather: Weather) => apiClient.post<Advice>('/advice/generate_advice/', { farm_id, crop, soil_type, weather });

export const getProjectedYield = (id: number) => apiClient.get<{ projected_yield: number }>(`/farms/${id}/projected_yield/`);

export default apiClient;
