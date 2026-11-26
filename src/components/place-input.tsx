import { useEffect, useRef, useState } from 'react';
import { Loader2, LocateFixed } from 'lucide-react';
import { resolvePlace, searchPlaces, type LatLng, type Place, type Suggestion } from '@/lib/geo';

export function PlaceInput({ icon, label, placeholder, value, onText, onSelect, near, onLocate, locateLabel, locating }: {
  icon: React.ReactNode; label: string; placeholder: string; value: string; onText: (v: string) => void; onSelect: (p: Place) => void;
  near?: LatLng | null; onLocate?: () => void; locateLabel?: string; locating?: boolean;
}) {
  const [items, setItems] = useState<Suggestion[]>([]); const [open, setOpen] = useState(false); const [loading, setLoading] = useState(false); const typed = useRef(false);
  useEffect(() => {
    if (!typed.current) return; const ac = new AbortController();
    const id = setTimeout(async () => { setLoading(true); try { setItems(await searchPlaces(value, near, ac.signal)); setOpen(true); } catch { /* ignore */ } setLoading(false); }, 350);
    return () => { clearTimeout(id); ac.abort(); };
  }, [value, near]);
  async function pick(s: Suggestion) { typed.current = false; setOpen(false); setItems([]); setLoading(true); try { onSelect(await resolvePlace(s)); } catch { /* ignore */ } setLoading(false); }
  return <div className="place-input">
    <label className="field"><span>{icon} {label}</span>
      <div className="place-row"><input value={value} placeholder={placeholder} autoComplete="off" onFocus={() => items.length && setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 200)} onChange={e => { typed.current = true; onText(e.target.value); }} />{loading && <Loader2 size={16} className="animate-spin" />}</div>
    </label>
    {onLocate && <button type="button" className="locate-btn" onClick={onLocate} disabled={locating}>{locating ? <Loader2 size={14} className="animate-spin" /> : <LocateFixed size={14} />} {locateLabel}</button>}
    {open && items.length > 0 && <ul className="place-list" role="listbox">{items.map(p => <li key={p.id}><button type="button" onMouseDown={e => e.preventDefault()} onClick={() => void pick(p)}>{p.label}</button></li>)}</ul>}
  </div>;
}
