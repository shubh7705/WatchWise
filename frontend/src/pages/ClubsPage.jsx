import React from 'react';
import { Users, Plus, ArrowRight, Check } from 'lucide-react';
import { useMovies } from '../context/useMovies';
import { useAuth } from '../context/useAuth';

export const ClubsPage = ({ onSelectClub, onOpenCreateClub }) => {
  const { clubs, joinClub } = useMovies();
  const { currentUser } = useAuth();

  return (
    <div className="app-container" style={{ paddingBottom: '70px' }}>
      <div className="library-heading"><h1>Movie clubs</h1>
        <button
          onClick={onOpenCreateClub}
          className="btn btn-primary btn-lg"
          style={{ borderRadius: 'var(--radius-sm)' }}
        >
          <Plus size={18} /> Start a New Club
        </button>
      </div>

      <div className="club-grid">
        {clubs.map(club => {
          const joined = currentUser && club.is_member;
          return <article key={club.id} className="club-card">
            <button className="club-cover" onClick={() => onSelectClub(club.id)} aria-label={'Open ' + club.name}>
              {club.avatar && <img src={club.avatar} alt=""/>}
              <span><small>{club.category}</small><strong>{club.name}</strong></span>
            </button>
            <div className="club-summary">
              <div className="club-meta"><Users size={15}/> {club.member_count} {club.member_count === 1 ? 'member' : 'members'}
                {joined && <span><Check size={14}/> Joined</span>}
              </div>
              {club.description && <p>{club.description}</p>}
              <div className="club-links">
                <button className="btn btn-secondary btn-sm" onClick={() => joinClub(club.id)}>{joined ? 'Leave Club' : 'Join Club'}</button>
                <button className="text-action" onClick={() => onSelectClub(club.id)}>Open Feed ({club.post_count}) <ArrowRight size={15}/></button>
              </div>
            </div>
          </article>;
        })}
      </div>
      {!clubs.length && <p className="muted">No movie clubs yet.</p>}
    </div>
  );
};
