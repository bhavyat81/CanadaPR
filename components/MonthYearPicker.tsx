'use client';

import { useMemo, useState } from 'react';
import { MONTH_NAMES } from '@/lib/months';

interface MonthYearPickerProps {
  value: string;
  onChange: (value: string) => void;
}

export default function MonthYearPicker({ value, onChange }: MonthYearPickerProps) {
  const years = useMemo(() => {
    const current = new Date().getFullYear();
    const list: number[] = [];
    for (let year = current + 1; year >= 2024; year -= 1) list.push(year);
    return list;
  }, []);
  const valueYear = value ? Number(value.slice(0, 4)) : null;
  const [pickedYear, setPickedYear] = useState<number | null>(valueYear);
  const year = pickedYear ?? valueYear;

  return (
    <div className="space-y-3">
      <p className="text-[13px] font-semibold text-gray-500">Year</p>
      <div className="grid grid-cols-2 gap-2">
        {years.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => {
              setPickedYear(item);
              if (value && !value.startsWith(`${item}-`)) onChange('');
            }}
            className={`min-h-[48px] rounded-xl font-semibold ${
              year === item ? 'bg-red-600 text-white' : 'bg-gray-100 dark:bg-slate-700 text-gray-900 dark:text-slate-100'
            }`}
          >
            {item}
          </button>
        ))}
      </div>
      {year && (
        <>
          <p className="text-[13px] font-semibold text-gray-500">Month</p>
          <div className="grid grid-cols-3 gap-2">
            {MONTH_NAMES.map((label, index) => {
              const month = `${year}-${String(index + 1).padStart(2, '0')}`;
              return (
                <button
                  key={month}
                  type="button"
                  onClick={() => onChange(month)}
                  className={`min-h-[48px] rounded-xl text-[14px] font-semibold ${
                    value === month ? 'bg-red-600 text-white' : 'bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-600'
                  }`}
                >
                  {label.slice(0, 3)}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
