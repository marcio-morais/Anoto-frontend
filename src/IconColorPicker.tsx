import { useState } from "react";
import { COLORS, CategoryIcon, Glyph, ICONS, type Look } from "./categoryLooks";

const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** "Escolher ícone e cor": a preview button that opens colours, a search box and the icon grid. */
export default function IconColorPicker({ value, onChange }: { value: Look; onChange: (look: Look) => void }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const term = plain(search.trim());
  const icons = Object.entries(ICONS).filter(([, [label]]) => plain(label).includes(term));

  return (
    <div className="picker">
      <button type="button" className="picker-trigger" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <CategoryIcon category={value} size={34} />
        <span>Escolher ícone e cor</span>
      </button>
      {open && (
        <div className="picker-panel">
          <div className="picker-colors">
            {Object.entries(COLORS).map(([key, [label, hex]]) => (
              <button
                key={key}
                type="button"
                className="swatch"
                style={{ background: hex }}
                aria-label={`Cor ${label}`}
                aria-pressed={value.color === key}
                onClick={() => onChange({ ...value, color: key })}
              />
            ))}
          </div>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            // Enter here must not submit the surrounding form
            onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
            placeholder="Procurar ícone"
            aria-label="Procurar ícone"
          />
          <div className="picker-icons">
            {icons.map(([key, [label]]) => (
              <button
                key={key}
                type="button"
                title={label}
                aria-label={`Ícone ${label}`}
                aria-pressed={value.icon === key}
                onClick={() => onChange({ ...value, icon: key })}
              >
                <Glyph icon={key} size={22} />
              </button>
            ))}
            {icons.length === 0 && <span className="small muted">Nenhum ícone com esse nome.</span>}
          </div>
        </div>
      )}
    </div>
  );
}
