import { ArrowDownUp, Search, X } from "lucide-react";
import type { ReactNode } from "react";

type Props<S extends string> = {
  query: string;
  onQuery: (query: string) => void;
  placeholder: string;
  sort: S;
  onSort: (sort: S) => void;
  sorts: { id: S; label: string }[];
  shown: number;
  total: number;
  /** Filter chips for this list. */
  children?: ReactNode;
};

/** Search as you type, the list's own filters, and a sort order; the list updates with every key. */
export function ListTools<S extends string>({ query, onQuery, placeholder, sort, onSort, sorts, shown, total, children }: Props<S>) {
  return (
    <div className="list-tools">
      <div className="list-tools-row">
        <label className="list-search">
          <Search aria-hidden="true" size={16} />
          <input type="search" aria-label={placeholder} placeholder={placeholder} value={query} onChange={(e) => onQuery(e.target.value)} />
          {query && (
            <button type="button" className="planner-icon-button" aria-label="Hapus pencarian" onClick={() => onQuery("")}>
              <X aria-hidden="true" size={14} />
            </button>
          )}
        </label>
        <label className="list-sort">
          <ArrowDownUp aria-hidden="true" size={15} />
          <span className="jr-visually-hidden">Urutkan</span>
          <select value={sort} onChange={(e) => onSort(e.target.value as S)}>
            {sorts.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      {children && <div className="list-tools-filters">{children}</div>}
      <p className="list-count" aria-live="polite">
        {total === 0 ? "" : shown === total ? `${total} item` : `${shown} dari ${total} item`}
      </p>
    </div>
  );
}
