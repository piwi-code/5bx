import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useBackHandler } from '../backStack';

interface DialogRequest<T extends string> {
  title: string;
  message?: string;
  /** First is the main action. Dismissing the dialog in any other way gives null. */
  actions: { label: string; value: T }[];
  dismissLabel: string;
}

type Ask = <T extends string>(request: DialogRequest<T>) => Promise<T | null>;

const DialogContext = createContext<Ask | null>(null);

const Modal: React.FC<{
  request: DialogRequest<string>;
  onAnswer: (value: string | null) => void;
}> = ({ request, onAnswer }) => {
  const ref = useRef<HTMLDialogElement>(null);
  const dismiss = () => onAnswer(null);
  useBackHandler(true, dismiss);
  useEffect(() => ref.current?.showModal(), []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        dismiss();
      }}
      onClick={(e) => e.target === ref.current && dismiss()}
      className="w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-navy-700 bg-navy-900 p-0 text-white backdrop:bg-navy-950/80"
    >
      <div className="p-5">
        <h2 id="dialog-title" className="text-lg font-bold">
          {request.title}
        </h2>
        {request.message && <p className="mt-2 text-sm text-navy-200">{request.message}</p>}
        <div className="mt-5 flex flex-col gap-2">
          {request.actions.map(({ label, value }, i) => (
            <button
              key={value}
              className={i === 0 ? 'btn-primary' : 'btn-secondary'}
              onClick={() => onAnswer(value)}
            >
              {label}
            </button>
          ))}
          <button className="btn-secondary" onClick={dismiss}>
            {request.dismissLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
};

export const DialogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [open, setOpen] = useState<{
    request: DialogRequest<string>;
    resolve: (value: string | null) => void;
  } | null>(null);

  const ask = useCallback(
    (request: DialogRequest<string>) =>
      new Promise<string | null>((resolve) =>
        setOpen((current) => {
          current?.resolve(null);
          return { request, resolve };
        })
      ),
    []
  ) as Ask;

  return (
    <DialogContext.Provider value={ask}>
      {children}
      {open && (
        <Modal
          request={open.request}
          onAnswer={(value) => {
            setOpen(null);
            open.resolve(value);
          }}
        />
      )}
    </DialogContext.Provider>
  );
};

export function useDialog(): Ask {
  const ask = useContext(DialogContext);
  if (!ask) throw new Error('useDialog must be used within a DialogProvider');
  return ask;
}
