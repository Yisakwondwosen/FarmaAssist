import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { MdMyLocation, MdSave, MdArrowBack } from 'react-icons/md';

// Fix for default markers in react-leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

// Map click handler component
function LocationMarker({ position, setPosition, onLocationChange }) {
  // eslint-disable-next-line no-unused-vars
  const map = useMapEvents({
    click(e) {
      const newPosition = [e.latlng.lat, e.latlng.lng];
      setPosition(newPosition);
      onLocationChange(newPosition);
    },
  });

  return position === null ? null : (
    <Marker position={position}>
      <Popup>
        Farm Location: {position[0].toFixed(6)}, {position[1].toFixed(6)}
        <br />
        Click map to change location
      </Popup>
    </Marker>
  );
}

function FarmForm({ onNavigate, onFarmCreated }) {
  const [name, setName] = useState('');
  const [lat, setLat] = useState('');
  const [lon, setLon] = useState('');
  const [mapPosition, setMapPosition] = useState(null);
  const [soilType, setSoilType] = useState('');
  const [cropType, setCropType] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(true);
  const [locationError, setLocationError] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Request user's current location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const latFixed = position.coords.latitude.toFixed(6);
          const lonFixed = position.coords.longitude.toFixed(6);
          setLat(latFixed);
          setLon(lonFixed);
          setMapPosition([parseFloat(latFixed), parseFloat(lonFixed)]);
          setLocationLoading(false);
          setLocationError(null);
        },
        (error) => {
          console.error('Error getting location:', error);
          let errorMessage = 'Unable to get your location. Please enter manually or click on the map.';
          switch(error.code) {
            case error.PERMISSION_DENIED:
              errorMessage = 'Location access denied. Please allow location access and refresh the page.';
              break;
            case error.POSITION_UNAVAILABLE:
              errorMessage = 'Location information is unavailable. Please enter coordinates manually.';
              break;
            case error.TIMEOUT:
              errorMessage = 'Location request timed out. Please enter coordinates manually.';
              break;
            default:
              errorMessage = 'An unknown error occurred. Please enter coordinates manually.';
          }
          setLocationError(errorMessage);
          setLocationLoading(false);
          // Set default location (Addis Ababa, Ethiopia as fallback)
          setLat('9.145000');
          setLon('38.731900');
          setMapPosition([9.145000, 38.731900]);
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 300000 // 5 minutes
        }
      );
    } else {
      setLocationError('Geolocation is not supported by this browser. Please enter coordinates manually.');
      setLocationLoading(false);
      // Set default location (Addis Ababa, Ethiopia as fallback)
      setLat('9.145000');
      setLon('38.731900');
      setMapPosition([9.145000, 38.731900]);
    }
  }, []);

  const handleLocationChange = (newPosition) => {
    setLat(newPosition[0].toFixed(6));
    setLon(newPosition[1].toFixed(6));
  };

  const refreshLocation = () => {
    setLocationLoading(true);
    setLocationError(null);

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const latFixed = position.coords.latitude.toFixed(6);
          const lonFixed = position.coords.longitude.toFixed(6);
          setLat(latFixed);
          setLon(lonFixed);
          setMapPosition([parseFloat(latFixed), parseFloat(lonFixed)]);
          setLocationLoading(false);
          setLocationError(null);
        },
        (error) => {
          console.error('Error getting location:', error);
          let errorMessage = 'Unable to get your location. Please enter manually or click on the map.';
          switch(error.code) {
            case error.PERMISSION_DENIED:
              errorMessage = 'Location access denied. Please allow location access and try again.';
              break;
            case error.POSITION_UNAVAILABLE:
              errorMessage = 'Location information is unavailable. Please enter coordinates manually.';
              break;
            case error.TIMEOUT:
              errorMessage = 'Location request timed out. Please try again.';
              break;
            default:
              errorMessage = 'An unknown error occurred. Please enter coordinates manually.';
          }
          setLocationError(errorMessage);
          setLocationLoading(false);
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 300000 // 5 minutes
        }
      );
    } else {
      setLocationError('Geolocation is not supported by this browser.');
      setLocationLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    fetch('/api/farms/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        lat: parseFloat(lat),
        lon: parseFloat(lon),
        soil_type: soilType,
        crop_type: cropType,
        phone_number: phoneNumber || null,
      }),
    })
      .then(res => {
        if (!res.ok) throw new Error('Failed to create farm');
        return res.json();
      })
      .then(() => {
        setLoading(false);
        onFarmCreated();
      })
      .catch(err => {
        setLoading(false);
        setError(err.message);
      });
  };

  const SOIL_TYPES = [
    'Clay', 'Sandy', 'Silt', 'Peaty', 'Saline', 'Chalky', 'Loamy', 'Lime', 'Black', 'Red', 'Alluvial', 'Laterite', 'Volcanic', 'Gravel', 'Other'
  ];
  const CROP_TYPES = [
    'Rice', 'Wheat', 'Maize', 'Teff', 'Barley', 'Sorghum', 'Millet', 'Coffee', 'Cotton', 'Sugarcane', 'Potato', 'Tomato', 'Onion', 'Soybean', 'Groundnut', 'Sesame', 'Sunflower', 'Beans', 'Peas', 'Lentil', 'Chickpea', 'Other'
  ];

  return (
    <div className="farm-form">
      <div className="farm-form-header">
        <div>
          <span className="report-badge">ET_SAFE AI</span>
          <h2 className="m-0">Add New Farm</h2>
          <small>Intelligent Farming Solutions</small>
        </div>
        <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => onNavigate('dashboard')}>
          <MdArrowBack style={{ verticalAlign: 'middle', marginRight: '0.4rem' }} /> Back to Dashboard
        </button>
      </div>
      <form onSubmit={handleSubmit} className="needs-validation" noValidate>
        <label>
          Farm Name:
          <input
            type="text"
            className="form-control"
            value={name}
            onChange={e => setName(e.target.value)}
            required
          />
        </label>
        <label>
          Latitude:
          <input
            type="number"
            step="any"
            className="form-control"
            value={lat}
            onChange={e => setLat(e.target.value)}
            required
          />
          {locationLoading && <small className="location-loading">Detecting your location...</small>}
          {locationError && (
            <div className="location-error-section">
              <small className="location-error">{locationError}</small>
              <button
                type="button"
                onClick={refreshLocation}
                className="btn btn-outline-success btn-sm refresh-location-btn"
                disabled={locationLoading}
              >
                <MdMyLocation style={{ verticalAlign: 'middle', marginRight: '0.35rem' }} />
                {locationLoading ? 'Detecting...' : 'Try Again'}
              </button>
            </div>
          )}
        </label>
        <label>
          Longitude:
          <input
            type="number"
            step="any"
            className="form-control"
            value={lon}
            onChange={e => setLon(e.target.value)}
            required
          />
        </label>

        <div className="map-section">
          <label>Farm Location (Click on map to set coordinates):</label>
          <div className="map-container">
            {mapPosition && (
              <MapContainer
                center={mapPosition}
                zoom={13}
                style={{ height: '300px', width: '100%' }}
              >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                />
                <LocationMarker
                  position={mapPosition}
                  setPosition={setMapPosition}
                  onLocationChange={handleLocationChange}
                />
              </MapContainer>
            )}
          </div>
          {mapPosition && (
            <small className="map-coords">
              Selected: {mapPosition[0].toFixed(6)}, {mapPosition[1].toFixed(6)}
            </small>
          )}
        </div>

        <label>
          Soil Type:
          <select
            className="form-select"
            value={soilType}
            onChange={e => setSoilType(e.target.value)}
            required
          >
            <option value="" disabled>Select soil type</option>
            {SOIL_TYPES.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </label>
        <label>
          Crop Type:
          <select
            className="form-select"
            value={cropType}
            onChange={e => setCropType(e.target.value)}
            required
          >
            <option value="" disabled>Select crop type</option>
            {CROP_TYPES.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </label>
        <label>
          Phone Number (for SMS alerts):
          <input
            type="tel"
            className="form-control"
            value={phoneNumber}
            onChange={e => setPhoneNumber(e.target.value)}
            placeholder="+251XXXXXXXXX"
          />
          <small>Enter phone number for receiving SMS alerts (optional)</small>
        </label>
        <div className="form-actions">
          <button type="submit" className="btn btn-success" disabled={loading}>
            <MdSave style={{ verticalAlign: 'middle', marginRight: '0.35rem' }} />
            {loading ? 'Saving...' : 'Save Farm'}
          </button>
          <button type="button" className="btn btn-outline-secondary" onClick={() => onNavigate('dashboard')}>
            <MdArrowBack style={{ verticalAlign: 'middle', marginRight: '0.35rem' }} /> Back to Dashboard
          </button>
        </div>
        {error && <p className="error">{error}</p>}
      </form>
    </div>
  );
}

export default FarmForm;
