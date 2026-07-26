import React, { useState, useEffect } from 'react';
import api from '../../api';
import { Bar, Pie } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement } from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement);

function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [decisionData, setDecisionData] = useState(null);
  const [exportMsg, setExportMsg] = useState('');
  const [cloudLoading, setCloudLoading] = useState(false);
  const [cloudUrl, setCloudUrl] = useState('');
  const [cloudError, setCloudError] = useState('');
  const user = JSON.parse(localStorage.getItem('user'));

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const [res, decRes] = await Promise.all([
        api.get('/analytics/dashboard'),
        api.get('/analytics/decision-support')
      ]);
      setStats(res.data);
      setDecisionData(decRes.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleExport = async (uploadToS3) => {
    setExportMsg('Exporting...');
    try {
      const res = await api.post('/analytics/export', { upload_to_s3: uploadToS3 });
      if (res.data.s3_error) {
        setExportMsg(`Export local success, but S3 failed: ${res.data.s3_error}`);
      } else {
        setExportMsg(res.data.message + (res.data.s3_url ? ` (${res.data.s3_url})` : ''));
      }
    } catch (err) {
      setExportMsg(err.response?.data?.message || err.response?.data?.error || err.message || 'Export failed.');
    }
  };

  const handleCloudUpload = async () => {
    setCloudLoading(true);
    setCloudError('');
    setCloudUrl('');
    try {
      const res = await api.get('/analytics/upload-report');
      if (res.data.status === 'success') {
        setCloudUrl(res.data.url);
      } else {
        setCloudError(res.data.message || 'Upload failed');
      }
    } catch (err) {
      setCloudError(err.response?.data?.message || err.message || 'Upload failed');
    }
    setCloudLoading(false);
  };

  if (!stats) return <div>Loading dashboard...</div>;

  const barData = {
    labels: ['Returned On Time', 'Returned Late', 'Currently Borrowed', 'Currently Overdue'],
    datasets: [{
      label: 'Borrow Status',
      data: [stats.returned_on_time, stats.returned_late, stats.currently_borrowed, stats.currently_overdue],
      backgroundColor: ['#10b981', '#f59e0b', '#3b82f6', '#ef4444'],
    }],
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <div>
          <h2 className="mb-1">Welcome back, Admin!</h2>
          <p className="text-muted text-sm m-0">System Overview & Analytics Dashboard</p>
        </div>
        <div className="flex gap-2">
           <button className="btn-outline" onClick={() => handleExport(false)}>Export CSV</button>
           <button className="btn-primary" onClick={() => handleExport(true)}>Export & S3 Upload</button>
        </div>
      </div>
      
      {exportMsg && <div className="badge badge-info mb-4 text-sm p-2 w-full">{exportMsg}</div>}

      <div className="card p-4 mb-4">
        <h3 className="mt-0 mb-4 text-xl">Cloud Integration Status</h3>
        <div className="flex items-center gap-4">
          <button className="btn-primary" onClick={handleCloudUpload} disabled={cloudLoading}>
            {cloudLoading ? 'Uploading...' : 'Upload Report to Cloud (S3)'}
          </button>
          <div>
            {cloudError && <span className="text-danger text-sm font-bold">{cloudError}</span>}
            {cloudUrl && (
              <span className="text-success text-sm">
                <b>S3: Connected.</b> Uploaded successfully!<br/>
                Last uploaded URL: <a href={cloudUrl} target="_blank" rel="noreferrer" className="text-blue-600 underline" style={{wordBreak: 'break-all'}}>{cloudUrl}</a>
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4 mb-4">
        <div className="card text-center p-4">
          <h3 className="text-muted text-sm m-0">Total Books</h3>
          <p className="text-2xl m-0 font-bold" style={{color:'var(--primary-color)'}}>{stats.total_books}</p>
        </div>
        <div className="card text-center p-4">
          <h3 className="text-muted text-sm m-0">Active Users</h3>
          <p className="text-2xl m-0 font-bold" style={{color:'var(--secondary-color)'}}>{stats.active_users}</p>
        </div>
        <div className="card text-center p-4">
          <h3 className="text-muted text-sm m-0">Borrowed Books</h3>
          <p className="text-2xl m-0 font-bold" style={{color:'#f59e0b'}}>{stats.currently_borrowed}</p>
        </div>
        <div className="card text-center p-4">
          <h3 className="text-muted text-sm m-0">Overdue</h3>
          <p className="text-2xl m-0 font-bold" style={{color:'var(--danger-color)'}}>{stats.currently_overdue}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="card p-4">
          <h3>Borrow Status Distribution</h3>
          <div style={{height: '300px', display:'flex', justifyContent:'center'}}>
            <Bar data={barData} options={{maintainAspectRatio: false}} />
          </div>
        </div>
        <div className="card p-4">
          <h3>Recent System Logs</h3>
          <LogsWidget />
        </div>
      </div>

      {decisionData && (
        <div className="mt-8">
          <h2 className="mb-4">Decision-Support Insights</h2>
          
          <div className="grid grid-cols-1 gap-6">
            <div className="card p-4">
              <h3 className="text-xl mb-2" style={{color: 'var(--primary-color)'}}>Needs Additional Copies</h3>
              <p className="text-sm text-muted mb-4">Books with high borrow/search frequency but frequently low or empty availability.</p>
              {decisionData.needs_extra_copies.length === 0 ? <p className="text-sm">No books currently flagged.</p> : (
                <div style={{overflowX: 'auto'}}>
                  <table className="text-sm">
                    <thead><tr><th>Title</th><th>Category</th><th>Total Borrows</th><th>Search Count</th><th>Available</th><th>Action</th></tr></thead>
                    <tbody>
                      {decisionData.needs_extra_copies.map(b => (
                        <tr key={b.id}>
                          <td><b>{b.title}</b></td><td>{b.category}</td><td>{b.borrow_count}</td><td>{b.search_count}</td>
                          <td style={{color: 'var(--danger-color)', fontWeight: 'bold'}}>{b.available_copies} / {b.total_copies}</td>
                          <td><span className="badge badge-warning">Procure More Copies</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="card p-4">
              <h3 className="text-xl mb-2" style={{color: '#f59e0b'}}>Frequently Searched but Unavailable</h3>
              <p className="text-sm text-muted mb-4">Users are actively looking for these out-of-stock items.</p>
              {decisionData.frequently_searched_unavailable.length === 0 ? <p className="text-sm">No books currently flagged.</p> : (
                <div style={{overflowX: 'auto'}}>
                  <table className="text-sm">
                    <thead><tr><th>Title</th><th>Search Count</th><th>Next Available Date</th><th>Action</th></tr></thead>
                    <tbody>
                      {decisionData.frequently_searched_unavailable.map(b => (
                        <tr key={b.id}>
                          <td><b>{b.title}</b></td><td>{b.search_count}</td>
                          <td style={{color: '#f59e0b', fontWeight: 'bold'}}>{b.next_available_date || 'Unknown'}</td>
                          <td><span className="badge badge-info">Restock / Prioritize Return</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="card p-4">
              <h3 className="text-xl mb-2 text-muted">Low Demand</h3>
              <p className="text-sm text-muted mb-4">Rarely used or completely unused books.</p>
              {decisionData.low_demand.length === 0 ? <p className="text-sm">No books currently flagged.</p> : (
                <div style={{maxHeight: '300px', overflowY: 'auto'}}>
                  <table className="text-sm">
                    <thead><tr><th>Title</th><th>Category</th><th>Borrows</th><th>Searches</th><th>Action</th></tr></thead>
                    <tbody>
                      {decisionData.low_demand.map(b => (
                        <tr key={b.id}>
                          <td>{b.title}</td><td>{b.category}</td><td>{b.borrow_count}</td><td>{b.search_count}</td>
                          <td><span className="badge badge-neutral">Review / Archive</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function LogsWidget() {
  const [logs, setLogs] = useState([]);
  useEffect(() => {
    api.get('/analytics/logs').then(res => setLogs(res.data)).catch(console.error);
  }, []);

  return (
    <div style={{height: '300px', overflowY: 'auto'}}>
      <table className="text-sm">
        <tbody>
          {logs.map(log => (
            <tr key={log.id}>
              <td style={{width: '90px'}} className="text-muted">{log.timestamp.split(' ')[1]}</td>
              <td><b>{log.user}</b>: {log.action} <span className="text-muted">({log.details})</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default AdminDashboard;
