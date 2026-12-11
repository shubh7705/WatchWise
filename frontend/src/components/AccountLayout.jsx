import React from 'react';
import { useMovies } from '../context/useMovies';

export function AccountLayout({ title, children }) {
  const { movies } = useMovies();
  const film = movies.find(movie => movie.backdrop);
  return <div className="app-container account-layout">
    {film && <aside className="account-art">
      <img src={film.backdrop} alt=""/>
      <div><small>{[film.release_year, film.language].filter(Boolean).join(' · ')}</small><strong>{film.title}</strong></div>
    </aside>}
    <section className="account-form"><h1>{title}</h1>{children}</section>
  </div>;
}
