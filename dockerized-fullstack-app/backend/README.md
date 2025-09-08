# Dockerized Fullstack App - Backend

## Overview
This is the backend component of the Dockerized Fullstack Application. It is built using Node.js and Express, providing a RESTful API for the frontend to interact with.

## Prerequisites
- Docker
- Docker Compose

## Setup Instructions

1. **Clone the repository:**
   ```
   git clone <repository-url>
   cd dockerized-fullstack-app/backend
   ```

2. **Build the Docker image:**
   ```
   docker build -t backend .
   ```

3. **Run the Docker container:**
   ```
   docker run -p 5000:5000 backend
   ```

4. **Access the API:**
   The API will be available at `http://localhost:5000`.

## API Usage
- **GET /api/example**: Returns example data.
- **POST /api/example**: Accepts data to create a new example entry.

## Development
To run the backend in development mode without Docker, you can use the following commands:

1. Install dependencies:
   ```
   npm install
   ```

2. Start the server:
   ```
   npm start
   ```

The server will run on `http://localhost:5000`.

## License
This project is licensed under the MIT License.