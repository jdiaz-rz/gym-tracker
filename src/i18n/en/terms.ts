import type { terms as reference } from '../es/terms';
import { ACCOUNTS, IPHONE } from '../device';

export const terms: typeof reference = {
  title: 'Terms of use',
  intro: 'What you can expect from the app and what is up to you.',
  sections: [
    {
      title: 'What Fortka is',
      text: [
        'It’s a training log that does the math with what you write down. It isn’t a medical product and it doesn’t replace a doctor, a physiotherapist or a coach.',
      ],
    },
    {
      title: 'You decide how you train',
      text: [
        'The weights, sets, routines and plans it suggests are general guidance. The app doesn’t know how you feel today or whether your form is right.',
        'Training has risks, including getting injured. You decide whether to follow a suggestion, how much weight to use and when to stop, and you train at your own risk.',
      ],
    },
    {
      title: 'Your health comes first',
      text: [
        'Talk to a doctor before you start if you have an illness or an injury, if you’re pregnant or if you haven’t exercised in a long time.',
        'If you feel chest pain, dizziness or shortness of breath, stop and call emergency services. The warnings about discomfort aren’t a diagnosis.',
      ],
    },
    {
      title: 'On the street',
      text: [
        'Watch the road, not your phone, and follow traffic rules. The GPS and the map can fail: don’t use them to find your way or in an emergency.',
      ],
    },
    {
      title: 'The numbers are approximate',
      text: [
        `Calories, ranks, estimated strength, distances${IPHONE ? '' : ', what comes from your watch'} and the exercise drawings may not be exact or match your machine.`,
      ],
    },
    {
      title: 'Your backups are up to you',
      text: [
        ...(ACCOUNTS
          ? [
              'Your data is on your phone. If you lose it, it breaks or you delete the app without a backup, it can’t be recovered.',
              'With an account there’s a copy in the cloud, but it can fail or stop being available: save one to a file too. If you lose your recovery code, nobody can open the locked part.',
            ]
          : [
              'Your data is on your phone and whoever made the app has no copy. If you lose it, it breaks or you delete the app without a saved backup, it can’t be recovered.',
            ]),
      ],
    },
    {
      title: 'The app is provided as is',
      text: [
        'It’s free and still being tested. It may have errors, an alert may not sound, and it may change or stop being available. No result is promised.',
      ],
    },
    {
      title: 'How far its maker is responsible',
      text: [
        'As far as the law allows, whoever made Fortka isn’t liable for injuries, damage, lost data or other harm that comes from using the app, following its suggestions or not being able to use it.',
        'Nor are they liable for other people’s services, like the map, the watch, cloud backups or the AI you choose: each one has its own terms.',
        'This doesn’t take away any right the law gives you, or free anyone from what the law doesn’t allow to be excluded.',
      ],
    },
    {
      title: 'Who it’s for and which law applies',
      text: ['It’s for people aged 18 or older. Colombian law applies.'],
    },
    {
      title: 'If this changes',
      text: ['If something important changes, the app shows it to you and asks you again before going on.'],
    },
  ],
};
