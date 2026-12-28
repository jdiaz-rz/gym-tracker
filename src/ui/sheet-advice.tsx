// En la hoja de un ejercicio: qué peso conviene hoy y, si está estancado, qué hacer.
import type { ComponentProps } from 'react';

import type { Variant } from '@/domain/catalog';
import { PlateauActions } from '@/ui/plateau';
import { SuggestionSection } from '@/ui/suggestion-card';

type Section = ComponentProps<typeof SuggestionSection>;

export function SheetAdvice({
  variant,
  slot,
  started,
  applied,
  onPlateau,
  ...section
}: Pick<Section, 'advice' | 'previous' | 'scope' | 'applied' | 'onUse' | 'onLonger'> & {
  variant: Variant;
  slot: ComponentProps<typeof PlateauActions>['slot'];
  /** Ya tiene series hoy: el peso ya se decidió. */
  started: boolean;
  /** Se respondió al estancamiento. */
  onPlateau: () => void;
}) {
  return (
    <SuggestionSection {...section} applied={applied || started}>
      {started ? null : (
        <PlateauActions
          key={variant.id}
          advice={section.advice}
          variantId={variant.id}
          maxLoad={variant.maxLoad}
          slot={slot}
          onChanged={(what) => {
            if (what === 'bajar') section.onUse();
            onPlateau();
          }}
        />
      )}
    </SuggestionSection>
  );
}
