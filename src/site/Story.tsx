// The pot: the name, and the people painted on it.
import { useContent } from '../lib/content';
import { isFigure } from '../lib/figures';
import { Figure, Photo } from './Art';
import { PartLink } from './ui';

export function Story() {
  const c = useContent(); const cup = c.image('pot.image');
  return (
    <div className="story">
      {cup && <Photo path={cup.path} w={cup.w} alt={cup.alt} sizes="100vw" className="story-cup" first />}
      <div className="story-top"><h1 className="t-huge">{c.text('pot.title')}</h1><p className="lead">{c.text('pot.intro')}</p></div>
      <ul className="people">
        {c.list('pot.people').map((p, i) => (
          <li key={i} className={i % 2 ? 'on-black' : 'on-clay'}>
            {isFigure(p.figure) && <Figure name={p.figure} on={i % 2 ? 'black' : 'clay'} sizes="(max-width: 699px) 700px, 900px" />}
            <div className="people-say"><h2 className="t-big">{String(p.title ?? '')}</h2><p>{String(p.text ?? '')}</p></div>
          </li>
        ))}
      </ul>
      <p className="story-end"><PartLink className="btn"><span>See the menu</span></PartLink></p>
    </div>
  );
}
