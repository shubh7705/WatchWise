import { createContext, useContext } from 'react';

export const MovieContext = createContext();

export const RATING_LEVELS = [
  { value: 1, label: 'Skip', color: '#ff687e', description: 'Not worth your time' },
  { value: 2, label: 'Time Pass', color: '#ffb523', description: 'Decent one-time watch' },
  { value: 3, label: 'Go For It', color: '#00bb97', description: 'Good entertaining movie' },
  { value: 4, label: 'Must Watch', color: '#7b82ff', description: 'Highly recommended' },
  { value: 5, label: 'Perfection', color: '#af51ff', description: 'Flawless work' }
];

export const MOODS = [
  { id: 'adrenaline', label: 'Action', desc: 'Fast, explosive and intense pacing', color: '#f43f5e', bg: 'rgba(244, 63, 94, 0.12)' },
  { id: 'mind-bending', label: 'Mystery & Thriller', desc: 'Deep twists, psychology and suspense', color: '#0284c7', bg: 'rgba(2, 132, 199, 0.12)' },
  { id: 'emotional', label: 'Drama', desc: 'Emotional depth and character journeys', color: '#e11d48', bg: 'rgba(225, 29, 72, 0.12)' },
  { id: 'romantic', label: 'Romance', desc: 'Love stories and memorable relationships', color: '#fb7185', bg: 'rgba(251, 113, 133, 0.12)' },
  { id: 'popcorn', label: 'Comedy & Entertainment', desc: 'Accessible entertainment and laughs', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.12)' },
  { id: 'dark', label: 'Crime & Noir', desc: 'Underworld tension and gritty storylines', color: '#64748b', bg: 'rgba(100, 116, 139, 0.12)' },
  { id: 'masterpiece', label: 'Critically Acclaimed', desc: 'Celebrated direction and storytelling', color: '#10b981', bg: 'rgba(16, 185, 129, 0.12)' }
];

export const useMovies = () => useContext(MovieContext);
