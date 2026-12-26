'use client';

import { usePathname, useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from '@phosphor-icons/react';

const SEEN = 'stockwise.tour';
const GAP = 12;

/** `at` names a data-tour element. Without one, the card sits in the middle. */
const STEPS: { at?: string; title: string; text: string }[] = [
  { title: 'Welcome to StockWise', text: 'You have $10,000 of pretend money to learn with. Want a quick look at where everything is?' },
  { at: 'market', title: 'The market right now', text: 'The whole market first, then the companies that moved most. Tap one to open it. A big move is news, not a reason to buy.' },
  { at: 'picker', title: 'Pick a company', text: 'Every company is in this list. Search by name, or show one kind.' },
  { at: 'chart', title: 'See how it has moved', text: 'Switch between a day and many years. Words with dots under them open their meaning.' },
  { at: 'trade', title: 'Buy it, and say why', text: 'Choose an amount and write a short reason. Below it you see what that amount could lose.' },
  { at: 'cards', title: 'Your trades become cards', text: 'The front is the company’s price line. Turn it over for your reason, and how it turned out.' },
  { at: 'learn', title: 'New to all this?', text: 'Learn has seven small decks. Each card sits beside real prices, so you can try the idea straight away.' },
  { at: 'replay', title: 'Live through a real year', text: 'Replay hides the year and lets you decide week by week. Nothing there touches your portfolio.' },
  { at: 'help', title: 'That’s everything', text: 'Press this button whenever you want to see the tour again.' },
];

type Box = { top: number; left: number; width: number; height: number };

const TourContext = createContext<{ start: () => void }>({ start: () => {} });
export const useTour = () => useContext(TourContext);

// The menu exists twice, for wide and narrow screens. Only one of them is visible.
const find = (at: string) =>
  [...document.querySelectorAll<HTMLElement>(`[data-tour="${at}"]`)].find((el) => el.getClientRects().length > 0);

export function TourProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const [step, setStep] = useState<number | null>(null);

  useEffect(() => {
    if (path !== '/') return;
    try {
      if (!localStorage.getItem(SEEN)) setStep(0);
    } catch {
      // Without storage the tour would come back on every visit, so it only opens on request.
    }
    // Offered once, on arrival, and not on later moves between pages.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const start = useCallback(() => {
    if (path !== '/') router.push('/');
    setStep(1);
  }, [path, router]);

  const close = useCallback(() => {
    setStep(null);
    try {
      localStorage.setItem(SEEN, 'seen');
    } catch {}
  }, []);

  return (
    <TourContext.Provider value={{ start }}>
      {children}
      {step !== null && path === '/' && <Tour step={step} setStep={setStep} onClose={close} />}
    </TourContext.Provider>
  );
}

function Tour({ step, setStep, onClose }: { step: number; setStep: (n: number) => void; onClose: () => void }) {
  const { at, title, text } = STEPS[step];
  const [box, setBox] = useState<Box | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<{ top: number; left: number } | null>(null);
  const last = step === STEPS.length - 1;

  // Follows the element while the page scrolls or the window changes size.
  useLayoutEffect(() => {
    let target: HTMLElement | undefined;
    let frame = 0;
    let before = '';
    const follow = () => {
      // Looked up here because the page may still be opening when the tour starts.
      if (at && !target?.isConnected) {
        target = find(at);
        if (target) {
          const tall = target.getBoundingClientRect().height > window.innerHeight * 0.55;
          const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          target.scrollIntoView({ block: tall ? 'start' : 'center', behavior: calm ? 'auto' : 'smooth' });
        }
      }
      const r = target?.getBoundingClientRect();
      const h = card.current?.offsetHeight ?? 0;
      const w = card.current?.offsetWidth ?? 0;
      const key = [r?.top, r?.left, r?.width, r?.height, h, w, window.innerWidth, window.innerHeight].join();
      if (key !== before) {
        before = key;
        setBox(r ? { top: r.top - 6, left: r.left - 6, width: r.width + 12, height: r.height + 12 } : null);
        const [vw, vh] = [window.innerWidth, window.innerHeight];
        const middle = (vw - w) / 2;
        if (!r) setPlace({ top: Math.max(GAP, (vh - h) / 2), left: middle });
        else {
          const below = r.bottom + GAP + 6;
          const above = r.top - h - GAP - 6;
          const top = below + h + GAP <= vh ? below : above >= GAP ? above : vh - h - GAP;
          setPlace({ top: Math.max(GAP, top), left: Math.min(Math.max(GAP, r.left + r.width / 2 - w / 2), Math.max(GAP, vw - w - GAP)) });
        }
      }
      frame = requestAnimationFrame(follow);
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [at]);

  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50">
          {box ? (
            // A lit window over the element: its huge shadow darkens the rest.
            <div className="absolute rounded-lg outline outline-2 outline-signal" style={{ ...box, boxShadow: '0 0 0 200vmax hsl(var(--scrim) / 0.75)' }} />
          ) : (
            <div className="absolute inset-0 bg-scrim/75" />
          )}
        </Dialog.Overlay>
        <Dialog.Content
          ref={card}
          onInteractOutside={(e) => e.preventDefault()}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight' && !last) setStep(step + 1);
            if (e.key === 'ArrowLeft' && step > 0) setStep(step - 1);
          }}
          className="fixed z-[60] w-[min(22rem,calc(100vw-1.5rem))] rounded-lg border border-input bg-popover p-5 outline-none"
          style={place ?? { top: 0, left: 0, visibility: 'hidden' }}
        >
          <div>
            <Dialog.Title className="pr-8 font-headline text-xl font-bold">{title}</Dialog.Title>
            <Dialog.Description className="mt-1.5 text-muted-foreground">{text}</Dialog.Description>
          </div>
          <div className="mt-5 flex items-center justify-between gap-3">
            {last ? <span /> : <button type="button" onClick={onClose} className="rounded-md py-2 pr-3 font-medium underline underline-offset-4">Skip</button>}
            <span className="text-sm tabular-nums text-muted-foreground">{step > 0 && `${step} of ${STEPS.length - 1}`}</span>
            <button type="button" onClick={() => (last ? onClose() : setStep(step + 1))} className="rounded-md bg-primary px-4 py-2.5 font-semibold text-primary-foreground hover:bg-primary/90">
              {step === 0 ? 'Show me around' : last ? 'Done' : 'Next'}
            </button>
          </div>
          <Dialog.Close aria-label="Close the tour" className="absolute right-3 top-3 rounded-md p-1.5 hover:bg-muted"><X size={18} /></Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
