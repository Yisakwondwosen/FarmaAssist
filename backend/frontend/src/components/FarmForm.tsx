import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { createFarm, getFarm, updateFarm } from '../services/api';
import { Farm } from '../types';

const FarmForm: React.FC = () => {
  const [farm, setFarm] = useState<Partial<Farm>>({
    name: '',
    lat: 0,
    lon: 0,
    soil_type: '',
    crop_type: '',
    phone_number: '',
  });
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();

  useEffect(() => {
    if (id) {
      const fetchFarm = async () => {
        try {
          const response = await getFarm(Number(id));
          setFarm(response.data);
        } catch (error) {
          console.error('Error fetching farm:', error);
        }
      };
      fetchFarm();
    }
  }, [id]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFarm({ ...farm, [name]: value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (id) {
        await updateFarm(Number(id), farm);
      } else {
        await createFarm(farm as Omit<Farm, 'id'>);
      }
      navigate('/farms');
    } catch (err: any) {
      console.error('Error saving farm:', err);
      if (err.response && err.response.data) {
        const errorData = err.response.data;
        const errorMessages = Object.keys(errorData).map(key => `${key}: ${errorData[key].join(', ')}`).join('; ');
        setError(errorMessages || 'Failed to save farm. Please check the details and try again.');
      } else {
        setError('An unexpected error occurred. Please try again.');
      }
    }
  };

  return (
    <div>
      <h1>{id ? 'Edit Farm' : 'Add Farm'}</h1>
      {error && <div className="alert alert-danger">{error}</div>}
      <form onSubmit={handleSubmit}>
        <div className="mb-3">
          <label htmlFor="name" className="form-label">Name</label>
          <input type="text" className="form-control" id="name" name="name" value={farm.name} onChange={handleChange} required />
        </div>
        <div className="mb-3">
          <label htmlFor="lat" className="form-label">Latitude</label>
          <input type="number" className="form-control" id="lat" name="lat" value={farm.lat} onChange={handleChange} required />
        </div>
        <div className="mb-3">
          <label htmlFor="lon" className="form-label">Longitude</label>
          <input type="number" className="form-control" id="lon" name="lon" value={farm.lon} onChange={handleChange} required />
        </div>
        <div className="mb-3">
          <label htmlFor="soil_type" className="form-label">Soil Type</label>
          <input type="text" className="form-control" id="soil_type" name="soil_type" value={farm.soil_type} onChange={handleChange} required />
        </div>
        <div className="mb-3">
          <label htmlFor="crop_type" className="form-label">Crop Type</label>
          <input type="text" className="form-control" id="crop_type" name="crop_type" value={farm.crop_type} onChange={handleChange} required />
        </div>
        <div className="mb-3">
          <label htmlFor="phone_number" className="form-label">Phone Number</label>
          <input type="text" className="form-control" id="phone_number" name="phone_number" value={farm.phone_number} onChange={handleChange} />
        </div>
        <button type="submit" className="btn btn-primary">Save</button>
      </form>
    </div>
  );
};

export default FarmForm;
