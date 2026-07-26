import React, { useState, useEffect } from 'react';
import api from '../../api';

function BookCatalog() {
  const [books, setBooks] = useState([]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [borrowMsg, setBorrowMsg] = useState('');

  useEffect(() => {
    fetchBooks();
  }, [query, category]);

  const fetchBooks = async () => {
    try {
      const res = await api.get(`/books/search?q=${query}&category=${category}`);
      setBooks(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h2>Library Catalog</h2>
      </div>

      <div className="card p-4 mb-4 flex gap-4 items-center">
        <div style={{flex: 1}}>
          <input type="text" placeholder="Search title or author..." value={query} onChange={e => setQuery(e.target.value)} />
        </div>
        <div style={{flex: 1}}>
          <input type="text" placeholder="Filter by Category (e.g., Computer Science)" value={category} onChange={e => setCategory(e.target.value)} />
        </div>
      </div>

      {borrowMsg && <div className="badge badge-info p-2 mb-4 w-full">{borrowMsg}</div>}

      <div className="grid grid-cols-3 gap-4 pb-8">
        {books.map(book => {
          const isOut = book.availability_status === 'Out of Stock';
          return (
            <div key={book.id} className="card p-4 flex" style={{flexDirection: 'column', height: '100%', borderLeft: isOut ? '4px solid var(--danger-color)' : '4px solid var(--secondary-color)'}}>
              <h4 style={{margin: '0 0 0.5rem 0', fontWeight: 600, flex: 1, fontSize:'1.1rem'}}>{book.title}</h4>
              <p className="text-sm text-muted mb-3">{book.author}</p>
              
              <div className="flex justify-between items-center mb-3">
                <span className="badge badge-neutral text-xs">{book.category}</span>
                <span className={`badge ${isOut ? 'badge-danger' : 'badge-success'} text-xs px-2 py-1`}>
                  {book.availability_status}
                </span>
              </div>
              
              <div style={{background: 'var(--bg-color)', padding: '0.75rem', borderRadius: '6px', fontSize: '0.875rem'}}>
                <div className="flex justify-between mb-1">
                  <span className="text-muted">Total Copies:</span>
                  <span style={{fontWeight: 600}}>{book.total_copies}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Available Copies:</span>
                  <span style={{fontWeight: 600, color: isOut ? 'var(--danger-color)' : 'var(--secondary-color)'}}>{book.available_copies}</span>
                </div>
                {isOut && (
                  <div className="flex justify-between mt-2 pt-2" style={{borderTop: '1px solid var(--border-color)'}}>
                    <span className="text-muted text-xs">Next Available Date:</span>
                    <span className="text-xs" style={{fontWeight: 600, color: 'var(--danger-color)'}}>
                      {book.next_possible_available_date || 'Not available'}
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
        {books.length === 0 && <p className="text-muted text-center col-span-3">No books found matching your search.</p>}
      </div>
    </div>
  );
}

export default BookCatalog;
