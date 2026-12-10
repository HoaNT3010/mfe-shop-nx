import { useEffect, useState } from 'react';
import { CATEGORIES, SORTS, STORES, onUrlStateChange, readUrlState, urlWithState, writeUrlState } from '@shop/contracts';
import { Button } from '@shop/ui';

function storeLink(id) {
  const url = urlWithState('/stores', { store: id });
  return url.pathname + url.search;
}

// The filter bar, owned by the shell (Explore team). It only WRITES the URL through the
// contract; it never imports Products. Products, the Deals iframe and the header search
// all follow the URL on their own.
export default function FilterBar() {
  const [state, setState] = useState(readUrlState);
  const [copied, setCopied] = useState(false);
  useEffect(() => onUrlStateChange(setState), []);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
    } catch {
      window.prompt('Copy this link', location.href); // clipboard blocked (e.g. inside a frame)
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="container-lg my-4">
      <div className="d-flex flex-wrap align-items-center gap-2 p-3 border rounded-3 bg-light">
        <strong className="me-1">Shop by</strong>
        {Object.entries(CATEGORIES).map(([id, label]) => (
          <Button
            key={id}
            variant={state.category === id ? 'solid' : 'outline'}
            aria-pressed={state.category === id}
            data-category={id}
            onClick={() => writeUrlState({ category: state.category === id ? null : id })}
          >
            {label}
          </Button>
        ))}
        <input
          type="search"
          className="form-control ms-md-auto"
          style={{ maxWidth: 200 }}
          placeholder="Search products"
          aria-label="Search products"
          value={state.q ?? ''}
          // replaceState while typing: one history entry for the whole search, not one per key
          onChange={(e) => writeUrlState({ q: e.target.value }, { replace: true })}
        />
        <select
          className="form-select"
          style={{ maxWidth: 190 }}
          aria-label="Sort"
          value={state.sort ?? ''}
          onChange={(e) => writeUrlState({ sort: e.target.value || null })}
        >
          <option value="">Sort: best selling</option>
          {Object.entries(SORTS).map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
        <Button variant="outline" onClick={copyLink} title="Copy a link to exactly this view">
          {copied ? 'Copied ✓' : 'Copy link'}
        </Button>
        <span className="w-100 small text-body-secondary">
          Pick up in store:{' '}
          {Object.entries(STORES).map(([id, label], i) => (
            <span key={id}>
              {i > 0 && ' · '}
              <a href={storeLink(id)}>{label}</a>
            </span>
          ))}
          <span className="ms-2">(links to the SSI stores page, which reads <code>?store=</code> on the server)</span>
        </span>
      </div>
    </div>
  );
}
