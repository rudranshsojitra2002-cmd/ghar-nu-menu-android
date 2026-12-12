import {Check, Plus, ShoppingBag, Trash2} from 'lucide-react';
import {useMemo, useState} from 'react';
import type {CachedCatalog, ShoppingListItem} from '../types/catalog';
import {getCatalogIndexes, resolveShoppingListItem} from '../lib/userState';

interface ShoppingListViewProps {
  catalog: CachedCatalog;
  shoppingList: ShoppingListItem[];
  onToggleItem: (id: string) => void;
  onRemoveItem: (id: string) => void;
  onClearChecked: () => void;
  onAddCustomOrCatalogItem: (item: {
    ingredientId: string;
    nameGu: string;
    unit: string;
    quantity: string;
  }) => void;
}

export function ShoppingListView({
  catalog,
  shoppingList,
  onToggleItem,
  onRemoveItem,
  onClearChecked,
  onAddCustomOrCatalogItem,
}: ShoppingListViewProps) {
  const [selectedIngId, setSelectedIngId] = useState<string>(
    catalog.ingredients.ingredients[0]?.id || ''
  );
  const [quantityInput, setQuantityInput] = useState('૫૦૦ ગ્રામ');

  const {ingredientsById} = useMemo(() => getCatalogIndexes(catalog), [catalog]);

  const resolvedItems = useMemo(
    () => shoppingList.map((item) => resolveShoppingListItem(item, ingredientsById)),
    [shoppingList, ingredientsById]
  );

  const checkedCount = resolvedItems.filter((r) => r.item.checked).length;

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const ing = ingredientsById.get(selectedIngId);
    if (!ing) return;
    onAddCustomOrCatalogItem({
      ingredientId: ing.id,
      nameGu: ing.nameGu,
      unit: ing.defaultUnit,
      quantity: quantityInput.trim() || `૧ ${ing.defaultUnit}`,
    });
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950">
            ખરીદીની યાદી
          </h1>
          <p className="text-sm text-zinc-600 mt-1">
            કૅટેલોગ અપડેટ થાય તો પણ તમારી ખરીદીની યાદી સુરક્ષિત રહે છે — નામ બદલાય કે વસ્તુ દૂર થાય તો પણ જૂની નોંધ સમજાય તેવી જ રહે છે.
          </p>
        </div>

        {checkedCount > 0 && (
          <button
            type="button"
            onClick={onClearChecked}
            className="min-h-[40px] px-3.5 py-2 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 text-xs font-medium text-zinc-700 whitespace-nowrap shrink-0 transition-colors"
          >
            ખરીદેલી ({checkedCount}) વસ્તુઓ કાઢો
          </button>
        )}
      </div>

      {/* Add Form */}
      <form
        onSubmit={handleAdd}
        className="bg-white border border-stone-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-stretch sm:items-end gap-3"
      >
        <div className="flex-1 space-y-1.5">
          <label htmlFor="add-ing-select" className="block text-xs font-medium text-zinc-700">
            કૅટેલોગમાંથી સામગ્રી ઉમેરો
          </label>
          <select
            id="add-ing-select"
            value={selectedIngId}
            onChange={(e) => setSelectedIngId(e.target.value)}
            className="w-full min-h-[44px] px-3 py-2 text-sm rounded-lg border border-stone-200 bg-[#F9F9F8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
          >
            {catalog.ingredients.ingredients.map((ing) => (
              <option key={ing.id} value={ing.id}>
                {ing.nameGu} ({ing.nameEn})
              </option>
            ))}
          </select>
        </div>

        <div className="sm:w-44 space-y-1.5">
          <label htmlFor="add-qty-input" className="block text-xs font-medium text-zinc-700">
            માપ / જથ્થો
          </label>
          <input
            id="add-qty-input"
            type="text"
            value={quantityInput}
            onChange={(e) => setQuantityInput(e.target.value)}
            placeholder="દા.ત. ૨૫૦ ગ્રામ"
            className="w-full min-h-[44px] px-3 py-2 text-sm rounded-lg border border-stone-200 bg-[#F9F9F8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
          />
        </div>

        <button
          type="submit"
          className="min-h-[44px] px-5 py-2 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>ઉમેરો</span>
        </button>
      </form>

      {/* Shopping Items List */}
      <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
        {resolvedItems.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <ShoppingBag className="w-8 h-8 text-zinc-400 mx-auto" aria-hidden="true" />
            <p className="text-base font-medium text-zinc-900">ખરીદીની યાદી ખાલી છે</p>
            <p className="text-sm text-zinc-500">
              ઉપરથી સામગ્રી ઉમેરો અથવા કોઈપણ વાનગીમાંથી ખૂટતી સામગ્રી ઉમેરો.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-stone-100">
            {resolvedItems.map((resolved) => {
              const {item, displayNameGu, status, previousSnapshotGu} = resolved;
              return (
                <li
                  key={item.id}
                  className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-stone-50/70 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onToggleItem(item.id)}
                    className="flex items-center gap-3.5 min-w-0 flex-1 text-left min-h-[44px]"
                  >
                    <span
                      className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        item.checked
                          ? 'bg-emerald-800 border-emerald-800 text-white'
                          : 'border-stone-300 bg-white text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>

                    <div className="min-w-0 space-y-0.5">
                      <div
                        className={`text-sm sm:text-base font-medium truncate ${
                          item.checked ? 'line-through text-zinc-400' : 'text-zinc-950'
                        }`}
                      >
                        {displayNameGu}
                      </div>
                      <div className="text-xs text-zinc-500 flex flex-wrap items-center gap-1.5">
                        <span>{item.quantity}</span>
                        {item.fromRecipeNameGu && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{item.fromRecipeNameGu} માટે</span>
                          </>
                        )}
                        {status === 'renamed' && previousSnapshotGu && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-emerald-800">
                              નામ અપડેટ થયું (પહેલા: {previousSnapshotGu})
                            </span>
                          </>
                        )}
                        {status === 'removed' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-amber-800">
                              નવા કૅટેલોગમાં નથી (જૂની સાચવેલી નોંધ)
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.id)}
                    aria-label={`${displayNameGu} દૂર કરો`}
                    className="min-h-[44px] min-w-[44px] rounded-lg text-zinc-400 hover:text-red-700 hover:bg-red-50 flex items-center justify-center shrink-0 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
