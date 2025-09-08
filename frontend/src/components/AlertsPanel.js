import React, { useEffect, useState } from 'react';
import { MdInfo, MdWarning, MdCheckCircle, MdError } from 'react-icons/md';

function AlertsPanel({ selectedFarm, onNavigate }) {
  const [alerts, setAlerts] = useState([]);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    fetch('http://localhost:8001/api/alerts/')
      .then(res => res.json())
      .then(data => setAlerts(data))
      .catch(console.error);
  }, []);

  const sendAlert = () => {
    if (!selectedFarm) {
      alert('Please select a farm first.');
      return;
    }
    if (!message.trim()) {
      alert('Please enter a message.');
      return;
    }
    setSending(true);
    fetch('http://localhost:8001/api/alerts/send_alert/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farm_id: selectedFarm.id,
        message,
      }),
    })
      .then(res => {
        if (!res.ok) throw new Error('Failed to send alert');
        return res.json();
      })
      .then(() => {
        setMessage('');
        setSending(false);
        // Refresh alerts list
        return fetch('/api/alerts/');
      })
      .then(res => res.json())
      .then(data => setAlerts(data))
      .catch(err => {
        setSending(false);
        alert(err.message);
      });
  };

  const getAlertType = (alert) => {
    // You may need to adjust this logic based on your alert data
    if (alert.type) return alert.type;
    if (alert.advice_text && alert.advice_text.toLowerCase().includes('success')) return 'success';
    if (alert.advice_text && alert.advice_text.toLowerCase().includes('warning')) return 'warning';
    if (alert.advice_text && alert.advice_text.toLowerCase().includes('error')) return 'error';
    return 'info';
  };
  const getAlertIcon = (type) => {
    switch (type) {
      case 'success': return <MdCheckCircle className="alert-icon success" />;
      case 'warning': return <MdWarning className="alert-icon warning" />;
      case 'error': return <MdError className="alert-icon error" />;
      default: return <MdInfo className="alert-icon info" />;
    }
  };

  return (
    <div className="alerts-panel">
      <div className="panel-header d-flex justify-content-between align-items-center mb-2">
        <h2 className="m-0 fs-5">Farm Alerts</h2>
        <button className="btn btn-outline-secondary btn-sm" onClick={() => onNavigate('dashboard')}>
          Back to Dashboard
        </button>
      </div>

      <div className="alerts-content">
        <div className="alerts-list">
          <h3 className="mb-3">Recent Alerts</h3>
          {alerts.length === 0 ? (
            <div className="no-alerts text-muted">
              <p>No alerts found.</p>
              <small>Alerts will appear here when AI generates urgent recommendations.</small>
            </div>
          ) : (
            alerts.map(alert => {
              const type = getAlertType(alert);
              return (
                <div key={alert.id} className={`alert-item alert-${type} p-4`}>
                  {getAlertIcon(type)}
                  <div className="alert-content">
                    <p className="alert-message fs-5">{alert.advice_text.replace('ALERT:', '').trim()}</p>
                    <small className="alert-time">{new Date(alert.created_at).toLocaleString()}</small>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="alert-form mt-3">
          <h3 className="mb-2 fs-6">Send Custom Alert</h3>
          <div className="form-group mb-2">
            <label htmlFor="alert-message" className="form-label">Alert Message:</label>
            <textarea
              id="alert-message"
              placeholder="Enter alert message for farmers..."
              value={message}
              onChange={e => setMessage(e.target.value)}
              rows={3}
              className="form-control"
            />
          </div>
          <button
            className="btn btn-warning btn-sm"
            onClick={sendAlert}
            disabled={sending || !selectedFarm}
          >
            {sending ? 'Sending...' : 'Send Alert'}
          </button>
          {!selectedFarm && (
            <small className="farm-warning text-danger d-block mt-1">Please select a farm first</small>
          )}
        </div>
      </div>
    </div>
  );
}

export default AlertsPanel;
