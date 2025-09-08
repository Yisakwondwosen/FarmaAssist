import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getFarms, deleteFarm } from '../services/api';
import { Farm } from '../types';

const Farms: React.FC = () => {
  const [farms, setFarms] = useState<Farm[]>([]);

  useEffect(() => {
    const fetchFarms = async () => {
      try {
        const response = await getFarms();
        setFarms(response.data);
      } catch (error) {
        console.error('Error fetching farms:', error);
      }
    };
    fetchFarms();
  }, []);

  const handleDelete = async (id: number) => {
    if (window.confirm('Are you sure you want to delete this farm?')) {
      try {
        await deleteFarm(id);
        setFarms(farms.filter((farm) => farm.id !== id));
      } catch (error) {
        console.error('Error deleting farm:', error);
      }
    }
  };

  return (
    <div>
      <h1>Farms</h1>
      <Link to="/farms/new" className="btn btn-primary mb-3">Add Farm</Link>
      <table className="table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Crop</th>
            <th>Soil</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {farms.map((farm) => (
            <tr key={farm.id}>
              <td>{farm.name}</td>
              <td>{farm.crop_type}</td>
              <td>{farm.soil_type}</td>
              <td>
                <Link to={`/farms/${farm.id}`} className="btn btn-sm btn-info me-2">View</Link>
                <Link to={`/farms/${farm.id}/edit`} className="btn btn-sm btn-warning me-2">Edit</Link>
                <button onClick={() => handleDelete(farm.id)} className="btn btn-sm btn-danger">Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default Farms;
