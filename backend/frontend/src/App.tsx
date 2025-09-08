import React from 'react';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import Farms from './pages/Farms';
import FarmDetail from './pages/FarmDetail';
import FarmForm from './components/FarmForm';
import './App.css';

const App: React.FC = () => {
  return (
    <Router>
      <Navbar />
      <div className="container mt-4">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/farms" element={<Farms />} />
          <Route path="/farms/new" element={<FarmForm />} />
          <Route path="/farms/:id" element={<FarmDetail />} />
          <Route path="/farms/:id/edit" element={<FarmForm />} />
        </Routes>
      </div>
    </Router>
  );
};

export default App;
