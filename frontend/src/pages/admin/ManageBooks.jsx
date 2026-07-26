import React, { useState, useEffect } from 'react';
import api from '../../api';

function ManageBooks() {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formMsg, setFormMsg] = useState({ text: '', type: '' });
  const [submitting, setSubmitting] = useState(false);
  
  const [formData, setFormData] = useState({
    title: '', author: '', category: '',
    publisher: '', year: '', total_copies: 1, rating: '', description: ''
  });

  useEffect(() => {
    fetchBooks();
  }, []);

  const fetchBooks = async () => {
    try {
      const res = await api.get('/books/');
      setBooks(res.data);
      setLoading(false);
    } catch (err) {
       console.error(err);
    }
  }

  const handleDelete = async (id) => {
    if(window.confirm('Are you sure you want to delete this book?')) {
       await api.delete(`/books/${id}`);
       fetchBooks();
    }
  }

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    console.log("DEBUG: Add Book handler triggered. Payload:", formData);
    setFormMsg({ text: '', type: '' });
    setSubmitting(true);
    try {
      const res = await api.post('/books/', formData);
      setFormMsg({ text: res.data.message || 'Book added successfully', type: 'success' });
      setShowForm(false);
      fetchBooks();
      setFormData({
        title: '', author: '', category: '',
        publisher: '', year: '', total_copies: 1, rating: '', description: ''
      });
    } catch (err) {
      console.error("DEBUG: Failed to Add Book.", err);
      setFormMsg({ 
        text: err.response?.data?.error || err.response?.data?.message || 'Failed to add book.', 
        type: 'error' 
      });
    }
    setSubmitting(false);
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h2>Manage Books Catalog</h2>
        <button className="btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : '+ Add New Book'}
        </button>
      </div>

      {formMsg.text && (
        <div className={`badge badge-${formMsg.type === 'error' ? 'danger' : 'success'} mb-4 p-2 w-full block`} style={{display: 'block', fontSize: '14px'}}>
          {formMsg.text}
        </div>
      )}

      {showForm && (
        <div className="card p-4 mb-4">
          <h3 className="mt-0 mb-4">Add New Book</h3>
          <form onSubmit={handleAddSubmit} className="grid grid-cols-2 gap-4">
            <div className="form-group">
              <label className="form-label">Title</label>
              <input type="text" name="title" value={formData.title} onChange={handleInputChange} required />
            </div>
            <div className="form-group">
              <label className="form-label">Author</label>
              <input type="text" name="author" value={formData.author} onChange={handleInputChange} />
            </div>
            <div className="form-group">
              <label className="form-label">Category</label>
              <input type="text" name="category" value={formData.category} onChange={handleInputChange} />
            </div>
            <div className="form-group">
              <label className="form-label">Total Copies</label>
              <input type="number" name="total_copies" value={formData.total_copies} onChange={handleInputChange} min="1" required />
            </div>
            <div className="form-group">
              <label className="form-label">Year Published</label>
              <input type="number" name="year" value={formData.year} onChange={handleInputChange} />
            </div>
            <div className="col-span-2 mt-4">
              <button type="submit" className="btn-primary" disabled={submitting}>
                {submitting ? 'Adding...' : 'Save Book'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        {loading ? <div className="p-4">Loading books...</div> : (
          <div style={{overflowX: 'auto', maxHeight:'70vh'}}>
            <table>
              <thead style={{position:'sticky', top:0, zIndex:1}}>
                <tr>
                  <th>ID</th>
                  <th>Title</th>
                  <th>Author</th>
                  <th>Category</th>
                  <th>Rating</th>
                  <th>Available</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {books.map(book => (
                  <tr key={book.id}>
                    <td>{book.book_id}</td>
                    <td style={{fontWeight:500}}>{book.title}</td>
                    <td>{book.author}</td>
                    <td><span className="badge badge-neutral">{book.category}</span></td>
                    <td>{book.rating}</td>
                    <td>{book.available_copies}/{book.total_copies}</td>
                    <td>
                      <button className="text-sm text-danger" style={{color:'var(--danger-color)', background:'none'}} onClick={() => handleDelete(book.id)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default ManageBooks;
