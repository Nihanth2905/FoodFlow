import Icon from './Icon.jsx';

export const pages = {
  overview: { title: 'Overview', icon: 'overview', hint: 'See what needs attention and how your batches are used.' },
  inventory: { title: 'Inventory', icon: 'all', hint: 'Manage active batches and record what happens to each one.' },
  analytics: { title: 'Waste Analytics', icon: 'analytics', hint: 'All-time results by completed batch, regardless of weight or quantity.' },
  history: { title: 'History', icon: 'history', hint: 'Completed batches, most recent first. History is read-only.' },
};

export default function Navigation({ page, navigate }) {
  return <nav aria-label="Main">
    {Object.entries(pages).map(([key, entry]) =>
      <button key={key} aria-current={page === key ? 'page' : undefined} onClick={() => navigate(key)}>
        <Icon name={entry.icon} />{entry.title}
      </button>)}
  </nav>;
}
