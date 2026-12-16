import { total } from './format';
import { Item, SetupVersion } from './models';

/** A mesma peça: o mesmo produto, ou a mesma compra quando o produto foi escrito de outra forma. */
const mesma = (a: Item, b: Item) =>
  (!!a.productId && a.productId === b.productId) ||
  (a.category === b.category &&
    a.short === b.short &&
    a.acquisition.date === b.acquisition.date &&
    a.acquisition.priceAoa === b.acquisition.priceAoa);

/** Compara duas versões completas. Nada disto é guardado (invariante da Fase 4). */
export function diferencas(
  antes: Pick<SetupVersion, 'items'> | undefined,
  depois: Pick<SetupVersion, 'items'>,
) {
  const restantes = [...(antes?.items ?? [])];
  const entrou: Item[] = [];
  const mantem: Item[] = [];
  for (const i of depois.items) {
    const j = restantes.findIndex((x) => mesma(x, i));
    if (j >= 0) {
      restantes.splice(j, 1);
      mantem.push(i);
    } else entrou.push(i);
  }
  return {
    entrou,
    mantem,
    saiu: restantes,
    custo: total(depois.items) - total(antes?.items ?? []),
  };
}
