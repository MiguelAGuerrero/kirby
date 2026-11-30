/**
 * A number input that keeps exactly what the person typed.
 *
 * Fields that rebuilt their text from a stored number on every keystroke fought the user: an inches box that couldn't
 * be emptied (it snapped back to "0"), calorie and protein boxes that wiped themselves on the first digit (1 isn't a
 * valid 1,000–6,000 target yet), and a centimeters box that rewrote "17" as "18" through a feet/inches round trip.
 *
 * Here the text is the field's own state. `onValue` gets the parsed number (or undefined when empty) on every
 * keystroke, so validation can run live, and the parent may store something else (clamped, or nothing while the
 * entry is out of range) without the text changing under the cursor. The text only resyncs when `value` changes for
 * some other reason: a Reset button, or a saved answer loaded after the field mounted.
 */
import { useEffect, useRef, useState, type InputHTMLAttributes } from "react";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "defaultValue" | "onChange" | "type"> & {
  value: number | undefined;
  onValue: (v: number | undefined) => void;
};

export const numberText = (v: number | undefined) => (v === undefined || !Number.isFinite(v) ? "" : String(v));

export function NumberField({ value, onValue, ...rest }: Props) {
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
      type="number"
      {...rest}
      value={text}
      onChange={(e) => {
        const t = e.target.value;
        const n = t.trim() === "" ? undefined : Number(t);
        typing.current = true;
        setText(t);
        onValue(n !== undefined && Number.isFinite(n) ? n : undefined);
      }}
    />
  );
}
