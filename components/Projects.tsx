import { projects } from '@/data/projects';
import styles from './Projects.module.css';

function ProjectArt({ kind }: { kind: string }) {
  return (
    <svg className={styles.projectSvg} viewBox="0 0 220 124" fill="none" aria-hidden="true" focusable="false">
      {kind === 'orbitline' && <>
        <rect x="22" y="16" width="176" height="94" rx="12" fill="white" stroke="currentColor" strokeWidth="2.5" />
        <path d="M42 92H178M42 35V92" stroke="currentColor" strokeWidth="2" />
        <path d="M58 92V70M86 92V57M114 92V67M142 92V42M170 92V30" stroke="#B9A6FF" strokeWidth="15" />
        <path d="M51 66L81 51L110 59L140 34L171 25" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="140" cy="34" r="5" fill="#FFE14D" stroke="currentColor" strokeWidth="2" />
      </>}
      {kind === 'fieldmesh' && <>
        <path d="M48 32L110 61L174 30M46 94L110 61L177 96" stroke="currentColor" strokeWidth="2.5" strokeDasharray="5 5" />
        <rect x="13" y="14" width="65" height="35" rx="9" fill="white" stroke="currentColor" strokeWidth="2.5" />
        <rect x="143" y="12" width="63" height="35" rx="9" fill="white" stroke="currentColor" strokeWidth="2.5" />
        <rect x="13" y="78" width="65" height="33" rx="9" fill="white" stroke="currentColor" strokeWidth="2.5" />
        <rect x="143" y="79" width="63" height="33" rx="9" fill="white" stroke="currentColor" strokeWidth="2.5" />
        <circle cx="110" cy="61" r="21" fill="#FFE14D" stroke="currentColor" strokeWidth="2.5" />
        <path d="M101 61L107 67L119 54M26 32H42L47 23L54 39L61 32H66M155 29H193M26 94H65M155 96H192" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </>}
      {kind === 'ledgerline' && <>
        <rect x="19" y="16" width="182" height="94" rx="10" fill="white" stroke="currentColor" strokeWidth="2.5" />
        <path d="M19 40H201M110 16V110M19 64H201M19 88H201" stroke="currentColor" strokeWidth="2" />
        <path d="M31 28H83M126 28H180M31 52H69M31 76H76M31 100H60M126 76H176" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
        <path d="M133 51L139 57L151 46M134 98L140 104L152 93" stroke="#23754D" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="187" cy="76" r="8" fill="#FF6FB5" stroke="currentColor" strokeWidth="2" />
      </>}
      {kind === 'deskline' && <>
        <rect x="16" y="13" width="141" height="88" rx="11" fill="white" stroke="currentColor" strokeWidth="2.5" />
        <path d="M16 36H157M30 25H73M32 51H132M32 64H115M32 77H89" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        <path d="M103 60H190C196 60 201 65 201 71V96C201 102 196 107 190 107H139L123 117V107H103C97 107 92 102 92 96V71C92 65 97 60 103 60Z" fill="#FFE14D" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M107 77H182M107 90H165" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </>}
      {kind === 'routecast' && <>
        <rect x="16" y="11" width="188" height="102" rx="12" fill="white" stroke="currentColor" strokeWidth="2.5" />
        <path d="M16 42H204M16 82H204M59 11V113M109 11V113M164 11V113" stroke="#D2D7DB" strokeWidth="10" />
        <path d="M43 91H84V61H139V30H179" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="43" cy="91" r="9" fill="#7CF2C1" stroke="currentColor" strokeWidth="2.5" />
        <circle cx="139" cy="61" r="6" fill="#FFE14D" stroke="currentColor" strokeWidth="2.5" />
        <path d="M179 43C179 43 166 30 166 22C166 5 192 5 192 22C192 30 179 43 179 43Z" fill="#FF6FB5" stroke="currentColor" strokeWidth="2.5" />
        <circle cx="179" cy="22" r="4" fill="white" />
      </>}
      {kind === 'signalwell' && <>
        <path d="M47 62H173M110 39V85" stroke="currentColor" strokeWidth="2.5" strokeDasharray="5 5" />
        <rect x="18" y="41" width="58" height="42" rx="10" fill="white" stroke="currentColor" strokeWidth="2.5" />
        <rect x="82" y="9" width="58" height="34" rx="10" fill="#FFE14D" stroke="currentColor" strokeWidth="2.5" />
        <rect x="144" y="41" width="58" height="42" rx="10" fill="white" stroke="currentColor" strokeWidth="2.5" />
        <rect x="82" y="84" width="58" height="32" rx="10" fill="#7CF2C1" stroke="currentColor" strokeWidth="2.5" />
        <path d="M32 55H61M32 68H51M97 25H125M158 55H187M158 68H178M97 100H125" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </>}
    </svg>
  );
}

export default function Projects() {
  return (
    <section id="work" className={styles.work} aria-labelledby="work-title">
      <div className={styles.heading}>
        <h2 id="work-title">Stuff we’ve<br />shipped <span className={styles.peace}>✌︎</span></h2>
        <p>Selected projects across AI, cloud, data platforms, product engineering and integration.</p>
      </div>

      <ul className={styles.projectList}>
        {projects.map(project => (
          <li key={project.id} className={styles.enter}>
            <article className={styles.projectCard} data-tone={project.tone}>
              <div className={styles.projectArt}>
                <ProjectArt kind={project.id} />
                <div className={styles.metadata}>
                  <span>{project.category}</span>
                  <time dateTime={project.year}>{project.year}</time>
                </div>
              </div>
              <div className={styles.projectBody}>
                <h3>{project.name}</h3>
                <p>{project.summary}</p>
                <ul className={styles.stack} aria-label={`${project.name} technologies`}>
                  {project.stack.map(technology => <li key={technology}>{technology}</li>)}
                </ul>
                <div className={styles.result}>
                  <strong>{project.metric.value}</strong>
                  <span>{project.metric.label}</span>
                </div>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </section>
  );
}
