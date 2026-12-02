import { about, education } from '../data/content';
import Prompt from '../ui/Prompt';

/** B1. */
export default function About() {
  return (
    <div className="about">
      <header className="plate-head">
        <Prompt cmd="cat about.md" />
        <h2 className="display">About</h2>
      </header>

      <div className="about-grid">
        <div className="about-text">
          <p className="lead">{about.lead}</p>
          {about.paragraphs.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
        </div>

        <figure className="about-photo">
          <div className="photo">
            <img src={about.photo} alt="Suhas on a crowded street at night, a lit Christmas tree behind him" loading="lazy" width={1500} height={2000} />
          </div>
          <figcaption>
            <span className="label">Fig. 2</span>
            <span className="cmt">{`// ${about.photoCaption}`}</span>
          </figcaption>
        </figure>

        <aside className="about-side">
          <section>
            <Prompt as="h3" cmd="ls education/" />
            <ol className="edu">
              {education.map((e) => (
                <li key={e.school}>
                  <span className="mono">{e.when}</span>
                  <b>{e.school}</b>
                  <span>{e.what}</span>
                </li>
              ))}
            </ol>
          </section>
          <section>
            <Prompt as="h3" cmd="cat interests.txt" />
            <ul className="holes">
              {about.rabbitHoles.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
