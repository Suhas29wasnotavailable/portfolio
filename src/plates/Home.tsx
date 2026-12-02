import { identity, proof, contact } from '../data/content';
import Prompt from '../ui/Prompt';

/** A1. The title sheet: who, what, proof, and how to read the map. */
export default function Home() {
  return (
    <div className="home">
      <div className="home-title">
        <p className="home-over">
          <span className="prompt">
            <b>suhas</b>@bengaluru<i>:</i>~<i>$</i>
          </span>{' '}
          whoami
          <span className="caret" aria-hidden="true" />
          <span className="home-coords">
            {identity.role} · {identity.coords}
          </span>
        </p>
        <h1 className="display home-name">
          <span className="first">{identity.first}</span>
          <span className="rest">
            {identity.rest}
            <span className="cmt home-y">{`// Y = ${identity.surname}`}</span>
          </span>
        </h1>
        <p className="home-statement">{identity.statement}</p>
        <ul className="home-focus">
          {identity.focus.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
        <div className="home-cta">
          <a className="btn solid" href="#/projects">
            ./run projects <span aria-hidden="true">→</span>
          </a>
          <a className="btn" href={`mailto:${contact.email}`}>
            {contact.email}
          </a>
        </div>
      </div>

      <figure className="home-portrait">
        <div className="photo">
          <img src={identity.portrait} alt="Suhas, seated by a window, arms folded, smiling" width={1206} height={936} />
        </div>
        <figcaption>
          <span className="label">Fig. 1</span>
          <span className="cmt">{'// the author'}</span>
        </figcaption>
      </figure>

      <Prompt cmd="./results --headline" />
      <ul className="home-proof">
        {proof.map((p) => (
          <li key={p.value}>
            <a href={p.to}>
              <b className="display">{p.value}</b>
              <span>{p.label}</span>
              <small>{p.source}</small>
              <i aria-hidden="true">↗</i>
            </a>
          </li>
        ))}
      </ul>

      <aside className="legend">
        <Prompt as="h2" cmd="man atlas" />
        <dl>
          <div>
            <dt>
              <kbd>←</kbd>
              <kbd>↑</kbd>
              <kbd>↓</kbd>
              <kbd>→</kbd>
            </dt>
            <dd>Move across the sheet</dd>
          </div>
          <div>
            <dt>
              <kbd>scroll</kbd>
            </dt>
            <dd>Past the edge, to the next page</dd>
          </div>
          <div>
            <dt>
              <kbd>⌘K</kbd>
            </dt>
            <dd>Go anywhere by name</dd>
          </div>
          <div>
            <dt>
              <kbd>click</kbd>
            </dt>
            <dd>A project, to run it</dd>
          </div>
        </dl>
      </aside>

      <figure className="codecard">
        <figcaption>
          <span>suhas.py</span>
          <i>A1 of 9</i>
        </figcaption>
        <pre>
          <code>
            {[
              <><span className="tok-k">class</span> <span className="tok-f">Suhas</span>(Engineer):</>,
              <>    studying = <span className="tok-s">"B.Tech CSE (AI)"</span></>,
              <>    at = <span className="tok-s">"Manipal Institute of Technology"</span></>,
              <>    city = <span className="tok-s">"Bengaluru"</span></>,
              <>    last_seen = <span className="tok-s">"Persistent Systems"</span>  <span className="tok-c"># C1</span></>,
              <>    focus = [<span className="tok-s">"retrieval"</span>, <span className="tok-s">"simulators"</span>, <span className="tok-s">"evals"</span>]</>,
              <>    internships, projects = <span className="tok-n">2</span>, <span className="tok-n">8</span>  <span className="tok-c"># C2</span></>,
            ].map((line, i) => (
              <span className="ln" key={i}>
                {line}
                {'\n'}
              </span>
            ))}
          </code>
        </pre>
      </figure>
    </div>
  );
}
