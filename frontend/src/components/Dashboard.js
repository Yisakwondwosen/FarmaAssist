import React, { useEffect, useState } from 'react';
import './Dashboard-apple.css';

function Dashboard({ selectedFarm, setSelectedFarm, onNavigate }) {
  const [farms, setFarms] = useState([]);
  const [weather, setWeather] = useState(null);
  const [advice, setAdvice] = useState(null);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [sendingAlert, setSendingAlert] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState('english');
  const [showFullAdvice, setShowFullAdvice] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportText, setReportText] = useState('');
  const [analytics, setAnalytics] = useState(null);
  const [allFarmsAnalytics, setAllFarmsAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  const handleCopyReport = () => {
    if (!reportText) return;
    navigator.clipboard.writeText(reportText).catch(() => {});
  };

  const handleDownloadReport = () => {
    const blob = new Blob([reportText || ''], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ET_SAFE_Report.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  // Sample farms data with status indicators, key metrics, and tags
  // Removed unused sampleFarms to fix eslint warning

  useEffect(() => {
    fetch('/api/farms/')
      .then(res => res.json())
      .then(data => setFarms(data))
      .catch(console.error);
  }, []);

  useEffect(() => {
    // Fetch analytics for all farms
    const fetchAnalytics = () => {
      setAnalyticsLoading(true);
      fetch('/api/reports/get_analytics/')
        .then(res => res.json())
        .then(data => {
          setAllFarmsAnalytics(data.analytics);
          setAnalyticsLoading(false);
        })
        .catch(() => setAnalyticsLoading(false));
    };

    fetchAnalytics();
    // Refresh analytics every 5 minutes
    const interval = setInterval(fetchAnalytics, 300000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (selectedFarm) {
      setLoading(true);
      setWeather(null);
      setAdvice(null);
      setSummary(null);
      fetch(`/api/weather/get_weather/?lat=${selectedFarm.lat}&lon=${selectedFarm.lon}&farm_id=${selectedFarm.id}`)
        .then(res => res.json())
        .then(data => {
          setWeather(data);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }
  }, [selectedFarm]);

  const generateAdvice = () => {
    if (!selectedFarm || !weather) return;

    setLoading(true);
    fetch('/api/advice/generate_advice/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farm_id: selectedFarm.id,
        crop: selectedFarm.crop_type,
        soil_type: selectedFarm.soil_type,
        weather: weather,
        language: selectedLanguage,
      }),
    })
      .then(res => res.json())
      .then(data => {
        setAdvice(data.advice);
        setSummary(data.summary);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  const sendSummaryAlert = () => {
    if (!summary || !selectedFarm) return;

    setSendingAlert(true);
    fetch('/api/alerts/send_alert/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farm_id: selectedFarm.id,
        message: summary,
      }),
    })
      .then(res => res.json())
      .then(() => {
        alert('Summary alert sent successfully!');
        setSendingAlert(false);
      })
      .catch(() => {
        alert('Failed to send alert. Please try again.');
        setSendingAlert(false);
      });
  };



  // Removed unused deleteFarm function to fix eslint warning

  const generateFullReport = () => {
    if (farms.length === 0) {
      alert('No farms available to generate report for.');
      return;
    }

    setLoading(true);
    fetch('/api/reports/generate_full_report/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        language: selectedLanguage,
      }),
    })
    .then(res => res.json())
    .then(data => {
      setLoading(false);
      if (data.report) {
        setReportText(data.report);
        setAnalytics(data.analytics || null);
        setShowReportModal(true);
      } else {
        alert('Failed to generate report. Please try again.');
      }
    })
    .catch(() => {
      setLoading(false);
      alert('Failed to generate report. Please try again.');
    });
  };

  return (
    <div className="dashboard">
      {showReportModal && (
        <div className="report-modal-overlay" onClick={() => setShowReportModal(false)}>
          <div className="report-modal" onClick={(e) => e.stopPropagation()}>
            <div className="report-modal-header">
              <div className="report-modal-title">
                <span className="report-badge">ET_SAFE AI</span>
                <h3>General Report</h3>
                <small>Intelligent Farming Solutions</small>
              </div>
              <button className="modal-close-btn" onClick={() => setShowReportModal(false)}>×</button>
            </div>
            <div className="report-modal-body">
              <pre className="report-text">{reportText}</pre>
              {analytics && (
                <div className="report-analytics">
                  {analytics.temperature_histogram && (
                    <div className="analytics-card">
                      <h4>Temperature Distribution</h4>
                      <div className="bar-chart">
                        {analytics.temperature_histogram.counts.map((count, idx) => {
                          const max = Math.max(...analytics.temperature_histogram.counts);
                          const height = max > 0 ? (count / max) * 100 : 0;
                          const labelStart = analytics.temperature_histogram.bins[idx];
                          const labelEnd = analytics.temperature_histogram.bins[idx + 1];
                          return (
                            <div key={idx} className="bar">
                              <div className="bar-fill" style={{ height: `${height}%` }} />
                              <small className="bar-label">{labelStart}–{labelEnd}</small>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {analytics.condition_counts && Object.keys(analytics.condition_counts).length > 0 && (
                    <div className="analytics-card">
                      <h4>Weather Conditions</h4>
                      <div className="pie-chart">
                        {Object.entries(analytics.condition_counts).map(([label, value], idx) => (
                          <div key={label} className="pie-legend">
                            <span className={`pie-dot color-${idx % 6}`} /> {label} ({value})
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {analytics.series && analytics.series.temperature && analytics.series.temperature.length > 0 && (
                    <div className="analytics-card">
                      <h4>Temperature by Farm</h4>
                      <div className="line-chart">
                        <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="line-chart-svg">
                          {(() => {
                            const points = analytics.series.temperature
                              .map(s => typeof s.value === 'number' ? s.value : null)
                              .filter(v => v !== null);
                            if (points.length === 0) return null;
                            const min = Math.min(...points);
                            const max = Math.max(...points);
                            const norm = v => max === min ? 20 : 5 + ((max - v) / (max - min)) * 30;
                            const step = 100 / Math.max(analytics.series.temperature.length - 1, 1);
                            let d = '';
                            analytics.series.temperature.forEach((s, i) => {
                              const x = i * step;
                              const y = typeof s.value === 'number' ? norm(s.value) : 20;
                              d += i === 0 ? `M ${x},${y}` : ` L ${x},${y}`;
                            });
                            return <path d={d} className="line-path" />;
                          })()}
                        </svg>
                        <div className="line-chart-labels">
                          {analytics.series.temperature.map((s, i) => (
                            <small key={i}>{s.label}</small>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="report-modal-actions">
              <button className="btn btn-success me-2" onClick={handleDownloadReport}>Download</button>
              <button className="btn btn-outline-secondary me-2" onClick={handleCopyReport}>Copy</button>
              <button className="btn btn-secondary" onClick={() => setShowReportModal(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
      <main className="dashboard-main">
        <section className="main-heading">
          <h2><span className="typewriter">Your Farm Dashboard</span></h2>
          <p><span className="typewriter typewriter-line2">Monitor crop health, soil moisture, and projected yields.</span></p>
          <button className="primary-button generate-report-btn" onClick={generateFullReport}>
            Generate Full Report
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M8.59 16.59L13.17 12L8.59 7.41L10 6L16 12L10 18L8.59 16.59Z" fill="currentColor"/>
            </svg>
          </button>
        </section>

        {/* Analytics Section */}
        {allFarmsAnalytics && (
          <section className="analytics-section">
            <div className="section-header">
              <h3>Weather Analytics Across All Farms</h3>
              <p>Real-time insights from OpenWeather API data</p>
            </div>
            
            <div className="analytics-grid">
              {/* Weather Summary Cards */}
              {allFarmsAnalytics.summary && (
                <div className="analytics-card">
                  <h4>Weather Summary</h4>
                  <div className="summary-stats">
                    {allFarmsAnalytics.summary.temperature && (
                      <div className="stat-item">
                        <span className="stat-label">Avg Temperature:</span>
                        <span className="stat-value">{allFarmsAnalytics.summary.temperature.mean?.toFixed(1)}°C</span>
                        <span className="stat-range">
                          ({allFarmsAnalytics.summary.temperature.min?.toFixed(1)}°C - {allFarmsAnalytics.summary.temperature.max?.toFixed(1)}°C)
                        </span>
                      </div>
                    )}
                    {allFarmsAnalytics.summary.humidity && (
                      <div className="stat-item">
                        <span className="stat-label">Avg Humidity:</span>
                        <span className="stat-value">{allFarmsAnalytics.summary.humidity.mean?.toFixed(1)}%</span>
                        <span className="stat-range">
                          ({allFarmsAnalytics.summary.humidity.min?.toFixed(1)}% - {allFarmsAnalytics.summary.humidity.max?.toFixed(1)}%)
                        </span>
                      </div>
                    )}
                    {allFarmsAnalytics.summary.rain && (
                      <div className="stat-item">
                        <span className="stat-label">Avg Rainfall:</span>
                        <span className="stat-value">{allFarmsAnalytics.summary.rain.mean?.toFixed(1)}mm</span>
                        <span className="stat-range">
                          (Max: {allFarmsAnalytics.summary.rain.max?.toFixed(1)}mm)
                        </span>
                      </div>
                    )}
                    {allFarmsAnalytics.summary.wind_speed && (
                      <div className="stat-item">
                        <span className="stat-label">Avg Wind Speed:</span>
                        <span className="stat-value">{allFarmsAnalytics.summary.wind_speed.mean?.toFixed(1)} m/s</span>
                        <span className="stat-range">
                          (Max: {allFarmsAnalytics.summary.wind_speed.max?.toFixed(1)} m/s)
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Temperature Distribution */}
              {allFarmsAnalytics.temperature_histogram && (
                <div className="analytics-card">
                  <h4>Temperature Distribution</h4>
                  <div className="pie-chart-container">
                    <div className="pie-chart-svg">
                      <svg width="180" height="180" viewBox="0 0 200 200">
                        {(() => {
                          const total = allFarmsAnalytics.temperature_histogram.counts.reduce((sum, count) => sum + count, 0);
                          let cumulativePercentage = 0;
                          const colors = ['#4CAF50', '#2196F3', '#FF9800', '#9C27B0', '#F44336', '#00BCD4'];
                          
                          return allFarmsAnalytics.temperature_histogram.counts.map((count, idx) => {
                            const percentage = total > 0 ? (count / total) * 100 : 0;
                            const startAngle = (cumulativePercentage / 100) * 360;
                            const endAngle = ((cumulativePercentage + percentage) / 100) * 360;
                            
                            // Convert angles to radians
                            const startAngleRad = (startAngle - 90) * (Math.PI / 180);
                            const endAngleRad = (endAngle - 90) * (Math.PI / 180);
                            
                            // Calculate coordinates for the arc
                            const radius = 80;
                            const centerX = 100;
                            const centerY = 100;
                            
                            const x1 = centerX + radius * Math.cos(startAngleRad);
                            const y1 = centerY + radius * Math.sin(startAngleRad);
                            const x2 = centerX + radius * Math.cos(endAngleRad);
                            const y2 = centerY + radius * Math.sin(endAngleRad);
                            
                            const largeArcFlag = percentage > 50 ? 1 : 0;
                            
                            const pathData = [
                              `M ${centerX} ${centerY}`,
                              `L ${x1} ${y1}`,
                              `A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2}`,
                              'Z'
                            ].join(' ');
                            
                            // Calculate position for percentage label
                            const midAngle = (startAngle + endAngle) / 2;
                            const midAngleRad = (midAngle - 90) * (Math.PI / 180);
                            const labelRadius = 60; // Position labels closer to center
                            const labelX = centerX + labelRadius * Math.cos(midAngleRad);
                            const labelY = centerY + labelRadius * Math.sin(midAngleRad);
                            
                            cumulativePercentage += percentage;
                            
                            return (
                              <g key={idx}>
                                <path
                                  d={pathData}
                                  fill={colors[idx % colors.length]}
                                  stroke="white"
                                  strokeWidth="2"
                                  className="pie-slice-svg"
                                />
                                {percentage > 5 && (
                                  <text
                                    x={labelX}
                                    y={labelY}
                                    textAnchor="middle"
                                    dominantBaseline="middle"
                                    fontSize="10"
                                    fontWeight="600"
                                    fill="white"
                                    className="pie-percentage-label"
                                  >
                                    {percentage.toFixed(0)}%
                                  </text>
                                )}
                              </g>
                            );
                          });
                        })()}
                        <circle cx="100" cy="100" r="40" fill="white" />
                        <text x="100" y="105" textAnchor="middle" fontSize="14" fontWeight="600" fill="#1d1d1f">
                          {allFarmsAnalytics.temperature_histogram.counts.reduce((sum, count) => sum + count, 0)}
                        </text>
                      </svg>
                    </div>
                    <div className="pie-legend">
                      {(() => {
                        const total = allFarmsAnalytics.temperature_histogram.counts.reduce((sum, count) => sum + count, 0);
                        return allFarmsAnalytics.temperature_histogram.counts.map((count, idx) => {
                          const labelStart = allFarmsAnalytics.temperature_histogram.bins[idx];
                          const labelEnd = allFarmsAnalytics.temperature_histogram.bins[idx + 1];
                          const percentage = total > 0 ? (count / total) * 100 : 0;
                          const colors = ['#4CAF50', '#2196F3', '#FF9800', '#9C27B0', '#F44336', '#00BCD4'];
                          
                          return (
                            <div key={idx} className="pie-legend-item">
                              <span 
                                className="pie-dot" 
                                style={{ backgroundColor: colors[idx % colors.length] }}
                              />
                              <span className="pie-label">{labelStart}–{labelEnd}°C</span>
                              <div className="pie-numbers">
                                <span className="pie-count">{count}</span>
                                <span className="pie-percentage">({percentage.toFixed(1)}%)</span>
                              </div>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  </div>
                </div>
              )}

              {/* Weather Conditions */}
              {allFarmsAnalytics.condition_counts && Object.keys(allFarmsAnalytics.condition_counts).length > 0 && (
                <div className="analytics-card">
                  <h4>Weather Conditions</h4>
                  <div className="condition-distribution">
                    {Object.entries(allFarmsAnalytics.condition_counts).map(([condition, count], idx) => (
                      <div key={condition} className="condition-item">
                        <span className={`condition-dot color-${idx % 6}`}></span>
                        <span className="condition-name">{condition}</span>
                        <span className="condition-count">{count} farms</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Temperature by Farm */}
              {allFarmsAnalytics.series && allFarmsAnalytics.series.temperature && allFarmsAnalytics.series.temperature.length > 0 && (
                <div className="analytics-card">
                  <h4>Temperature by Farm</h4>
                  <div className="farm-temperature-chart">
                    <div className="line-chart">
                      <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="line-chart-svg">
                        {(() => {
                          const points = allFarmsAnalytics.series.temperature
                            .map(s => typeof s.value === 'number' ? s.value : null)
                            .filter(v => v !== null);
                          if (points.length === 0) return null;
                          const min = Math.min(...points);
                          const max = Math.max(...points);
                          const norm = v => max === min ? 20 : 5 + ((max - v) / (max - min)) * 30;
                          const step = 100 / Math.max(allFarmsAnalytics.series.temperature.length - 1, 1);
                          let d = '';
                          allFarmsAnalytics.series.temperature.forEach((s, i) => {
                            const x = i * step;
                            const y = typeof s.value === 'number' ? norm(s.value) : 20;
                            d += i === 0 ? `M ${x},${y}` : ` L ${x},${y}`;
                          });
                          return <path d={d} className="line-path" />;
                        })()}
                      </svg>
                      <div className="line-chart-labels">
                        {allFarmsAnalytics.series.temperature.map((s, i) => (
                          <small key={i} title={`${s.label}: ${s.value}°C`}>{s.label}</small>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Crop Analysis */}
              {allFarmsAnalytics.per_crop_means && allFarmsAnalytics.per_crop_means.length > 0 && (
                <div className="analytics-card">
                  <h4>Weather by Crop Type</h4>
                  <div className="crop-analysis">
                    {allFarmsAnalytics.per_crop_means.map((crop, idx) => (
                      <div key={idx} className="crop-item">
                        <h5>{crop.crop}</h5>
                        <div className="crop-stats">
                          {crop.temperature && (
                            <span className="crop-stat">Temp: {crop.temperature.toFixed(1)}°C</span>
                          )}
                          {crop.humidity && (
                            <span className="crop-stat">Humidity: {crop.humidity.toFixed(1)}%</span>
                          )}
                          {crop.rain && (
                            <span className="crop-stat">Rain: {crop.rain.toFixed(1)}mm</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Farm Weather Data Table */}
              {allFarmsAnalytics.farm_weather_data && allFarmsAnalytics.farm_weather_data.length > 0 && (
                <div className="analytics-card full-width">
                  <h4>All Farms Weather Data</h4>
                  <div className="weather-table-container">
                    <table className="weather-table">
                      <thead>
                        <tr>
                          <th>Farm</th>
                          <th>Crop</th>
                          <th>Temperature</th>
                          <th>Humidity</th>
                          <th>Rainfall</th>
                          <th>Wind Speed</th>
                          <th>Condition</th>
                        </tr>
                      </thead>
                      <tbody>
                        {allFarmsAnalytics.farm_weather_data.map((farm, idx) => (
                          <tr key={idx} className={farm.error ? 'error-row' : ''}>
                            <td>{farm.name}</td>
                            <td>{farm.crop}</td>
                            <td>{farm.temperature ? `${farm.temperature.toFixed(1)}°C` : 'N/A'}</td>
                            <td>{farm.humidity ? `${farm.humidity.toFixed(1)}%` : 'N/A'}</td>
                            <td>{farm.rain ? `${farm.rain.toFixed(1)}mm` : 'N/A'}</td>
                            <td>{farm.wind_speed ? `${farm.wind_speed.toFixed(1)} m/s` : 'N/A'}</td>
                            <td>{farm.condition || 'N/A'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {analyticsLoading && (
          <section className="analytics-section">
            <div className="loading-state">
              <div className="loading-spinner"></div>
              <p>Loading weather analytics...</p>
            </div>
          </section>
        )}

        <section className="farm-list-section">
          {farms.length === 0 ? (
            <p>No farms added yet. Click "Add New Farm" to get started!</p>
          ) : (
            <div className="farm-list">
              {farms.map(farm => (
                <div
                  key={farm.id}
                  className={`farm-card ${selectedFarm && selectedFarm.id === farm.id ? 'selected' : ''}`}
                  onClick={() => setSelectedFarm(farm)}
                >
                  <div className="farm-details">
                    <h3>{farm.name}</h3>
                    <p>{farm.location || `${farm.lat.toFixed(4)}, ${farm.lon.toFixed(4)}`}</p>
                    <div className={`status-indicator ${farm.statusIndicator?.color || 'gray'}`}>
                      <div className="status-icon">
                        {farm.statusIndicator?.icon === 'check_circle' && (
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M9 16.17L4.83 12L3.41 13.41L9 19L21 7L19.59 5.59L9 16.17Z" fill="currentColor"/>
                          </svg>
                        )}
                        {farm.statusIndicator?.icon === 'warning' && (
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M1 21H23L12 2L1 21ZM13 18H11V16H13V18ZM13 14H11V10H13V14Z" fill="currentColor"/>
                          </svg>
                        )}
                        {farm.statusIndicator?.icon === 'tractor' && (
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M4 17V19H2V17H4ZM8 17V19H6V17H8ZM12 17V19H10V17H12ZM16 17V19H14V17H16ZM20 17V19H18V17H20ZM4 13V15H2V13H4ZM8 13V15H6V13H8ZM12 13V15H10V13H12ZM16 13V15H14V13H16ZM20 13V15H18V13H20ZM4 9V11H2V9H4ZM8 9V11H6V9H8ZM12 9V11H10V9H12ZM16 9V11H14V9H16ZM20 9V11H18V9H20Z" fill="currentColor"/>
                          </svg>
                        )}
                        {!farm.statusIndicator?.icon && (
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M12 2C6.48 2 2 6.48 2 12S6.48 22 12 22 22 17.52 22 12 17.52 2 12 2ZM13 17H11V15H13V17ZM13 13H11V7H13V13Z" fill="currentColor"/>
                          </svg>
                        )}
                      </div>
                      {farm.statusIndicator?.text}
                    </div>
                    <div className="key-metric">
                      <strong>{farm.keyMetric?.label}:</strong> {farm.keyMetric?.value}
                      {farm.keyMetric?.trend === 'up' && (
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="trend-icon up">
                          <path d="M7 14L12 9L17 14H7Z" fill="currentColor"/>
                        </svg>
                      )}
                      {farm.keyMetric?.trend === 'down' && (
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="trend-icon down">
                          <path d="M7 10L12 15L17 10H7Z" fill="currentColor"/>
                        </svg>
                      )}
                      {farm.keyMetric?.trend === 'stable' && (
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="trend-icon stable">
                          <path d="M5 12H19V10H5V12Z" fill="currentColor"/>
                        </svg>
                      )}
                    </div>
                    <div className="tags">
                      {farm.tags?.map(tag => (
                        <span key={tag} className="tag">{tag}</span>
                      ))}
                    </div>
                  </div>
                  {selectedFarm && selectedFarm.id === farm.id && (
                    <div className="selected-indicator">✓</div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {selectedFarm && (
          <section className="farm-details-section">
            <div className="section-header">
              <h3>Farm Details - {selectedFarm.name}</h3>
            </div>

            {loading ? (
              <div className="loading-state">
                <div className="loading-spinner"></div>
                <p>Fetching weather data...</p>
              </div>
            ) : weather ? (
              <div className="farm-data-content">
                <div className="weather-card">
                  <h4>Current Weather</h4>
                  <div className="weather-grid">
                    <div className="weather-item">
                      <svg className="weather-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" fill="currentColor"/>
                      </svg>
                      <div>
                        <strong>{weather.temperature}°C</strong>
                        <p>Temperature</p>
                      </div>
                    </div>
                    <div className="weather-item">
                      <svg className="weather-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 2L13.09 8.26L19 9L13.09 9.74L12 16L10.91 9.74L5 9L10.91 8.26L12 2Z" fill="currentColor"/>
                      </svg>
                      <div>
                        <strong>{weather.humidity}%</strong>
                        <p>Humidity</p>
                      </div>
                    </div>
                    <div className="weather-item">
                      <svg className="weather-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M4.176 11.032a.5.5 0 0 1 .292.643l-1.5 4a.5.5 0 0 1-.936-.35l1.5-4a.5.5 0 0 1 .644-.293zm3 0a.5.5 0 0 1 .644-.293l1.5 4a.5.5 0 0 1-.936.35l-1.5-4a.5.5 0 0 1 .292-.643zM16.5 5a.5.5 0 0 1 .5.5v4h-1v-4a.5.5 0 0 1 .5-.5zm3 0a.5.5 0 0 1 .5.5v4h-1v-4a.5.5 0 0 1 .5-.5zM4 7.5a.5.5 0 0 1 .5-.5h4a.5.5 0 0 1 .5.5v5a.5.5 0 0 1-.5.5h-4a.5.5 0 0 1-.5-.5v-5zM7 9a1 1 0 1 0 0 2 1 1 0 0 0 0-2z" fill="currentColor"/>
                      </svg>
                      <div>
                        <strong>{weather.rain} mm</strong>
                        <p>Rainfall</p>
                      </div>
                    </div>
                    <div className="weather-item">
                      <svg className="weather-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 2L13.09 8.26L19 9L13.09 9.74L12 16L10.91 9.74L5 9L10.91 8.26L12 2Z" fill="currentColor"/>
                        <path d="M4 12h16v2H4v-2z" fill="currentColor"/>
                      </svg>
                      <div>
                        <strong>{weather.wind_speed} m/s</strong>
                        <p>Wind Speed</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="ai-advice-section">
                  <h4>AI Farming Advisor</h4>
                  <div className="advice-controls">
                    <button
                      className="primary-button"
                      onClick={generateAdvice}
                      disabled={loading}
                    >
                      {loading ? 'Generating...' : 'Get AI Advice'}
                    </button>
                    <select
                      value={selectedLanguage}
                      onChange={(e) => setSelectedLanguage(e.target.value)}
                      className="language-select"
                    >
                      <option value="english">English</option>
                      <option value="amharic">Amharic</option>
                      <option value="oromifa">Oromifa</option>
                      <option value="tigrigna">Tigrigna</option>
                    </select>
                  </div>

                  {advice && (
                    <div className="advice-card">
                      <div className="advice-content">
                        <p>
                          {advice.length > 300 && !showFullAdvice
                            ? `${advice.slice(0, 300)}...`
                            : advice}
                        </p>
                        {advice.length > 300 && (
                          <button
                            className="primary-button"
                            style={{ marginTop: '0.5rem', fontSize: '0.95rem', padding: '0.3rem 1rem' }}
                            onClick={() => setShowFullAdvice((v) => !v)}
                          >
                            {showFullAdvice ? 'Show Less' : 'Show More'}
                          </button>
                        )}
                      </div>
                      {summary && (
                        <div className="summary-section">
                          <h5>Summary for Farmer</h5>
                          <p className="summary-text">{summary}</p>
                          <button
                            className="send-alert-btn"
                            onClick={sendSummaryAlert}
                            disabled={sendingAlert}
                          >
                            {sendingAlert ? 'Sending...' : 'Send as Alert'}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="error-state">
                <p>❌ Failed to load weather data. Please try again.</p>
                <button onClick={() => window.location.reload()}>Retry</button>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

export default Dashboard;
