import type { PluginCategory, SettingsSchema } from '../../shared/settings.ts';

export const id = 'BetterHuddles';
export const pluginName = 'Better Huddles';
export const description =
  'A lighter huddle client with its own window, optional in-page controls, and a direct Chime connection';
export const category: PluginCategory = 'sounds';
export const defaultEnabled = false;

const pin = (label: string, visible = false) => ({
  type: 'boolean' as const,
  label,
  description: 'Show on the compact toolbar instead of under More options.',
  default: visible,
});

export const toolbarButtons = {
  pinMic: pin('Microphone', true),
  pinCamera: pin('Camera', true),
  pinShare: pin('Screen sharing', true),
  pinCaptions: pin('Captions', true),
  pinHand: pin('Raise hand'),
  pinFullscreen: pin('Full screen'),
  pinSettings: pin('Huddle settings'),
  pinThread: pin('Thread'),
  pinHuddleFm: pin('HuddleFM'),
  pinTopic: pin('Topic'),
  pinInvite: pin('Invite people'),
};
export type ToolbarButton = keyof typeof toolbarButtons;
export const buttonKeys = Object.keys(toolbarButtons) as ToolbarButton[];

export function pinnedButtons(config: Partial<Record<ToolbarButton, boolean>>) {
  return buttonKeys.filter((key) => config[key] ?? toolbarButtons[key].default);
}

export const settings = {
  layout: {
    type: 'select',
    label: 'Open huddles as',
    description: 'Separate windows are the default. Floating and minimized views inside Slack are optional.',
    default: 'separate',
    options: [
      { value: 'separate', label: 'A separate window' },
      { value: 'page', label: 'Inside Slack' },
      { value: 'window', label: 'Floating inside Slack' },
      { value: 'minimized', label: 'Minimized inside Slack' },
    ],
  },
  skipPreview: {
    type: 'boolean',
    label: 'Skip huddle preview',
    description: 'Join a huddle as soon as you click without the preview. Incoming calls will still show it.',
    default: false,
  },
  participantSide: {
    type: 'select',
    label: 'Participants beside screen shares',
    default: 'right',
    options: [
      { value: 'left', label: 'Left' },
      { value: 'right', label: 'Right' },
    ],
  },
  hideNonVideo: {
    type: 'boolean',
    label: 'Hide non-video participants',
    description: 'Hide participants with their cameras off, unless they raise their hand. Screen shares stay visible.',
    default: false,
  },
  showTalking: {
    type: 'boolean',
    label: 'Show talking participants',
    description: 'When non-video participants are hidden, keep anyone who is talking visible.',
    default: true,
  },
  talkHold: {
    type: 'number',
    label: 'Keep talking participants for (seconds)',
    description:
      'How long someone stays visible after they stop talking, so their tile does not flash between words. 0 hides them as soon as they stop.',
    default: 5,
    min: 0,
    max: 60,
    when: { setting: 'showTalking', is: true },
  },
  compactControls: {
    type: 'boolean',
    label: 'Compact huddle controls',
    description: 'Group secondary controls under More options.',
    default: true,
  },
  ...toolbarButtons,
  autoHideControls: {
    type: 'boolean',
    label: 'Auto-hide huddle controls',
    description: 'Hide controls after three seconds of inactivity. Move the pointer or press a key to show them.',
    default: false,
  },
  compactNoVideo: {
    type: 'boolean',
    label: 'Compact participant strip',
    description:
      'Use a narrower participant strip during screen sharing. Photos stay square and cameras keep their video shape.',
    default: true,
  },
  huddleFmBotId: {
    type: 'text',
    label: "HuddleFM's user ID",
    description: "Treated as this workspace's HuddleFM without searching for it. Empty finds HuddleFM by its name.",
    default: 'U0BPZ4HM78S',
  },
  huddleFmCollapsePlayer: {
    type: 'boolean',
    label: "Shrink HuddleFM's message",
    description: "Shrink HuddleFM's message in the huddle thread while it's in the huddle bar",
    default: true,
  },
  huddleFmHideTile: {
    type: 'boolean',
    label: "Hide HuddleFM's tile",
    description: "Leave HuddleFM out of the huddle window's stage. Its screen share in video mode still shows.",
    default: false,
  },
  huddleFmHideCaptions: {
    type: 'boolean',
    label: "Hide captions of HuddleFM's music",
    description: "Leave them out of the huddle window's captions.",
    default: true,
  },
  huddleFmMediaKeys: {
    type: 'boolean',
    label: 'Media keys',
    description: "Control HuddleFM with your keyboard's media keys, and show its song in your system's media controls",
    default: true,
  },
} as const satisfies SettingsSchema;
