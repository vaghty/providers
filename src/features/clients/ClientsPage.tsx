import { useState } from 'react';
import { useLocation, useRoute } from 'wouter';
import { Tabs } from '@/ui';
import { strings } from '@/lib/strings';
import { KnownClientsTab } from '@/features/clients/KnownClientsTab';
import { DeeplinksTab } from '@/features/clients/DeeplinksTab';
import { DirectoryTab } from '@/features/clients/DirectoryTab';
import { ClientDetail } from '@/features/clients/ClientDetail';

type Tab = 'directory' | 'roster' | 'links';

const TABS = [
  { value: 'directory', label: strings.roster.tabDirectory },
  { value: 'roster', label: strings.roster.tabRoster },
  { value: 'links', label: strings.roster.tabLinks },
] as const satisfies readonly { value: Tab; label: string }[];

/**
 * Everything about who a provider's clients are, and which of them Vaghty is
 * allowed to charge commission for.
 *
 * ── THREE TABS, IN THIS ORDER ─────────────────────────────────────────────
 *
 * The directory is first and is the new default. It answers the question a
 * provider actually opens this screen with — "who are my clients, and who is
 * worth the most to me" — whereas the roster and the links answer a billing
 * question they only ask when they are already thinking about commission.
 * Landing on the roster made the screen look like an accounting form.
 *
 * The roster and the links stay together on the tabs beside it because they
 * are one question with two answers ("this booking is mine, not yours"), and
 * a provider who finds one should not have to learn that the other is
 * somewhere else in the menu.
 *
 * ── THE DETAIL IS A ROUTE, NOT A SHEET ────────────────────────────────────
 *
 * `/clients/:id` already existed in the router and rendered this same page,
 * ignoring the parameter — so the URL was reachable and did nothing. Making
 * the detail a real route means a provider can send themselves a link to a
 * client's file, and the back gesture returns to the list instead of leaving
 * the screen. A sheet would have neither property.
 */
export function ClientsPage() {
  const [tab, setTab] = useState<Tab>('directory');
  const [, navigate] = useLocation();
  const [isDetail, params] = useRoute('/clients/:id');

  if (isDetail && params?.id) {
    return (
      <ClientDetail id={params.id} onBack={() => navigate('/clients')} />
    );
  }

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

      {tab === 'directory' && (
        <DirectoryTab onOpen={(id) => navigate(`/clients/${id}`)} />
      )}
      {tab === 'roster' && <KnownClientsTab />}
      {tab === 'links' && <DeeplinksTab />}
    </div>
  );
}
