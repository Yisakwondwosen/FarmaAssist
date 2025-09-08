import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getFarm, getWeather, generateAdvice, getAdvice, getProjectedYield, getWeatherHistory } from '../services/api';
import { Farm, Weather, Advice } from '../types';
import LineChart from '../components/LineChart';

const FarmDetail: React.FC = () => {
  const [farm, setFarm] = useState<Farm | null>(null);
  const [weather, setWeather] = useState<Weather | null>(null);
  const [advice, setAdvice] = useState<Advice[]>([]);
  const [newAdvice, setNewAdvice] = useState<Advice | null>(null);
  const [projectedYield, setProjectedYield] = useState<number | null>(null);
  const [weatherHistory, setWeatherHistory] = useState<any>(null);
  const { id } = useParams<{ id: string }>();

  useEffect(() => {
    const fetchFarmData = async () => {
      if (id) {
        try {
          const farmResponse = await getFarm(Number(id));
          setFarm(farmResponse.data);

          const adviceResponse = await getAdvice();
          setAdvice(adviceResponse.data.filter(adv => adv.farm === Number(id)));

          const weatherHistoryResponse = await getWeatherHistory(Number(id));
          const history = weatherHistoryResponse.data;
          
          setWeatherHistory({
            labels: history.map(w => new Date(w.timestamp).toLocaleDateString()),
            datasets: [
              {
                label: 'Temperature (°C)',
                data: history.map(w => w.temperature),
                fill: false,
                borderColor: 'rgb(255, 99, 132)',
                tension: 0.1
              },
              {
                label: 'Humidity (%)',
                data: history.map(w => w.humidity),
                fill: false,
                borderColor: 'rgb(54, 162, 235)',
                tension: 0.1
              },
              {
                label: 'Rain (mm)',
                data: history.map(w => w.rain),
                fill: false,
                borderColor: 'rgb(75, 192, 192)',
                tension: 0.1
              }
            ]
          });

        } catch (error) {
          console.error('Error fetching farm data:', error);
        }
      }
    };
    fetchFarmData();
  }, [id]);

  const handleFetchWeather = async () => {
    if (farm) {
      try {
        const response = await getWeather(farm.lat, farm.lon, farm.id);
        setWeather(response.data);
      } catch (error) {
        console.error('Error fetching weather:', error);
      }
    }
  };

  const handleGenerateAdvice = async () => {
    if (farm && weather) {
      try {
        const response = await generateAdvice(farm.id, farm.crop_type, farm.soil_type, weather);
        setNewAdvice(response.data);
      } catch (error) {
        console.error('Error generating advice:', error);
      }
    }
  };

  const handleProjectYield = async () => {
    if (id) {
      try {
        const response = await getProjectedYield(Number(id));
        setProjectedYield(response.data.projected_yield);
      } catch (error) {
        console.error('Error projecting yield:', error);
      }
    }
  };

  if (!farm) {
    return <div>Loading...</div>;
  }

  return (
    <div>
      <h1>{farm.name}</h1>
      <p><strong>Crop:</strong> {farm.crop_type}</p>
      <p><strong>Soil:</strong> {farm.soil_type}</p>
      <p><strong>Location:</strong> ({farm.lat}, {farm.lon})</p>
      <p><strong>Phone:</strong> {farm.phone_number}</p>

      <hr />

      <h2>Weather</h2>
      <button className="btn btn-primary" onClick={handleFetchWeather}>Get Latest Weather</button>
      {weather && (
        <div className="mt-3">
          <p>Temperature: {weather.temperature}°C</p>
          <p>Humidity: {weather.humidity}%</p>
          <p>Rain: {weather.rain} mm</p>
          <p>Wind Speed: {weather.wind_speed} m/s</p>
        </div>
      )}

      {weatherHistory && (
        <div className="mt-4">
          <h3>Weather History</h3>
          <LineChart data={weatherHistory} />
        </div>
      )}

      <hr />

      <h2>Projected Yield</h2>
      <button className="btn btn-info" onClick={handleProjectYield} disabled={!weather}>Project Yield</button>
      {projectedYield && (
        <div className="alert alert-info mt-3">
          <h3>Projected Yield</h3>
          <p>{projectedYield.toFixed(2)} kg/hectare</p>
        </div>
      )}

      <hr />

      <h2>Advice</h2>
      <button className="btn btn-success" onClick={handleGenerateAdvice} disabled={!weather}>Generate New Advice</button>
      {newAdvice && (
        <div className="alert alert-success mt-3">
          <h3>New Advice</h3>
          <p>{newAdvice.advice_text}</p>
          <p><em>{newAdvice.summary}</em></p>
        </div>
      )}

      <h3 className="mt-4">Past Advice</h3>
      <ul className="list-group">
        {advice.map(adv => (
          <li key={adv.id} className="list-group-item">
            <p>{adv.advice_text}</p>
            <small className="text-muted">{new Date(adv.created_at).toLocaleString()}</small>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default FarmDetail;
