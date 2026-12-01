/**
 * A number input that keeps exactly what the person typed, following common form guidance (GOV.UK, Baymard):
 *
 * - A text input with a numeric keyboard (inputmode), not type="number": number inputs change value on scroll-wheel
 *   and arrow keys, show spinners, and accept "e" and "-".
 * - Only characters that make sense get in: digits, and one decimal point when `decimals` allows it (a comma counts as
 *   the point, so "75,5" works; pasting "$85" gives "85").
 * - The text is the field's own state. Fields that rebuilt their text from a stored number on every keystroke fought
 *   the user: an inches box that couldn't be emptied, target boxes that wiped themselves on the first digit.
 *
 * `onValue` gets the parsed number (or undefined when empty) on every keystroke, so validation can run live, and the
 * parent may store something else (nothing while the entry is out of range) without the text changing under the
 * cursor. The text only resyncs when `value` changes for some other reason: a Reset button, or a saved answer loaded
 * after the field mounted. Range checks and messages belong to the caller; this field never clamps or rounds.
 */
import { useEffect, useRef, useState, type InputHTMLAttributes } from "react";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "defaultValue" | "onChange" | "type" | "inputMode" | "min" | "max" | "step"> & {
  value: number | undefined;
  onValue: (v: number | undefined) => void;
  /** Decimal places allowed; 0 (the default) for whole numbers. */
  decimals?: number;
};

export const numberText = (v: number | undefined) => (v === undefined || !Number.isFinite(v) ? "" : String(v));

/** Keeps digits and, when decimals are allowed, the first decimal point and up to `decimals` digits after it. */
export function sanitizeNumber(text: string, decimals = 0): string {
  const t = text.replace(/,/g, ".").replace(/[^\d.]/g, "");
  const dot = t.indexOf(".");
  if (dot < 0) return t;
  if (decimals <= 0) return t.slice(0, dot) + t.slice(dot + 1).replace(/\./g, "");
  return t.slice(0, dot + 1) + t.slice(dot + 1).replace(/\./g, "").slice(0, decimals);
}

export const parseNumber = (text: string): number | undefined => (text === "" || text === "." ? undefined : Number(text));

export function NumberField({ value, onValue, decimals = 0, ...rest }: Props) {
  const [text, setText] = useState(() => numberText(value));
  const typing = useRef(false);
  // A value change in the render that follows a keystroke is the parent's answer to that keystroke, so the typed text
  // stays; any other change is outside news and replaces the text.
  useEffect(() => {
    if (!typing.current) setText(numberText(value));
  }, [value]);
  // Declared second so it runs after the effect above: the keystroke flag lasts for exactly one render.
  useEffect(() => {
    typing.current = false;
  });
  return (
    <input
      type="text"
      inputMode={decimals > 0 ? "decimal" : "numeric"}
      autoComplete="off"
      spellCheck={false}
      maxLength={9}
      {...rest}
      value={text}
      onChange={(e) => {
        const t = sanitizeNumber(e.target.value, decimals);
        typing.current = true;
        setText(t);
        onValue(parseNumber(t));
      }}
    />
  );
}
