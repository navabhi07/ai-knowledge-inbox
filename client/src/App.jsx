import AddItemForm from './components/AddItemForm.jsx';
import ItemList from './components/ItemList.jsx';
import AskPanel from './components/AskPanel.jsx';
import { useItems } from './hooks/useItems.js';

export default function App() {
  const { items, loading, error, addItem } = useItems();

  return (
    <main>
      <h1>AI Knowledge Inbox</h1>
      <div className="columns">
        <section>
          <AddItemForm onAdd={addItem} />
          <ItemList items={items} loading={loading} error={error} />
        </section>
        <AskPanel />
      </div>
    </main>
  );
}
