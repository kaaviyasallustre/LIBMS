import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from models import Book
from extensions import db

class RecommenderService:
    def __init__(self):
        self.df = None
        self.cosine_sim = None
        
    def _prepare_data(self):
        books = Book.query.all()
        if not books:
            return False
            
        data = [{
            'id': b.id,
            'book_id': b.book_id,
            'title': b.title,
            'category': b.category,
            'rating': b.rating,
            'description': b.description,
            'author': b.author
        } for b in books]
        
        self.df = pd.DataFrame(data)
        
        # Combine features for similarity
        self.df['combined_features'] = self.df['title'].astype(str) + " " + \
                                       self.df['category'].astype(str) + " " + \
                                       self.df['description'].astype(str) + " " + \
                                       self.df['author'].astype(str)
                                       
        tfidf = TfidfVectorizer(stop_words='english')
        tfidf_matrix = tfidf.fit_transform(self.df['combined_features'])
        
        self.cosine_sim = cosine_similarity(tfidf_matrix, tfidf_matrix)
        return True

    def get_recommendations(self, target_book_id, limit=5):
        if self.df is None or self.cosine_sim is None:
            if not self._prepare_data():
                return []
                
        if target_book_id not in self.df['id'].values:
            return []
            
        idx = self.df[self.df['id'] == target_book_id].index[0]
        sim_scores = list(enumerate(self.cosine_sim[idx]))
        sim_scores = sorted(sim_scores, key=lambda x: x[1], reverse=True)
        # Get top N similar books (skip the first one as it's the book itself)
        sim_scores = sim_scores[1:limit+1]
        
        book_indices = [i[0] for i in sim_scores]
        return self.df.iloc[book_indices].to_dict('records')
        
    def get_popular_books(self, limit=5):
        if self.df is None:
            if not self._prepare_data():
                return []
        
        # Simple popularity based on rating
        popular = self.df.sort_values(by='rating', ascending=False).head(limit)
        return popular.to_dict('records')

recommender = RecommenderService()
