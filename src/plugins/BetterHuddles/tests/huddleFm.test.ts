import assert from 'node:assert/strict';
import { it } from 'node:test';
import { build } from 'esbuild';

// The mod is .tsx, which node's type stripping won't load, so it's bundled
// and imported from memory, as the plugin smoke tests do.
const bundle = await build({
  entryPoints: [new URL('../huddlefm/mod.tsx', import.meta.url).pathname],
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
});
const { botUserToFollow, findButton, isBotName, memberNames } = await import(
  `data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0]!.text).toString('base64')}`
);

it('reads a member’s names, display name first, skipping ones it doesn’t have', () => {
  assert.deepEqual(
    memberNames({
      name: 'huddlefm',
      real_name: 'HuddleFM Bot',
      profile: { display_name: 'FM', real_name: 'HuddleFM (bot)' },
    }),
    ['FM', 'HuddleFM (bot)', 'HuddleFM Bot', 'huddlefm'],
  );
  assert.deepEqual(memberNames({ profile: {} }), []);
  assert.deepEqual(memberNames({ name: 'one', profile: { display_name: 'two' } }), ['two', 'one']);
});

it('treats any name with HuddleFM in it as the bot, spacing aside', () => {
  assert.equal(isBotName('HuddleFM'), true);
  assert.equal(isBotName('Huddle FM [bot]'), true);
  assert.equal(isBotName('The HuddleFM App'), true);
  assert.equal(isBotName('John Doe'), false);
  assert.equal(isBotName(''), false);
});

it('follows the pinned user id over the heard and chosen ones, falling back in order', () => {
  assert.equal(botUserToFollow('U0BPZ4HM78S', 'UHEARD1111', 'UCHOSE1111'), 'U0BPZ4HM78S');
  assert.equal(botUserToFollow('  U0BPZ4HM78S  ', undefined, ''), 'U0BPZ4HM78S');
  assert.equal(botUserToFollow('', 'UHEARD1111', 'UCHOSE1111'), 'UHEARD1111');
  assert.equal(botUserToFollow('   ', undefined, 'UCHOSE1111'), 'UCHOSE1111');
  assert.equal(botUserToFollow('', undefined, ''), undefined);
});

it('finds a button in a message’s blocks, nested or an accessory, with its block', () => {
  const blocks = [
    { block_id: 'a', elements: [{ type: 'button', action_id: 'other' }] },
    { block_id: 'b', accessory: { type: 'button', action_id: 'open_settings', value: 'settings' } },
    { block_id: 'c', child_blocks: [{ block_id: 'd', elements: [{ type: 'button', action_id: 'nested' }] }] },
  ];
  assert.deepEqual(findButton(blocks, 'open_settings'), { block: blocks[1], element: blocks[1].accessory });
  assert.deepEqual(findButton(blocks, 'nested'), {
    block: blocks[2].child_blocks![0],
    element: blocks[2].child_blocks![0].elements![0],
  });
  assert.equal(findButton(blocks, 'missing'), undefined);
});
