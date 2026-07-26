import React, { useState, useRef, useEffect } from 'react';
import api from '../api';
import { Send, Bot } from 'lucide-react';

function AIAssistantPage() {
  const [messages, setMessages] = useState([
    { role: 'assistant', text: 'Hello! I am your local Library AI Assistant. How can I help you find your next book? You can ask me to "recommend books on machine learning" or "show cloud computing books".', books: [] }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if(!input.trim()) return;

    const userMsg = input.trim();
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setInput('');
    setLoading(true);

    try {
      const res = await api.post('/assistant/chat', { query: userMsg });
      setMessages(prev => [...prev, { role: 'assistant', text: res.data.text, books: res.data.books || [] }]);
    } catch(err) {
      setMessages(prev => [...prev, { role: 'assistant', text: "I'm having trouble connecting to my knowledge base right now." }]);
    }
    setLoading(false);
  };

  return (
    <div className="flex" style={{flexDirection: 'column', height: 'calc(100vh - 128px)'}}>
      <h2 className="mb-4 flex items-center gap-2"><Bot color="var(--primary-color)" /> Smart AI Assistant</h2>
      
      <div className="card" style={{flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden'}}>
        <div ref={scrollRef} style={{flex: 1, overflowY: 'auto', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem'}}>
          {messages.map((m, idx) => (
            <div key={idx} style={{display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start'}}>
              <div style={{
                maxWidth: '75%', 
                padding: '1rem', 
                borderRadius: '8px', 
                backgroundColor: m.role === 'user' ? 'var(--primary-color)' : 'var(--bg-color)',
                color: m.role === 'user' ? 'white' : 'var(--text-primary)',
                border: m.role === 'assistant' ? '1px solid var(--border-color)' : 'none'
              }}>
                <div>{m.text}</div>
                {m.books && m.books.length > 0 && (
                  <div className="mt-4 grid grid-cols-1 gap-2">
                    {m.books.map(b => (
                      <div key={b.id} style={{background: 'var(--surface-color)', padding: '0.75rem', borderRadius: '6px', border: '1px solid var(--border-color)'}}>
                        <div style={{fontWeight: 600, color: 'var(--text-primary)'}}>{b.title}</div>
                        <div className="text-xs text-muted mb-1">{b.author}</div>
                        <div className="flex justify-between">
                          <span className="badge badge-neutral text-xs">{b.category}</span>
                          <span className="text-xs">⭐ {b.rating}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div style={{display: 'flex', justifyContent: 'flex-start'}}>
              <div style={{padding: '1rem', borderRadius: '8px', backgroundColor: 'var(--bg-color)', border: '1px solid var(--border-color)', fontStyle: 'italic', color: 'var(--text-muted)'}}>
                Thinking...
              </div>
            </div>
          )}
        </div>
        <div style={{padding: '1rem', borderTop: '1px solid var(--border-color)', backgroundColor: 'var(--surface-color)'}}>
          <form onSubmit={handleSend} className="flex gap-2">
            <input 
              type="text" 
              placeholder="Ask for book recommendations..." 
              value={input} 
              onChange={e => setInput(e.target.value)}
              style={{flex: 1}}
            />
            <button type="submit" className="btn-primary flex items-center gap-2" disabled={loading}><Send size={18} /> Send</button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default AIAssistantPage;
