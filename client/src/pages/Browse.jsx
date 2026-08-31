import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { useAsync } from '../lib/useAsync';
import ListingGrid from '../components/ListingGrid';
import AdSlot from '../components/AdSlot';
import { EmptyState, ErrorNote, Field, SkeletonGrid } from '../components/Bits';

const SORTS = [
  ['newest', 'Newest first'],
  ['price-low', 'Price: low to high'],
  ['price-high', 'Price: high to low'],
  ['popular', 'Most viewed'],
];


/** Price inputs stay local until submitted; remounted when the URL changes. */
function PriceFilter({ minPrice, maxPrice, onApply }) {
  const [draft, setDraft] = useState({ minPrice, maxPrice });
  return (
    <form
      className="row"
      onSubmit={(event) => {
        event.preventDefault();
        onApply(draft);
      }}
    >
      <input
        className="input"
        type="number"
        min="0"
        placeholder="Min"
        value={draft.minPrice}
        onChange={(e) => setDraft((d) => ({ ...d, minPrice: e.target.value }))}
        aria-label="Minimum price"
      />
      <input
        className="input"
        type="number"
        min="0"
        placeholder="Max"
        value={draft.maxPrice}
        onChange={(e) => setDraft((d) => ({ ...d, maxPrice: e.target.value }))}
        aria-label="Maximum price"
      />
      <button className="btn btn-sm" type="submit">
        Go
      </button>
    </form>
  );
}

function LocationFilter({ location, onApply }) {
  const [draft, setDraft] = useState(location);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onApply({ location: draft });
      }}
    >
      <Field>
        <input
          className="input"
          placeholder="City or area"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          aria-label="Location"
        />
      </Field>
    </form>
  );
}

export default function Browse() {
  const [params, setParams] = useSearchParams();
  const meta = useAsync(() => api.categories());

  const filters = {
    q: params.get('q') || '',
    category: params.get('category') || '',
    condition: params.get('condition') || '',
    location: params.get('location') || '',
    minPrice: params.get('minPrice') || '',
    maxPrice: params.get('maxPrice') || '',
    sort: params.get('sort') || 'newest',
    featured: params.get('featured') || '',
    page: Number(params.get('page')) || 1,
  };

  const { data, loading, error } = useAsync(
    () => api.listings({ ...filters, limit: 24 }),
    [
      filters.q,
      filters.category,
      filters.condition,
      filters.location,
      filters.minPrice,
      filters.maxPrice,
      filters.sort,
      filters.featured,
      filters.page,
    ]
  );

  const update = (patch) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(patch)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    if (!('page' in patch)) next.delete('page');
    setParams(next);
  };

  const activeConditions = filters.condition ? filters.condition.split(',') : [];
  const toggleCondition = (value) => {
    const next = activeConditions.includes(value)
      ? activeConditions.filter((c) => c !== value)
      : [...activeConditions, value];
    update({ condition: next.join(',') });
  };

  const hasFilters =
    filters.q || filters.category || filters.condition || filters.location ||
    filters.minPrice || filters.maxPrice || filters.featured;

  return (
    <div className="container section">
      <div className="browse-grid">
        <aside className="filters-panel stack">
          <div className="card">
            <div className="filter-group">
              <div className="row-between">
                <h4 style={{ margin: 0 }}>Filters</h4>
                {hasFilters && (
                  <button className="chip" type="button" onClick={() => setParams({})}>
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div className="filter-group">
              <h4>Category</h4>
              <div className="chip-row">
                <button
                  type="button"
                  className={`chip${filters.category ? '' : ' on'}`}
                  onClick={() => update({ category: '' })}
                >
                  All
                </button>
                {(meta.data?.categories || []).map((cat) => (
                  <button
                    key={cat.slug}
                    type="button"
                    className={`chip${filters.category === cat.slug ? ' on' : ''}`}
                    onClick={() => update({ category: cat.slug })}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="filter-group">
              <h4>Condition</h4>
              <div className="chip-row">
                {(meta.data?.conditions || []).map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    className={`chip${activeConditions.includes(c.value) ? ' on' : ''}`}
                    onClick={() => toggleCondition(c.value)}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="filter-group">
              <h4>Price</h4>
              <PriceFilter
                key={`${filters.minPrice}-${filters.maxPrice}`}
                minPrice={filters.minPrice}
                maxPrice={filters.maxPrice}
                onApply={update}
              />
            </div>

            <div className="filter-group">
              <h4>Location</h4>
              <LocationFilter
                key={filters.location}
                location={filters.location}
                onApply={update}
              />
            </div>

            <div className="filter-group">
              <label className="checkbox">
                <input
                  type="checkbox"
                  checked={filters.featured === 'true'}
                  onChange={(e) => update({ featured: e.target.checked ? 'true' : '' })}
                />
                Promoted listings only
              </label>
            </div>
          </div>

          <AdSlot placement="browse-sidebar" limit={1} />
        </aside>

        <section className="stack">
          <div className="row-between wrap">
            <div>
              <h1 style={{ fontSize: '1.35rem' }}>
                {filters.q ? `“${filters.q}”` : filters.category
                  ? meta.data?.categories?.find((c) => c.slug === filters.category)?.name || 'Browse'
                  : 'All listings'}
              </h1>
              <p className="faint">
                {loading ? 'Searching…' : `${data?.total ?? 0} item${data?.total === 1 ? '' : 's'}`}
                {filters.location && ` in ${filters.location}`}
              </p>
            </div>
            <select
              className="select"
              style={{ width: 'auto' }}
              value={filters.sort}
              onChange={(e) => update({ sort: e.target.value })}
              aria-label="Sort listings"
            >
              {SORTS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <ErrorNote>{error}</ErrorNote>

          {loading ? (
            <SkeletonGrid count={9} />
          ) : data?.listings?.length ? (
            <>
              <ListingGrid listings={data.listings} />
              {data.pages > 1 && (
                <div className="row center" style={{ justifyContent: 'center', marginTop: 20 }}>
                  <button
                    className="btn btn-outline"
                    disabled={filters.page <= 1}
                    onClick={() => update({ page: String(filters.page - 1) })}
                  >
                    ← Previous
                  </button>
                  <span className="muted small">
                    Page {filters.page} of {data.pages}
                  </span>
                  <button
                    className="btn btn-outline"
                    disabled={filters.page >= data.pages}
                    onClick={() => update({ page: String(filters.page + 1) })}
                  >
                    Next →
                  </button>
                </div>
              )}
            </>
          ) : (
            <EmptyState icon="🔍" title="No matches">
              Try a different search, or widen your filters.
            </EmptyState>
          )}
        </section>
      </div>
    </div>
  );
}
