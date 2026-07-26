import re
from models import Book

class AIAssistant:
    def __init__(self):
        pass

    def get_response(self, query):
        query_lower = query.lower()
        
        # Simple intent matching
        if "recommend" in query_lower or "suggest" in query_lower or "show" in query_lower:
            # Extract potential keywords
            words_to_remove = ["recommend", "suggest", "show", "books", "for", "in", "category", "about", "me", "some"]
            keywords = [w for w in re.split(r'\W+', query_lower) if w and w not in words_to_remove]
            
            if not keywords:
                return {"text": "Could you be more specific about what kind of books you're looking for?", "books": []}
                
            books = Book.query.all()
            scored_books = []
            
            for b in books:
                score = 0
                search_text = f"{b.title} {b.category} {b.description} {b.author}".lower()
                for keyword in keywords:
                    if keyword in search_text:
                        # Weight title/category higher than description
                        if keyword in b.title.lower() or keyword in b.category.lower():
                            score += 2
                        else:
                            score += 1
                if score > 0:
                    scored_books.append((score, b))
                    
            if scored_books:
                # Sort by score descending, then rating
                scored_books.sort(key=lambda x: (x[0], x[1].rating), reverse=True)
                top_results = [b[1] for b in scored_books[:3]]
                
                return {
                    "text": f"Here are some great books I found matching your query about '{' '.join(keywords)}':",
                    "books": [{
                        'id': b.id,
                        'title': b.title,
                        'author': b.author,
                        'category': b.category,
                        'rating': b.rating
                    } for b in top_results]
                }
            else:
                return {"text": "I couldn't find any books matching those keywords. Try searching for broader topics like 'Machine Learning', 'Cloud', or 'Python'.", "books": []}
                
        elif "hello" in query_lower or "hi" in query_lower:
            return {"text": "Hello! I am your Library System Assistant. Ask me to recommend books for any topic!", "books": []}
            
        return {"text": "I specialize in recommending books. Try asking me something like 'suggest books for machine learning'.", "books": []}

ai_assistant = AIAssistant()
