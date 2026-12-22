// One dish: a black panel, the photograph and, under it on a line of its own, the figure that makes it,
// in clay on black. The engine's selection controller checks every rule; this only shows them.
import { useEffect, useId, useRef, useState } from 'react';
import type { MenuItem } from '@profitstudio/restaurant-engine';
import { useItemSelection } from '@profitstudio/restaurant-engine/react';
import { useDishes } from '../lib/dishes';
import { money, price } from '../lib/format';
import { itemImage } from '../lib/images';
import { cart } from '../lib/store';
import { Figure, Photo } from './Art';
import { calm } from './ui';

export function Close({ onClick }: { onClick(): void }) {
  return <button type="button" className="close" aria-label="Close" onClick={onClick}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" /></svg></button>;
}

export function Stepper({ value, max, onChange, onRemove, label, of }: { value: number; max?: number; onChange(n: number): void; onRemove?(): void; label: string; of?: string }) {
  const remove = value === 1 && !!onRemove; const suffix = of ? ` ${of}` : '';
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button type="button" aria-label={remove ? `Remove${suffix}` : `One fewer${suffix}`} disabled={value <= 1 && !onRemove} onClick={() => (remove ? onRemove!() : onChange(value - 1))}><svg viewBox="0 0 20 20" aria-hidden="true">{remove ? <path d="M5 5l10 10M15 5L5 15" /> : <path d="M4 10h12" />}</svg></button>
      <output aria-live="polite">{value}</output>
      <button type="button" aria-label={`One more${suffix}`} disabled={max !== undefined && value >= max} onClick={() => onChange(value + 1)}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12M10 4v12" /></svg></button>
    </div>
  );
}

export function DishWindow({ item, currency, onClose }: { item: MenuItem; currency: string; onClose(did: boolean): void }) {
  const ref = useRef<HTMLDialogElement>(null); const did = useRef(false); const uid = useId();
  const { greek, figureOf } = useDishes(); const sel = useItemSelection(item); const [attempt, setAttempt] = useState(0);
  const path = itemImage(item); const word = greek(item.name);
  useEffect(() => { ref.current?.showModal(); }, []);
  // The first size there is stands ready, so the price is there from the start; the engine still decides what is valid.
  const { selection, variantId } = sel;
  useEffect(() => { const first = item.variants.find((v) => v.available); if (!variantId && first) selection.chooseVariant(first.id); }, [item, selection, variantId]);
  // After a refused "Add", bring the first problem into view and give it focus.
  useEffect(() => {
    if (!attempt) return;
    const el = ref.current?.querySelector<HTMLElement>('.problem');
    el?.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' }); el?.focus({ preventScroll: true });
  }, [attempt]);
  const sizeMissing = attempt > 0 && item.variants.length > 0 && !variantId && !!sel.problem;
  const total = sel.unitEstimate !== null ? sel.unitEstimate * sel.quantity : null;
  const add = () => { const line = sel.selection.confirm(); if (!line) { setAttempt((n) => n + 1); return; } cart.add(line); did.current = true; ref.current?.close(); };
  return (
    <dialog ref={ref} className={`window${path ? '' : ' window--paint'}`} aria-labelledby={`${uid}h`} onClose={() => onClose(did.current)} onClick={(e) => { if (e.target === e.currentTarget) ref.current?.close(); }}>
      <form className="make" onSubmit={(e) => { e.preventDefault(); add(); }} noValidate>
        <Close onClick={() => ref.current?.close()} />
        <div className="make-scroll">
          <div className="make-show" aria-hidden="true">
            {path && <Photo path={path} sizes="(max-width: 799px) 100vw, 640px" eager className="make-pic" />}
            <div className="make-line"><Figure name={figureOf(item.name)} on="black" sizes="600px" /></div>
          </div>
          <div className="make-say">
            <header>
              <h2 id={`${uid}h`} className="t-big">{item.name}</h2>
              {word && <p lang="el" className="greek">{word}</p>}
              {item.description && <p className="make-text">{item.description}</p>}
            </header>
            {item.variants.length > 0 && (
              <fieldset className="group" aria-invalid={sizeMissing || undefined} aria-describedby={sizeMissing ? `${uid}size` : undefined}>
                <legend><span className="group-name">How you want it</span></legend>
                <div className="opts opts--big">
                  {item.variants.map((v) => (
                    <label key={v.id} className="opt"><input type="radio" name={`${uid}v`} checked={variantId === v.id} disabled={!v.available} onChange={() => sel.selection.chooseVariant(v.id)} /><span>{v.name}</span><span className="opt-more">{v.available ? price(v.price, currency) : 'sold out'}</span></label>
                  ))}
                </div>
                {sizeMissing && <p id={`${uid}size`} className="problem" role="alert" tabIndex={-1}>{sel.problem}</p>}
              </fieldset>
            )}
            {sel.groups.map((g) => (
              <fieldset key={g.group.id} className="group" aria-describedby={g.problem ? `${uid}${g.group.id}` : undefined} aria-invalid={g.problem ? true : undefined}>
                <legend><span className="group-name">{g.group.name}</span> <span className="group-rule">{g.rule}</span></legend>
                <div className="opts">
                  {g.group.options.map((o) => (
                    <label key={o.id} className="opt"><input type={g.control} name={`${uid}g${g.group.id}`} checked={g.selected.includes(o.id)} disabled={!o.available} onChange={() => sel.selection.toggleOption(g.group.id, o.id)} /><span>{o.name}</span>{!o.available ? <span className="opt-more">sold out</span> : o.priceDelta ? <span className="opt-more">+{price(o.priceDelta, currency)}</span> : null}</label>
                  ))}
                </div>
                {g.problem && <p id={`${uid}${g.group.id}`} className="problem" tabIndex={-1}>{g.problem}</p>}
              </fieldset>
            ))}
            {item.allowInstructions && <div className="field"><label htmlFor={`${uid}note`}>Note for the kitchen <span className="field-opt">(optional)</span></label><textarea id={`${uid}note`} maxLength={200} rows={2} value={sel.instructions} onChange={(e) => sel.selection.setInstructions(e.target.value)} /></div>}
            <div className="facts">
              {item.dietaryTags.length > 0 && <p>{item.dietaryTags.map((t) => t.label).join(', ')}</p>}
              {item.allergenInfo === 'provided'
                ? (item.allergens.length > 0 ? <p><strong>Allergens:</strong> {item.allergens.map((a) => `${a.label}${a.level === 'may_contain' ? ' (may contain)' : ''}`).join(', ')}</p> : <p>No listed allergens.</p>)
                : <p>Allergen information not provided. Ask us before you order.</p>}
            </div>
          </div>
        </div>
        {attempt > 0 && sel.problem && !sizeMissing && !sel.groups.some((g) => g.problem) && <p className="problem make-problem" role="alert" tabIndex={-1}>{sel.problem}</p>}
        <div className="make-foot">
          <Stepper value={sel.quantity} max={item.maxQuantity} onChange={(n) => sel.selection.setQuantity(n)} label="Quantity" />
          <button type="submit" className="btn btn--clay make-add"><span>Add to order</span>{total !== null && <span>{money(total, currency)}</span>}</button>
        </div>
      </form>
    </dialog>
  );
}
