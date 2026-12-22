export default function ItemList({ items, loading, error }) {
  return (
    <div>
      <h2>Saved items</h2>
      {loading && <p>Loading...</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {!loading && !error && items.length === 0 && <p>Nothing saved yet.</p>}
      <ul>
        {items.map((item) => (
          <li key={item.id} className="card">
            <strong>{item.title}</strong>
            <small>
              {item.sourceType} · {new Date(item.createdAt).toLocaleString()} · {item.chunkCount} chunk(s)
            </small>
            <p>{item.preview}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
