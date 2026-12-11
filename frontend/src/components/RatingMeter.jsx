import React from 'react';
import { RATING_LEVELS } from '../context/useMovies';

export function RatingMeter({ stats }) {
  const { count, distribution } = stats;
  let end = 0;
  const segments = RATING_LEVELS.filter(level => distribution[level.value]).map(level => {
    const start = end;
    end += distribution[level.value] * 180 / count;
    return `${level.color} ${start}deg ${end}deg`;
  });
  const recommended = (distribution[4] || 0) + (distribution[5] || 0);
  return <section className="rating-meter">
    <h2>WatchWise meter</h2>
    <div className="meter-face">
      <div aria-hidden="true" className="meter-arc" style={count ? {
        background: `conic-gradient(from 270deg at 50% 100%, ${segments.join(', ')}, transparent 180deg)`
      } : undefined} />
      <div className="meter-value"><strong>{count ? Math.round(100 * recommended / count) + '%' : '—'}</strong>
        <span>{count ? `${recommended} of ${count} recommend` : 'No community ratings yet'}</span></div>
    </div>
    <ul className="meter-legend">{RATING_LEVELS.map(level => <li key={level.value}>
      <i style={{background:level.color}} />{level.label}<b>{count ? Math.round(distribution[level.value] * 100 / count) : 0}%</b>
    </li>)}</ul>
  </section>;
}
