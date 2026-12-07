import { displayPlate } from "../../shared/validation";

const sizes = {
  sm: "text-xs px-2 py-1 rounded-md border-[1.5px]",
  md: "text-lg px-3 py-1 rounded-lg border-2",
  lg: "text-4xl px-5 py-2.5 rounded-xl border-[3px]",
};

/** Renders a canonical plate ("GUH123") like a little license plate. */
export function Plate({ plate, size = "md" }: { plate: string; size?: keyof typeof sizes }) {
  return (
    <span
      className={`inline-block whitespace-nowrap border-ink bg-sunny font-plate font-bold tracking-[0.18em] text-ink shadow-[inset_0_0_0_2px_rgb(255_255_255/0.55),0_2px_6px_-2px_rgb(22_19_45/0.25)] ${sizes[size]}`}
    >
      {displayPlate(plate)}
    </span>
  );
}
