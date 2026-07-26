import React, { useState, useEffect } from 'react';
import api from '../../api';

function MyBorrows() {
  const [records, setRecords] = useState([]);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    fetchRecords();
  }, []);

  const fetchRecords = async () => {
    const user = JSON.parse(localStorage.getItem('user'));
    if(!user) return;
    try {
      const res = await api.get(`/borrows/student/${user.id}`);
      setRecords(res.data);
    } catch(err) {
      console.error(err);
    }
  }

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
      <h2>My Borrowed Books</h2>
      <p className="text-muted text-sm mb-4">Manage your borrowed books, check dynamic late fines, and return them seamlessly.</p>

      {msg && <div className="badge badge-success p-2 mb-4 w-full">{msg}</div>}

      <div className="card" style={{overflowX: 'auto'}}>
        <table>
          <thead>
            <tr>
              <th>Book Title</th>
              <th>Borrow Date</th>
              <th>Due Date</th>
              <th>Status</th>
              <th>Fine</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {records.map(record => (
              <tr key={record.id}>
                <td style={{fontWeight: 500}}>{record.book_title}</td>
                <td>{record.borrow_date}</td>
                <td>{record.due_date}</td>
                <td><span className={`badge ${getStatusBadge(record.status)}`}>{record.status}</span></td>
                <td style={{color: record.fine_amount > 0 ? 'var(--danger-color)' : 'inherit'}}>${record.fine_amount}</td>
                <td>
                  {!record.return_date ? (
                    <span className="text-xs text-muted">Pending return</span>
                  ) : (
                    <span className="text-xs text-muted">Returned on {record.return_date}</span>
                  )}
                </td>
              </tr>
            ))}
            {records.length === 0 && (
               <tr><td colSpan="6" className="text-center text-muted p-4">You have not borrowed any books yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default MyBorrows;
