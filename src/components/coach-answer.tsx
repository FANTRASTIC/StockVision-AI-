import type { CoachAnswer as Answer } from '@/hooks/use-coach';

export function CoachAnswer({ answer }: { answer: Answer }) {
  return (
    <div className="space-y-3 rounded-md border bg-muted/40 p-4 text-sm" aria-live="polite">
      <p className="whitespace-pre-line leading-relaxed">{answer.answer}</p>
      <p><span className="font-medium">Think about:</span> {answer.thinkAbout}</p>
      <p className="text-xs text-muted-foreground">Written by AI. It can be wrong, so check anything that matters.</p>
    </div>
  );
}
