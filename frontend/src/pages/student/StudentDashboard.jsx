import React, { useState, useEffect } from 'react';
import api from '../../api';

function StudentDashboard() {
  const [popular, setPopular] = useState([]);
  const user = JSON.parse(localStorage.getItem('user'));

  useEffect(() => {
    api.get('/books/popular').then(res => setPopular(res.data)).catch(console.error);
  }, []);

  return (
    <div>
      <h2 className="mb-4">Welcome back, {user?.username}!</h2>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="card p-4" style={{background: 'linear-gradient(135deg, var(--primary-color), #0ea5e9)', color: 'white'}}>
          <h3>Your Library Stats</h3>
          <p className="mb-0">Access thousands of technical and academic resources. Check your current borrowings under <a href="/my-borrows" style={{color:'white', textDecoration:'underline'}}>My Books</a>.</p>
        </div>
        <div className="card p-4">
          <h3>Quick Actions</h3>
          <div className="flex gap-2 mt-4">
            <a href="/catalog" className="btn-primary" style={{flex: 1, textAlign: 'center'}}>Browse Catalog</a>
            <a href="/assistant" className="btn-secondary" style={{flex: 1, textAlign: 'center'}}>Ask AI Assistant</a>
          </div>
        </div>
      </div>

      <h3 className="mt-4 mb-4">Trending & Popular Books</h3>
      <div className="grid grid-cols-3 gap-4">
        {popular.map(book => (
          <div key={book.id} className="card p-4">
            <div className="badge badge-warning mb-2">⭐ {book.rating.toFixed(1)}</div>
            <h4 style={{margin: '0 0 0.5rem 0', fontWeight: 600}}>{book.title}</h4>
            <p className="text-sm text-muted m-0">{book.author}</p>
            <span className="badge badge-neutral mt-2">{book.category}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default StudentDashboard;
