import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import OneHotEncoder
import numpy as np

def generate_synthetic_data():
    # Create a synthetic dataset
    np.random.seed(42)
    crops = ['Teff', 'Wheat', 'Corn', 'Potato', 'Tomato']
    soils = ['Loam', 'Clay', 'Sandy', 'Lime']
    data = []
    for _ in range(1000):
        crop = np.random.choice(crops)
        soil = np.random.choice(soils)
        temp = np.random.uniform(10, 35)
        rain = np.random.uniform(50, 500)
        
        # Simple formula for yield
        yield_ = 1000 + (temp * 5) + (rain * 2)
        if crop == 'Teff':
            yield_ *= 1.2
        elif crop == 'Wheat':
            yield_ *= 1.1
        elif crop == 'Corn':
            yield_ *= 1.5
        elif crop == 'Potato':
            yield_ *= 1.3
        elif crop == 'Tomato':
            yield_ *= 1.4

        if soil == 'Loam':
            yield_ *= 1.2
        elif soil == 'Clay':
            yield_ *= 1.0
        elif soil == 'Sandy':
            yield_ *= 0.8
        elif soil == 'Lime':
            yield_ *= 1.2
            
        yield_ += np.random.normal(0, 100)
        
        data.append([crop, soil, temp, rain, yield_])
        
    return pd.DataFrame(data, columns=['crop_type', 'soil_type', 'temperature', 'rain', 'yield'])

def train_yield_model():
    df = generate_synthetic_data()
    
    X = df[['crop_type', 'soil_type', 'temperature', 'rain']]
    y = df['yield']
    
    # One-hot encode categorical features
    encoder = OneHotEncoder(handle_unknown='ignore')
    X_encoded = encoder.fit_transform(X[['crop_type', 'soil_type']])
    
    X_numerical = X[['temperature', 'rain']].values
    
    X_processed = np.hstack((X_encoded.toarray(), X_numerical))
    
    model = LinearRegression()
    model.fit(X_processed, y)
    
    return model, encoder

def predict_yield(model, encoder, crop_type, soil_type, temperature, rain):
    # Create a dataframe for the new data
    new_data = pd.DataFrame({
        'crop_type': [crop_type],
        'soil_type': [soil_type],
        'temperature': [temperature],
        'rain': [rain]
    })
    
    # Encode the categorical features
    new_data_encoded = encoder.transform(new_data[['crop_type', 'soil_type']])
    
    # Get the numerical features
    new_data_numerical = new_data[['temperature', 'rain']].values
    
    # Combine the features
    new_data_processed = np.hstack((new_data_encoded.toarray(), new_data_numerical))
    
    # Make a prediction
    predicted_yield = model.predict(new_data_processed)
    
    return predicted_yield[0]
