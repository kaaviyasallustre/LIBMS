import React, { useState, useEffect } from 'react';
import api from '../../api';

function BorrowRecords() {
  const [records, setRecords] = useState([]);
  const [students, setStudents] = useState([]);
  const [books, setBooks] = useState([]);
  const [issueData, setIssueData] = useState({ student_id: '', book_id: '' });
  const [msg, setMsg] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [recRes, stuRes, bkRes] = await Promise.all([
        api.get('/borrows/'),
        api.get('/auth/students'),
        api.get('/books/')
      ]);
      setRecords(recRes.data);
      setStudents(stuRes.data);
      setBooks(bkRes.data.filter(b => b.available_copies > 0));
    } catch(err) {
      console.error(err);
    }
  };

  const handleIssue = async (e) => {
    e.preventDefault();
    if(!issueData.student_id || !issueData.book_id) return;
    try {
      const res = await api.post('/borrows/', issueData);
      setMsg(res.data.message);
      setIssueData({ student_id: '', book_id: '' });
      fetchData();
      setTimeout(() => setMsg(''), 4000);
    } catch (err) {
      setMsg(err.response?.data?.error || 'Issue failed');
      setTimeout(() => setMsg(''), 4000);
    }
  };

  const handleReturn = async (id) => {
    console.log(`DEBUG: Frontend Triggered Return Handle for DB ID: ${id}`);
    try {
      const res = await api.post(`/borrows/${id}/return`);
      console.log(`DEBUG: Backend Success Payload ->`, res.data);
      setMsg(res.data.message || 'Book physically marked as returned successfully!');
      fetchData();
      setTimeout(() => setMsg(''), 4000);
    } catch (err) {
      console.error(`DEBUG: Failed handling Return network pipe ->`, err);
      setMsg(err.response?.data?.error || err.response?.data?.message || 'Return sequence critically failed.');
      setTimeout(() => setMsg(''), 4000);
    }
  };

  const getStatusBadge = (status) => {
    switch(status) {
      case 'Borrowed': return 'badge-info';
      case 'Returned On Time': return 'badge-success';
      case 'Returned Late': return 'badge-warning';
      case 'Overdue': return 'badge-danger';
      default: return 'badge-neutral';
    }
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <div>
          <h2>Borrow Records & Manual Issue</h2>
          <p className="text-muted text-sm mb-0">View real-time dynamic fines and manually manage physical issues/returns.</p>
        </div>
      </div>

      {msg && <div className="badge badge-info mb-4" style={{width: '100%', display: 'block', padding: '1rem', fontSize: '1rem', textAlign: 'center'}}>{msg}</div>}

      <div className="card p-4 mb-4">
        <h4 className="mt-0 mb-4">Manually Issue Book</h4>
        <form className="flex items-center gap-4" onSubmit={handleIssue}>
          <div style={{flex: 1}}>
            <select className="form-select w-full" style={{padding: '0.75rem'}} value={issueData.student_id} onChange={e => setIssueData({...issueData, student_id: e.target.value})} required>
              <option value="">Select Student...</option>
              {students.map(s => <option key={s.id} value={s.id}>{s.username} ({s.department})</option>)}
            </select>
          </div>
          <div style={{flex: 1}}>
            <select className="form-select w-full" style={{padding: '0.75rem'}} value={issueData.book_id} onChange={e => setIssueData({...issueData, book_id: e.target.value})} required>
              <option value="">Select Book to Issue...</option>
              {books.map(b => <option key={b.id} value={b.id}>{b.title} ({b.available_copies} available)</option>)}
            </select>
          </div>
          <button type="submit" className="btn-primary" style={{padding: '0.75rem 1.5rem'}}>Issue Book</button>
        </form>
      </div>

      <div className="card" style={{overflowX: 'auto'}}>
        <table>
          <thead>
            <tr>
              <th>Record ID</th>
              <th>Student</th>
              <th>Book</th>
              <th>Borrow Date</th>
              <th>Due Date</th>
              <th>Status</th>
              <th>Overdue Days</th>
              <th>Fine</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {records.map(record => (
              <tr key={record.id}>
                <td>{record.record_id}</td>
                <td><b>{record.student_name}</b><br/><span className="text-xs text-muted">{record.department}</span></td>
                <td>{record.book_title}</td>
                <td>{record.borrow_date}</td>
                <td>{record.due_date}</td>
                <td>
                  <span className={`badge ${getStatusBadge(record.status)}`}>{record.status}</span>
                  {record.return_date && <div className="text-xs text-muted mt-1">Ret: {record.return_date}</div>}
                </td>
                <td style={{color: record.overdue_days > 0 ? 'var(--danger-color)' : 'inherit'}}>{record.overdue_days}</td>
                <td style={{color: record.fine_amount > 0 ? 'var(--danger-color)' : 'inherit', fontWeight: 'bold'}}>${record.fine_amount}</td>
                <td>
                  {!record.return_date && (
                    <button className="btn-secondary text-sm px-2 py-1" onClick={() => handleReturn(record.id)}>Mark Returned</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default BorrowRecords;
