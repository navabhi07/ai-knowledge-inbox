import { useState } from 'react';
import { useAsync } from '../hooks/useAsync.js';

export default function AddItemForm({ onAdd }) {
  const [type, setType] = useState('note');
  const [value, setValue] = useState('');
  const { run, loading, error } = useAsync(onAdd);

  async function handleSubmit(event) {
    event.preventDefault();
    const saved = await run(type === 'note' ? { type, content: value } : { type, url: value });
    if (saved) setValue('');
  }

  const inputProps = { value, disabled: loading, onChange: (e) => setValue(e.target.value) };

  return (
    <form onSubmit={handleSubmit}>
      <h2>Add content</h2>
      <select value={type} disabled={loading} onChange={(e) => { setType(e.target.value); setValue(''); }}>
        <option value="note">Note</option>
        <option value="url">URL</option>
      </select>
      {type === 'note' ? (
        <textarea rows={5} placeholder="Write a note..." {...inputProps} />
      ) : (
        <input type="url" placeholder="https://..." {...inputProps} />
      )}
      <button disabled={loading || !value.trim()}>{loading ? 'Saving...' : 'Save'}</button>
      {error && <p className="error" role="alert">{error}</p>}
    </form>
  );
}
