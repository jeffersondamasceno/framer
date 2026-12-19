import { SlidersHorizontal } from 'lucide-react';
import { CATEGORIES } from '../../data/mockArtwork';
import {
  PRICE_SLIDER_MAX,
  PRICE_SLIDER_MIN,
  PRICE_SLIDER_STEP,
  formatPriceLabel,
  parsePriceInput,
  sanitizePriceInput,
} from '../../utils/priceFilter';

interface CatalogFiltersProps {
  selectedCategory: string;
  minPriceInput: string;
  maxPriceInput: string;
  onlyDocumentedProcess: boolean;
  onlyVerifiedSeal: boolean;
  onSelectCategory: (category: string) => void;
  onMinPriceInputChange: (value: string) => void;
  onMaxPriceInputChange: (value: string) => void;
  onToggleDocumentedProcess: (checked: boolean) => void;
  onToggleVerifiedSeal: (checked: boolean) => void;
}

function CatalogFilters({
  selectedCategory,
  minPriceInput,
  maxPriceInput,
  onlyDocumentedProcess,
  onlyVerifiedSeal,
  onSelectCategory,
  onMinPriceInputChange,
  onMaxPriceInputChange,
  onToggleDocumentedProcess,
  onToggleVerifiedSeal,
}: CatalogFiltersProps) {
  const minPrice = parsePriceInput(minPriceInput);
  const maxPrice = parsePriceInput(maxPriceInput);

  const isMinInvalid = minPriceInput.trim() !== '' && minPrice === null;
  const isMaxInvalid = maxPriceInput.trim() !== '' && maxPrice === null;
  const isRangeInverted =
    minPrice !== null && maxPrice !== null && minPrice > maxPrice;

  const sliderValue =
    maxPrice === null
      ? PRICE_SLIDER_MAX
      : Math.min(Math.max(maxPrice, PRICE_SLIDER_MIN), PRICE_SLIDER_MAX);

  const handleSliderChange = (value: number) => {
    onMaxPriceInputChange(value >= PRICE_SLIDER_MAX ? '' : String(value));
  };

  return (
    <section id="vitrine-filtros" className="mb-4">
      <div className="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-3 pb-3 border-bottom border-framer-subtle">
        <div className="d-flex flex-wrap align-items-center gap-2">
          <span className="d-inline-flex align-items-center gap-1 text-secondary small fw-semibold me-1">
            <SlidersHorizontal size={15} />
            Categorias:
          </span>

          {CATEGORIES.map((category) => {
            const isActive = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => onSelectCategory(category)}
                className={`btn btn-sm rounded-pill px-3 fw-semibold ${
                  isActive ? 'btn-framer shadow-sm' : 'btn-framer-outline'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        <div className="d-flex flex-wrap align-items-center gap-4">
          <div className="d-flex align-items-center gap-2">
            <label htmlFor="priceRange" className="small text-secondary mb-0 text-nowrap">
              {maxPrice === null ? (
                <strong className="text-dark">Qualquer preço</strong>
              ) : (
                <>
                  Até <strong className="text-dark">{formatPriceLabel(maxPrice)}</strong>
                </>
              )}
            </label>
            <input
              id="priceRange"
              type="range"
              className="form-range framer-range mb-0"
              style={{ width: '120px' }}
              min={PRICE_SLIDER_MIN}
              max={PRICE_SLIDER_MAX}
              step={PRICE_SLIDER_STEP}
              value={sliderValue}
              onChange={(e) => handleSliderChange(Number(e.target.value))}
            />
          </div>

          <div className="d-flex flex-wrap align-items-center gap-2">
            <div className="input-group input-group-sm" style={{ width: '120px' }}>
              <span className="input-group-text bg-white text-secondary">R$</span>
              <input
                id="minPriceInput"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                className={`form-control framer-price-input shadow-none ${
                  isMinInvalid || isRangeInverted ? 'is-invalid' : ''
                }`}
                placeholder="Mínimo"
                aria-label="Preço mínimo em reais"
                aria-invalid={isMinInvalid || isRangeInverted}
                value={minPriceInput}
                onChange={(e) =>
                  onMinPriceInputChange(sanitizePriceInput(e.target.value))
                }
              />
            </div>
            <span className="small text-secondary">a</span>
            <div className="input-group input-group-sm" style={{ width: '120px' }}>
              <span className="input-group-text bg-white text-secondary">R$</span>
              <input
                id="maxPriceInput"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                className={`form-control framer-price-input shadow-none ${
                  isMaxInvalid || isRangeInverted ? 'is-invalid' : ''
                }`}
                placeholder="Máximo"
                aria-label="Preço máximo em reais"
                aria-invalid={isMaxInvalid || isRangeInverted}
                value={maxPriceInput}
                onChange={(e) =>
                  onMaxPriceInputChange(sanitizePriceInput(e.target.value))
                }
              />
            </div>
            {isRangeInverted && (
              <span className="small text-danger" role="alert">
                O mínimo é maior que o máximo.
              </span>
            )}
          </div>

          <div className="form-check mb-0">
            <input
              id="documentedOnly"
              type="checkbox"
              className="form-check-input framer-check"
              checked={onlyDocumentedProcess}
              onChange={(e) => onToggleDocumentedProcess(e.target.checked)}
            />
            <label
              htmlFor="documentedOnly"
              className="form-check-label small fw-semibold text-dark"
            >
              Com processo documentado
            </label>
          </div>

          <div className="form-check mb-0">
            <input
              id="verifiedSealOnly"
              type="checkbox"
              className="form-check-input framer-check"
              checked={onlyVerifiedSeal}
              onChange={(e) => onToggleVerifiedSeal(e.target.checked)}
            />
            <label
              htmlFor="verifiedSealOnly"
              className="form-check-label small fw-semibold text-dark"
            >
              Com selo Anti-IA
            </label>
          </div>
        </div>
      </div>
    </section>
  );
}

export default CatalogFilters;
