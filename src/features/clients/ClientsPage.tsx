import { useState } from 'react';
import { Tabs } from '@/ui';
import { strings } from '@/lib/strings';
import { KnownClientsTab } from '@/features/clients/KnownClientsTab';
import { DeeplinksTab } from '@/features/clients/DeeplinksTab';

type Tab = 'roster' | 'links';

const TABS = [
  { value: 'roster', label: strings.roster.tabRoster },
  { value: 'links', label: strings.roster.tabLinks },
] as const satisfies readonly { value: Tab; label: string }[];

/**
 * Everything about who a provider's clients are, and which of them Vaghty is
 * allowed to charge commission for.
 *
 * The roster and the links live on one screen rather than two because they
 * are one question with two answers — "this booking is mine, not yours" —
 * and a provider looking for the second after finding the first should not
 * have to know it is somewhere else in the menu.
 */
export function ClientsPage() {
  const [tab, setTab] = useState<Tab>('roster');

  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1>{strings.roster.title}</h1>
      </header>

      <Tabs
        items={TABS}
        value={tab}
        onChange={setTab}
        label={strings.roster.title}
      />

      {tab === 'roster' ? <KnownClientsTab /> : <DeeplinksTab />}
    </div>
  );
}
