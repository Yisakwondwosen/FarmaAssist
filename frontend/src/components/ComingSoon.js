import React from 'react';
import { MdRocketLaunch } from 'react-icons/md';

function ComingSoon({ title }) {
  return (
    <div className="coming-soon">
      <div className="coming-soon-header">
        <span className="report-badge">ET_SAFE</span>
        <h2 className="m-0">{title}</h2>
        <small>Coming soon</small>
      </div>
      <div className="coming-soon-body">
        <MdRocketLaunch className="coming-soon-icon" />
        <p>We're building this feature. Check back shortly!</p>
      </div>
    </div>
  );
}

export default ComingSoon;
