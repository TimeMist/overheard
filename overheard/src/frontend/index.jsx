import React, { useEffect, useState } from 'react';
import ForgeReconciler, { Button, DynamicTable, Heading, Inline, Label, Link, Lozenge, Modal, ModalBody, ModalFooter, ModalHeader, ModalTitle, ModalTransition, SectionMessage, Select, Spinner, Stack, Strong, Text, Textfield } from '@forge/react';
import { invoke } from '@forge/bridge';
import { STATUS, errorText } from './status-lozenges';

const head = { cells: [
  { key: 'vote', content: 'Rating' },
  { key: 'text', content: 'Review' },
  { key: 'issues', content: 'Issues found' },
  { key: 'date', content: 'Updated' },
] };

// Widths are percentages; five columns keep the table readable at normal Jira widths.
const clusterHead = { cells: [
  { key: 'title', content: 'Problem', width: 20 },
  { key: 'quote', content: 'What players say', width: 20 },
  { key: 'ticket', content: 'Jira ticket', width: 20 },
  { key: 'status', content: 'Status', width: 16 },
  { key: 'reply', content: 'Suggested reply', width: 24 },
] };


const dateOf = (sec) => new Date(Number(sec) * 1000).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const capitalise = (s) => String(s ?? '').replace(/^./, (c) => c.toUpperCase());

const isDemo = (id) => String(id ?? '').startsWith('demo:');

const IssuesCell = ({ review }) => {
  if (review.extracted_at === null || review.extracted_at === undefined) return <Text>Waiting…</Text>;
  if (!review.issues.length) return <Text>No specific issue</Text>;
  return <Stack space="space.050">{review.issues.map((i, n) => <Text key={n}>{`${i.summary} (${i.category})`}</Text>)}</Stack>;
};

const App = () => {
  const [state, setState] = useState(null);
  const [appId, setAppId] = useState('');
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);
  const [projects, setProjects] = useState([]);
  const [confirmRegroup, setConfirmRegroup] = useState(false);

  const load = async () => {
    const s = await invoke('getState');
    setState(s);
    setAppId(isDemo(s.appId) ? '' : s.appId ?? '');
  };
  useEffect(() => {
    load().catch((e) => setMessage({ appearance: 'error', text: errorText(e) }));
    invoke('getProjects').then(setProjects).catch((e) => setMessage({ appearance: 'error', text: errorText(e) }));
  }, []);
  // Refresh by itself while processing runs, so nobody has to keep pressing Refresh.
  useEffect(() => {
    if (!state?.extracting) return undefined;
    const t = setTimeout(() => load().catch(() => {}), 8000);
    return () => clearTimeout(t);
  }, [state]);

  const run = async (fn) => {
    setBusy(true);
    setMessage(null);
    try { await fn(); await load(); } catch (e) { setMessage({ appearance: 'error', text: errorText(e) }); }
    setBusy(false);
  };

  const fetchMessage = (r) => r.reason ?? `Fetched ${r.ingested} new or updated reviews. Issue extraction: ${r.extraction}.`;
  const save = () => run(async () => { await invoke('setAppId', { appId }); setMessage({ appearance: 'success', text: 'Saved. Fetch reviews to load the last 30 days.' }); });
  const fetchNow = () => run(async () => setMessage({ appearance: 'info', text: fetchMessage(await invoke('ingestNow')) }));
  const extractNow = () => run(async () => { const r = await invoke('extractNow'); setMessage({ appearance: 'info', text: `Processing: ${r.extraction}.` }); });
  const setProject = (key) => run(async () => {
    const r = await invoke('setProject', { key });
    setMessage({ appearance: 'success', text: `Using ${r.project}: ${r.tickets} tickets read. Matching: ${r.extraction}.` });
  });
  const loadBacklog = () => run(async () => {
    const r = await invoke('loadDemoBacklog');
    setMessage({ appearance: 'success', text: `Demo backlog ready: ${r.created} of ${r.total} tickets created (the rest already existed). Matching: ${r.extraction}.` });
  });
  const regroup = () => run(async () => { const r = await invoke('regroup'); setMessage({ appearance: 'info', text: `Regrouping: ${r.extraction}.` }); });
  const fileBug = (c) => run(async () => {
    const r = await invoke('fileGroupAsBug', { groupId: c.id });
    setMessage({ appearance: 'success', text: `Filed ${r.key}: ${c.title}.` });
  });
  const linkGroup = (c, key) => run(async () => {
    await invoke('linkGroup', { groupId: c.id, ticketKey: key });
    setMessage({ appearance: 'success', text: key ? `Linked “${c.title}” to ${key}.` : `Removed the link from “${c.title}”.` });
  });
  const ticketOptions = [{ label: 'No ticket', value: '' }, ...(state?.tickets ?? []).map((t) => ({ label: `${t.key}: ${t.summary}`, value: t.key }))];
  const loadDemo = (slug) => run(async () => {
    await invoke('setAppId', { appId: `demo:${slug}` });
    setMessage({ appearance: 'info', text: fetchMessage(await invoke('ingestNow')) });
  });

  const demo = state?.demoGames?.find((g) => `demo:${g.slug}` === state?.appId);
  const p = state?.progress ?? { total: 0, done: 0 };
  const clusterRows = (state?.clusters ?? []).map((c) => ({
    key: String(c.id),
    cells: [
      { key: 'title', content: (
        <Stack space="space.050">
          <Text><Strong>{c.title}</Strong></Text>
          <Inline><Lozenge>{capitalise(c.category)}</Lozenge></Inline>
          <Text>{`${c.reviews} review${c.reviews === 1 ? '' : 's'}, ${c.negative} negative. Latest: ${dateOf(c.latest)}`}</Text>
        </Stack>
      ) },
      { key: 'quote', content: <Stack space="space.050">{c.quotes.slice(0, 2).map((q, n) => <Text key={n}>{`“${q}”`}</Text>)}</Stack> },
      { key: 'ticket', content: (
        <Stack space="space.050">
          {c.ticket && <Link href={`/browse/${c.ticket.key}`} openNewTab>{c.ticket.key}</Link>}
          {c.ticket && <Text>{c.ticket.summary}{c.manual ? ' (linked by you)' : ''}</Text>}
          {!c.ticket && state?.project && <Button onClick={() => fileBug(c)} isDisabled={busy}>File as bug</Button>}
          {state?.project && (
            <Select aria-label={`Link “${c.title}” to a Jira ticket`} options={ticketOptions} isDisabled={busy} spacing="compact"
              value={ticketOptions.find((o) => o.value === (c.ticket?.key ?? '')) ?? null}
              placeholder="Link to a ticket" onChange={(o) => o && o.value !== (c.ticket?.key ?? '') && linkGroup(c, o.value || null)} />
          )}
        </Stack>
      ) },
      { key: 'status', content: STATUS[c.status] ? <Lozenge appearance={STATUS[c.status][0]}>{STATUS[c.status][1]}</Lozenge> : <Text>Pick a Jira space</Text> },
      { key: 'reply', content: <Text>{c.reply ?? (c.status === 'possible' || c.status === 'caused' ? 'Check the match before replying.' : '—')}</Text> },
    ],
  }));
  const pending = p.done < p.total || (state?.unclustered ?? 0) > 0 || (state?.unmatched ?? 0) > 0;
  const projectOptions = projects.map((pr) => ({ label: `${pr.name} (${pr.key})`, value: pr.key }));
  const rows = (state?.reviews ?? []).map((r) => ({
    key: r.id,
    cells: [
      { key: 'vote', content: <Lozenge appearance={r.voted_up ? 'success' : 'removed'}>{r.voted_up ? 'Positive' : 'Negative'}</Lozenge> },
      { key: 'text', content: r.text.length > 240 ? `${r.text.slice(0, 240)}…` : r.text },
      { key: 'issues', content: <IssuesCell review={r} /> },
      { key: 'date', content: dateOf(r.updated_at) },
    ],
  }));

  return (
    <Stack space="space.200">
      {message && <SectionMessage appearance={message.appearance}><Text>{message.text}</Text></SectionMessage>}
      <Text>Overheard reads a game's Steam reviews, groups the problems players describe, and matches each one to a ticket in your Jira space.</Text>
      <Heading as="h3">1. Choose a game</Heading>
      <Inline space="space.100" alignBlock="center" shouldWrap>
        <Text>Try a demo game:</Text>
        {(state?.demoGames ?? []).map((g) => (
          <Button key={g.slug} appearance={demo?.slug === g.slug ? 'primary' : 'default'} onClick={() => loadDemo(g.slug)} isDisabled={busy}>{g.name}</Button>
        ))}
      </Inline>
      <Stack space="space.050">
        <Label labelFor="appId">Or a real game's Steam app ID</Label>
        <Inline space="space.100" alignBlock="center" shouldWrap>
          <Textfield id="appId" width={160} value={appId} onChange={(e) => setAppId(e.target.value)} placeholder="e.g. 2868840" />
          <Button onClick={save} isDisabled={busy}>Save</Button>
          <Button appearance="primary" onClick={fetchNow} isDisabled={busy || !state?.appId}>Fetch reviews now</Button>
        </Inline>
      </Stack>
      <Heading as="h3">2. Choose the Jira space with the game's backlog</Heading>
      <Stack space="space.050">
        <Label labelFor="project">Jira space</Label>
        <Inline space="space.100" alignBlock="center" shouldWrap>
          <Select inputId="project" options={projectOptions} value={projectOptions.find((o) => o.value === state?.project) ?? null}
            onChange={(o) => o && setProject(o.value)} isDisabled={busy} placeholder="Pick a space" />
          {demo && state?.project && <Button onClick={loadBacklog} isDisabled={busy}>{`Load ${demo.name} backlog into ${state.project}`}</Button>}
        </Inline>
        {demo && state?.project && !(state.clusters ?? []).some((c) => c.ticket) && <Text>{`A demo game needs its backlog: loading it creates 10 tickets in ${state.project}.`}</Text>}
        {projects.length === 0 && state && <Text>No Jira spaces found. Create a Software space, then reload this page.</Text>}
      </Stack>
      {state?.appId && (
        <Stack space="space.050">
        <Inline space="space.100" alignBlock="center" shouldWrap>
          {state.extracting && <Spinner size="small" label="Processing reviews" />}
          <Text>{`${demo ? `Demo game: ${demo.name}. ` : ''}${state.extracting ? 'Processing: issues' : 'Issues'} extracted for ${p.done} of ${p.total} reviews${state.unclustered ? `, ${state.unclustered} waiting to be grouped` : ''}.`}</Text>
        </Inline>
        <Text>{`AI usage today: ${state.tokensToday.toLocaleString()} of ${state.tokenCap.toLocaleString()} tokens.`}</Text>
        <Inline space="space.100" alignBlock="center" shouldWrap>
          <Button onClick={extractNow} isDisabled={busy || state.extracting || !pending}>Process now</Button>
          <Button appearance="subtle" onClick={() => setConfirmRegroup(true)} isDisabled={busy || state.extracting || !(state.clusters ?? []).length}>Regroup</Button>
          <Button appearance="subtle" onClick={() => run(async () => {})} isDisabled={busy}>Refresh</Button>
        </Inline>
        </Stack>
      )}
      {clusterRows.length > 0 && <DynamicTable caption="Top problems players report" head={clusterHead} rows={clusterRows} isLoading={busy} isFixedSize />}
      <DynamicTable caption="Latest reviews" head={head} rows={rows} rowsPerPage={10} isLoading={!state || busy} emptyView="No reviews yet. Choose a demo game, or enter a Steam app ID and fetch its reviews." />
      <ModalTransition>
        {confirmRegroup && (
          <Modal onClose={() => setConfirmRegroup(false)}>
            <ModalHeader><ModalTitle>Regroup all reviews?</ModalTitle></ModalHeader>
            <ModalBody><Text>Overheard will group the problems again from scratch and match them to Jira again. Links you made by hand will be cleared.</Text></ModalBody>
            <ModalFooter>
              <Button appearance="subtle" onClick={() => setConfirmRegroup(false)}>Cancel</Button>
              <Button appearance="warning" onClick={() => { setConfirmRegroup(false); regroup(); }}>Regroup</Button>
            </ModalFooter>
          </Modal>
        )}
      </ModalTransition>
      <Text>Overheard isn't endorsed by or affiliated with Valve or Steam. Steam review data is provided as is.</Text>
    </Stack>
  );
};

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
