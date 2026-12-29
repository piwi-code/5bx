import React from 'react';

export const HowTo: React.FC<{ text: string; startOpen?: boolean }> = ({ text, startOpen }) => (
  <details open={startOpen}>
    <summary className="cursor-pointer py-2 text-sm font-semibold text-gold-400">
      How to do it
    </summary>
    <p className="pb-1 text-sm leading-relaxed text-navy-200">{text}</p>
  </details>
);
