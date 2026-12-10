/**
 * The English sentence is the key: t("Your bag is empty"). `dict` maps it to what should be shown (the French
 * text, or the shop team's own wording from WordPress). Anything missing shows the English from the code.
 * {name} placeholders are filled from `vars`.
 */
export type Dict = Record<string, string>;
export type Vars = Record<string, string | number>;
export type Translate = (source: string, vars?: Vars) => string;

export function translator(dict: Dict): Translate {
  return (source, vars) => {
    const text = Object.hasOwn(dict, source) ? dict[source] : source;
    if (!vars) return text;
    return text.replace(/\{(\w+)\}/g, (m, key: string) => (Object.hasOwn(vars, key) ? String(vars[key]) : m));
  };
}

/** Translates each part of a label such as "Women · Dresses". */
export const translateLabel = (t: Translate, label: string) => label.split(" · ").map((part) => t(part)).join(" · ");
