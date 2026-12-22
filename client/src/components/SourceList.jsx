export default function SourceList({ sources }) {
  if (!sources.length) return null;
  return (
    <>
      <h2>Sources</h2>
      <ul>
        {sources.map((source) => (
          <li key={source.ref} className={source.cited ? 'card cited' : 'card'}>
            <strong>
              [{source.ref}] {source.url ? <a href={source.url} target="_blank" rel="noreferrer">{source.title}</a> : source.title}
            </strong>
            <small>similarity {source.score}{source.cited ? ' · cited' : ''}</small>
            <p>{source.snippet}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
