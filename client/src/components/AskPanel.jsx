import { useState } from 'react';
import { api } from '../api/client.js';
import { useAsync } from '../hooks/useAsync.js';
import SourceList from './SourceList.jsx';

export default function AskPanel() {
  const [question, setQuestion] = useState('');
  const [result, setResult] = useState(null);
  const { run, loading, error } = useAsync(api.query);

  async function handleSubmit(event) {
    event.preventDefault();
    setResult(null);
    setResult((await run(question)) ?? null);
  }

  return (
    <section>
      <form onSubmit={handleSubmit}>
        <h2>Ask a question</h2>
        <input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="What did I save about...?" />
        <button disabled={loading || !question.trim()}>{loading ? 'Thinking...' : 'Ask'}</button>
        {error && <p className="error" role="alert">{error}</p>}
      </form>
      {result && (
        <>
          <h2>Answer</h2>
          <p className="answer">{result.answer}</p>
          <SourceList sources={result.sources} />
        </>
      )}
    </section>
  );
}
