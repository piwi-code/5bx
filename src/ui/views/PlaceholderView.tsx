import React from 'react';

/** Stand-in for pages whose behaviour is still to come from the design document. */
export const PlaceholderView: React.FC<{ title: string; description: string }> = ({
  title,
  description,
}) => (
  <section className="card">
    <h2 className="text-xl font-bold">{title}</h2>
    <p className="mt-1 text-sm text-navy-200">{description}</p>
    <p className="mt-4 text-sm font-semibold text-orange-400">Coming soon</p>
  </section>
);
