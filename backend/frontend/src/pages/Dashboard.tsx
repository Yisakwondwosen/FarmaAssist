import React, { useEffect, useState } from 'react';
import { getFarms, getAdvice, getProjectedYield } from '../services/api';
import { Farm, Advice } from '../types';
import { Link } from 'react-router-dom';
import BarChart from '../components/BarChart';
import PieChart from '../components/PieChart';
import Map from '../components/Map';

const Dashboard: React.FC = () => {
  const [farms, setFarms] = useState<Farm[]>([]);
  const [advice, setAdvice] = useState<Advice[]>([]);
  const [averageYield, setAverageYield] = useState<number | null>(null);
  const [cropData, setCropData] = useState<any>(null);
  const [soilData, setSoilData] = useState<any>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const farmsResponse = await getFarms();
        setFarms(farmsResponse.data);

        const adviceResponse = await getAdvice();
        setAdvice(adviceResponse.data);

        // Process data for charts
        const cropCounts = farmsResponse.data.reduce((acc, farm) => {
          acc[farm.crop_type] = (acc[farm.crop_type] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);

        setCropData({
          labels: Object.keys(cropCounts),
          datasets: [{
            label: 'Farms per Crop',
            data: Object.values(cropCounts),
            backgroundColor: 'rgba(75, 192, 192, 0.6)',
          }],
        });

        const soilCounts = farmsResponse.data.reduce((acc, farm) => {
          acc[farm.soil_type] = (acc[farm.soil_type] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);

        setSoilData({
          labels: Object.keys(soilCounts),
          datasets: [{
            label: 'Soil Type Distribution',
            data: Object.values(soilCounts),
            backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF'],
            borderColor: ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF'],
            borderWidth: 1,
          }],
        });

        // Calculate average projected yield
        let totalYield = 0;
        let yieldCount = 0;
        for (const farm of farmsResponse.data) {
          try {
            const yieldResponse = await getProjectedYield(farm.id);
            totalYield += yieldResponse.data.projected_yield;
            yieldCount++;
          } catch (error) {
            console.error(`Could not get projected yield for farm ${farm.id}`, error);
          }
        }
        if (yieldCount > 0) {
          setAverageYield(totalYield / yieldCount);
        }

      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      }
    };
    fetchData();
  }, []);

  return (
    <div>
      <h1>AgriSmart Dashboard</h1>

      <div className="row">
        <div className="col-md-4">
          <div className="card">
            <div className="card-body">
              <h5 className="card-title">Farms</h5>
              <p className="card-text">Total farms: {farms.length}</p>
              <Link to="/farms" className="btn btn-primary">Manage Farms</Link>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card">
            <div className="card-body">
              <h5 className="card-title">Recent Advice</h5>
              <p className="card-text">Total advice given: {advice.length}</p>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card">
            <div className="card-body">
              <h5 className="card-title">Average Projected Yield</h5>
              <p className="card-text">{averageYield ? `${averageYield.toFixed(2)} kg/hectare` : 'N/A'}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="row mt-4">
        <div className="col-md-6">
          <h2>Farms per Crop Type</h2>
          {cropData && <BarChart data={cropData} />}
        </div>
        <div className="col-md-6">
          <h2>Soil Type Distribution</h2>
          {soilData && <PieChart data={soilData} />}
        </div>
      </div>

      <div className="row mt-4">
        <div className="col-md-12">
          <h2>Farm Locations</h2>
          <Map farms={farms} />
        </div>
      </div>

    </div>
  );
};

export default Dashboard;
