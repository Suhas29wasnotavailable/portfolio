import { experience } from '../data/content';
import Prompt from '../ui/Prompt';

const PIPELINE = [
  { t: 'Finance & vendor exports', s: '18+ AI tools' },
  { t: 'Python / pandas loader', s: 'idempotent, config-driven' },
  { t: 'PostgreSQL star schema', s: 'SCD-2 employees · two fact grains' },
  { t: 'Power BI', s: 'OU → BU → DU drill-down' },
];

/** C1. */
export default function Experience() {
  return (
    <div className="exp">
      <header className="plate-head">
        <Prompt cmd="cat experience.log" note="2 internships" />
        <h2 className="display">Experience</h2>
      </header>

      {experience.map((job, i) => (
        <article className="job" key={job.id} data-lead={i === 0 || undefined}>
          <div className="job-meta">
            <span className="job-n mono">{String(i + 1).padStart(2, '0')}</span>
            <a className="job-logo" href={job.website} target="_blank" rel="noreferrer" aria-label={`${job.company} website`}>
              <img src={job.logo} alt="" loading="lazy" />
            </a>
            <p className="mono">{job.period}</p>
            <p className="mono dim">{job.location}</p>
          </div>

          <div className="job-main">
            <h3>
              {job.role}
              <span>
                {job.company}
                {job.team ? `, ${job.team}` : ''}
              </span>
            </h3>
            <dl className="job-figures">
              {job.figures.map((f) => (
                <div key={f.label}>
                  <dt className="display">{f.value}</dt>
                  <dd>{f.label}</dd>
                </div>
              ))}
            </dl>

            {job.id === 'persistent' && (
              <figure className="pipeline">
                <figcaption className="label">pipeline.yml</figcaption>
                <ol>
                  {PIPELINE.map((p) => (
                    <li key={p.t}>
                      <b>{p.t}</b>
                      <span>{p.s}</span>
                    </li>
                  ))}
                </ol>
                <p className="assert">
                  <span className="tok-k">assert</span> reconciled_rows == <span className="tok-n">78_547</span>{'  '}
                  <span className="tok-c"># checked against finance on every rebuild</span>
                </p>
              </figure>
            )}

            <ul className="job-bullets">
              {job.bullets.map((b) => (
                <li key={b.slice(0, 30)}>{b}</li>
              ))}
            </ul>


            <ul className="job-stack">
              {job.stack.map((s) => (
                <li className="chip" key={s}>
                  {s}
                </li>
              ))}
            </ul>
          </div>
        </article>
      ))}
    </div>
  );
}
