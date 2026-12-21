import { ChangeEvent, FormEvent, KeyboardEvent as ReactKeyboardEvent, useState, useEffect, useRef } from "react";
import { X, Search, MapPin, Star } from "lucide-react";
import type { GeoPlace, SearchType } from "../../types";
import { countries } from "../../data/countries";
import { useWeatherStore } from "../../store/useWeatherStore";
import { getCountryName } from "../../utils";
import styles from "./Form.module.css";
import Alert from "../Alert/Alert";

type FormProps = {
  isOpen: boolean;
  onClose: () => void;
  // Resolves with null on success, or an error message to show in the modal
  fetchWeather: (search: SearchType) => Promise<string | null>;
  onLocate: () => void;
};

const SUGGESTIONS_DEBOUNCE_MS = 350;

export default function Form({ isOpen, onClose, fetchWeather, onLocate }: FormProps) {
  const suggestions = useWeatherStore((s) => s.suggestions);
  const fetchSuggestions = useWeatherStore((s) => s.fetchSuggestions);
  const clearSuggestions = useWeatherStore((s) => s.clearSuggestions);
  const fetchWeatherForPlace = useWeatherStore((s) => s.fetchWeatherForPlace);
  const favorites = useWeatherStore((s) => s.favorites);
  const removeFavorite = useWeatherStore((s) => s.removeFavorite);

  const [search, setSearch] = useState<SearchType>({
    city: "",
    country: "",
  });

  const [alert, setAlert] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const modalRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  // Keep the latest onClose without re-running the open/close effect on every render
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  // Set when the input text changes because a suggestion was picked
  const skipSuggestionsRef = useRef(false);

  // Focus trap, Escape key and scroll lock while open
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onCloseRef.current();
        return;
      }

      if (e.key === "Tab" && modalRef.current) {
        const focusable = modalRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    previousFocusRef.current = document.activeElement as HTMLElement;
    setAlert("");
    // Focus the input after the modal animation, with the last query selected so typing replaces it
    requestAnimationFrame(() => inputRef.current?.select());
    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
      clearSuggestions();
      previousFocusRef.current?.focus();
    };
  }, [isOpen, clearSuggestions]);

  // Debounced city suggestions while typing
  useEffect(() => {
    if (!isOpen) return;
    if (skipSuggestionsRef.current) {
      skipSuggestionsRef.current = false;
      return;
    }
    setActiveIndex(-1);
    const timer = setTimeout(() => {
      fetchSuggestions(search.city, search.country);
    }, SUGGESTIONS_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [isOpen, search.city, search.country, fetchSuggestions]);

  if (!isOpen) return null;

  const showSuggestions = suggestions.length > 0 && !isSubmitting;

  const handleChange = (
    e: ChangeEvent<HTMLInputElement> | ChangeEvent<HTMLSelectElement>,
  ) => {
    setSearch({
      ...search,
      [e.target.name]: e.target.value,
    });
  };

  // Shared submit flow: keep the modal open and show the error if it fails
  const runSearch = async (request: () => Promise<string | null>) => {
    setAlert("");
    setIsSubmitting(true);
    clearSuggestions();
    try {
      const errorMessage = await request();
      if (errorMessage) {
        setAlert(errorMessage);
      } else {
        onClose();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectSuggestion = (place: GeoPlace) => {
    // Only skip if the text actually changes, otherwise the effect would not run to reset it
    if (place.name !== search.city || place.country !== search.country) {
      skipSuggestionsRef.current = true;
    }
    setSearch({ city: place.name, country: place.country });
    runSearch(() => fetchWeatherForPlace(place));
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const city = search.city.trim();
    if (!city) {
      setAlert("Escribe el nombre de una ciudad.");
      return;
    }
    runSearch(() => fetchWeather({ city, country: search.country }));
  };

  const handleInputKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (!showSuggestions) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      selectSuggestion(suggestions[activeIndex]);
    }
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div
        className={styles.modal}
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="search-title"
      >
        {/* Header */}
        <div className={styles.modalHeader}>
          <h2 id="search-title" className={styles.modalTitle}>Buscar ciudad</h2>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Cerrar buscador">
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {/* Form Body */}
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          {alert && <Alert>{alert}</Alert>}

          <div className={styles.field}>
            <label htmlFor="city" className={styles.label}>Ciudad</label>
            <div className={styles.cityField}>
              <Search size={18} className={styles.inputIcon} aria-hidden="true" />
              <input
                ref={inputRef}
                id="city"
                type="text"
                name="city"
                placeholder="Madrid, Tokio, Nueva York…"
                value={search.city}
                onChange={handleChange}
                onKeyDown={handleInputKeyDown}
                required
                maxLength={100}
                autoComplete="off"
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={showSuggestions}
                aria-controls="city-suggestions"
                aria-activedescendant={
                  showSuggestions && activeIndex >= 0 ? `city-option-${activeIndex}` : undefined
                }
              />
              {showSuggestions && (
                <ul id="city-suggestions" className={styles.suggestions} role="listbox" aria-label="Ciudades sugeridas">
                  {suggestions.map((place, idx) => (
                    <li
                      key={`${place.lat},${place.lon}`}
                      id={`city-option-${idx}`}
                      role="option"
                      aria-selected={idx === activeIndex}
                      className={`${styles.suggestion} ${idx === activeIndex ? styles.suggestionActive : ""}`}
                      // Keep focus in the input so the list is not dismissed before the click
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => selectSuggestion(place)}
                    >
                      <span>{place.name}</span>
                      <span className={styles.suggestionMeta}>
                        {[place.state, getCountryName(place.country)].filter(Boolean).join(", ")}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <button type="button" className={styles.locate} onClick={onLocate} disabled={isSubmitting}>
            <span className={styles.locateIcon} aria-hidden="true">
              <MapPin size={16} />
            </span>
            Usar mi ubicación actual
          </button>

          {favorites.length > 0 && (
            <div className={styles.field}>
              <span id="favorites-label" className={styles.label}>
                <Star size={14} aria-hidden="true" />
                Favoritos
              </span>
              <ul className={styles.favorites} aria-labelledby="favorites-label">
                {favorites.map((place) => (
                  <li key={`${place.lat},${place.lon}`} className={styles.favorite}>
                    <button
                      type="button"
                      className={styles.favoriteBtn}
                      onClick={() => selectSuggestion(place)}
                      disabled={isSubmitting}
                      title={[place.name, place.state, getCountryName(place.country)].filter(Boolean).join(", ")}
                    >
                      {place.name}
                      <span className={styles.favoriteCountry}>{place.country}</span>
                    </button>
                    <button
                      type="button"
                      className={styles.favoriteRemove}
                      onClick={() => removeFavorite(place)}
                      aria-label={`Quitar ${place.name} de favoritos`}
                      title="Quitar de favoritos"
                    >
                      <X size={12} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className={styles.field}>
            <label htmlFor="country" className={styles.label}>País (opcional)</label>
            <div className={styles.selectWrapper}>
              <select
                id="country"
                name="country"
                value={search.country}
                onChange={handleChange}
              >
                <option value="">Cualquier país</option>
                {countries.map((country) => (
                  <option key={country.code} value={country.code}>
                    {country.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button className={styles.submit} type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Buscando…" : "Ver el clima"}
          </button>
        </form>
      </div>
    </div>
  );
}
