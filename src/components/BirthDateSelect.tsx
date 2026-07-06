"use client";

import { useEffect, useMemo, useState } from "react";

// A native <input type="date"> defaults its calendar to today, so entering a
// birth year from decades ago means clicking "previous month" dozens of
// times. Three plain selects let you jump straight to the right year.
//
// Year/month/day are tracked in local state (not derived fresh from `value`
// on every render) so a partial pick survives until all three are set —
// otherwise selecting just the year would get silently dropped the moment
// the (still-incomplete) composed date re-renders this component.

const selectClass =
  "rounded-xl border border-brand-200 bg-white px-2 py-2.5 text-sm outline-none transition focus:border-brand-500 focus:ring-1 focus:ring-brand-500";

function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

function parseValue(value: string): [number | undefined, number | undefined, number | undefined] {
  if (!value) return [undefined, undefined, undefined];
  const [y, m, d] = value.split("-").map(Number);
  return [y, m, d];
}

export default function BirthDateSelect({
  value,
  onChange,
}: {
  value: string; // "YYYY-MM-DD" or ""
  onChange: (value: string) => void;
}) {
  const [year, setYear] = useState<number | undefined>(() => parseValue(value)[0]);
  const [month, setMonth] = useState<number | undefined>(() => parseValue(value)[1]);
  const [day, setDay] = useState<number | undefined>(() => parseValue(value)[2]);

  // Re-sync from the parent only when it hands us a genuinely different
  // value (e.g. a profile loading in async) — not on every render, since our
  // own onChange("") calls while a pick is still in progress would otherwise
  // immediately wipe out the local state we just set.
  useEffect(() => {
    const [y, m, d] = parseValue(value);
    setYear(y);
    setMonth(m);
    setDay(d);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const currentYear = new Date().getFullYear();
  const years = useMemo(() => Array.from({ length: 100 }, (_, i) => currentYear - i), [currentYear]);
  const months = useMemo(() => Array.from({ length: 12 }, (_, i) => i + 1), []);
  const days = useMemo(() => {
    const count = year && month ? daysInMonth(year, month) : 31;
    return Array.from({ length: count }, (_, i) => i + 1);
  }, [year, month]);

  function commit(y: number | undefined, m: number | undefined, d: number | undefined) {
    if (y && m && d) {
      const maxDay = daysInMonth(y, m);
      const clampedDay = d > maxDay ? maxDay : d;
      if (clampedDay !== d) setDay(clampedDay);
      const pad = (n: number) => String(n).padStart(2, "0");
      onChange(`${y}-${pad(m)}-${pad(clampedDay)}`);
    } else {
      onChange("");
    }
  }

  function parseSelect(raw: string): number | undefined {
    return raw ? Number(raw) : undefined;
  }

  return (
    <div className="grid grid-cols-3 gap-2">
      <select
        value={year ?? ""}
        onChange={(e) => {
          const y = parseSelect(e.target.value);
          setYear(y);
          commit(y, month, day);
        }}
        className={selectClass}
      >
        <option value="">년</option>
        {years.map((y) => (
          <option key={y} value={y}>
            {y}년
          </option>
        ))}
      </select>
      <select
        value={month ?? ""}
        onChange={(e) => {
          const m = parseSelect(e.target.value);
          setMonth(m);
          commit(year, m, day);
        }}
        className={selectClass}
      >
        <option value="">월</option>
        {months.map((m) => (
          <option key={m} value={m}>
            {m}월
          </option>
        ))}
      </select>
      <select
        value={day ?? ""}
        onChange={(e) => {
          const d = parseSelect(e.target.value);
          setDay(d);
          commit(year, month, d);
        }}
        className={selectClass}
      >
        <option value="">일</option>
        {days.map((d) => (
          <option key={d} value={d}>
            {d}일
          </option>
        ))}
      </select>
    </div>
  );
}
