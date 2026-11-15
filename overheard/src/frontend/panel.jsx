import React, { useEffect, useState } from 'react';
import ForgeReconciler, { Heading, Inline, Lozenge, SectionMessage, Spinner, Stack, Strong, Text } from '@forge/react';
import { invoke } from '@forge/bridge';
import { STATUS, errorText } from './status-lozenges';

// Jira issue panel: what players say about the problem this ticket covers.
const Panel = () => {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => { invoke('getTicketImpact').then(setData).catch((e) => setError(errorText(e))); }, []);

  if (error) return <SectionMessage appearance="error"><Text>{error}</Text></SectionMessage>;
  if (!data) return <Spinner label="Loading player reviews" />;
  if (!data.groups.length) {
    return <Text>{data.game ? `No player reviews of ${data.game} are linked to this ticket yet.` : 'Overheard has no game set up yet. Open the Overheard page to choose one.'}</Text>;
  }

  return (
    <Stack space="space.200">
      <Heading as="h3">{`${data.reviews} player review${data.reviews === 1 ? '' : 's'} mention this`}</Heading>
      {data.groups.map((g) => (
        <Stack key={g.id} space="space.100">
          <Stack space="space.050">
            <Text><Strong>{g.title}</Strong></Text>
            <Text>{`${g.reviews} review${g.reviews === 1 ? '' : 's'}, ${g.negative} negative`}</Text>
            {STATUS[g.status] && <Inline><Lozenge appearance={STATUS[g.status][0]}>{STATUS[g.status][1]}</Lozenge></Inline>}
          </Stack>
          {g.quotes.map((q, n) => <Text key={n}>{`“${q}”`}</Text>)}
          {g.reply && <SectionMessage appearance="information" title="Suggested reply to players"><Text>{g.reply}</Text></SectionMessage>}
        </Stack>
      ))}
    </Stack>
  );
};

ForgeReconciler.render(<React.StrictMode><Panel /></React.StrictMode>);
