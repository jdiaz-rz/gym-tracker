// My routines, Edit routine and Saved days texts in English. Same keys as es/routines.ts.
import type { Dict } from '../es';

export const routines: Dict['routines'] = {
  list: {
    fromMonday: (day, name) => `From Monday the ${day} you’ll use “${name}”.`,
    untilThen: 'This week you keep the current one.',
    dontChange: 'Don’t change',
    keepCurrent: 'You keep your current routine.',
    active: 'Active',
    fromNextMonday: (day) => `From Monday the ${day}`,
    noDays: 'No days yet',
    use: 'Use this one',
    edit: 'Edit',
    copy: 'Copy',
    delete: 'Delete',
    copyOf: (name) => `Copy of ${name}`,
    created: (name) => `You created “${name}”.`,
    when: 'From when?',
    onNextMonday: 'Next Monday',
    onToday: 'Today',
    thisWeek: 'This week',
    theNext: 'Next week',
    theOneNow: 'Current one',
    theNewOne: 'New one',
    mondayNote: (day) => `This week stays with your current routine and it changes by itself on Monday the ${day}.`,
    todayNote: 'You start today. The days of this week that already passed count as skipped.',
    useMonday: (day) => `Use from Monday the ${day}`,
    useToday: 'Use from today',
    nextMonday: 'From next Monday',
    nowUsing: (name) => `You now use “${name}”.`,
    confirmDelete: (name) => `Delete “${name}”?`,
    loses: 'the routine with its days.',
    keeps: 'your history, your records and your goals.',
    yesDelete: 'Yes, delete',
    deleted: (name) => `You deleted “${name}”.`,
    newRoutine: 'New routine',
    newTitle: 'New routine',
    empty: 'Empty',
    defaultName: 'New routine',
    whichCopy: 'Which one do you copy?',
    copyNote: 'It is saved as “Copy of…” and you change it without touching the original.',
    copyMine: 'Copy of one of my routines',
    copyExample: 'Copy an example routine',
  },
  examples: {
    title: 'Copy an example',
    text: 'Tap one to see its days. When you copy it, it goes to My routines and you change it as you like.',
    copy: 'Copy this routine',
  },
  cycle: {
    youAreIn: (n, of) => `Today you are on day ${n} of ${of}. After the last one, it goes back to 1.`,
    youRest: (n, of) => `You rest today. Day ${n} of ${of} comes next.`,
    rests: (n) => (n === 1 ? 'Rest' : `${n} rests`),
    modeTitle: 'Days go',
    weekly: 'By weekday',
    cycle: 'In order (cycle)',
    weeklyNote: 'Each routine day has its weekday.',
    dayN: (n) => `Day ${n}`,
    restLabel: 'Rest days after it',
    cycleNote:
      'You get the day after the last one you did, whatever the date. If you miss a day, it stays due until you do it or skip it.',
    tapNote: 'Tap a day to edit its exercises. To move it, press and hold it, then drag.',
    tooManyDays: 'To switch to weekdays, the routine can have at most 7 days.',
    restAfter: (n) => (n === 0 ? 'No rest after' : n === 1 ? '1 rest day after' : `${n} rest days after`),
    lessRest: 'One rest day less',
    moreRest: 'One rest day more',
    up: 'Move up',
    down: 'Move down',
    addDay: 'Add day',
    dueSince: (when) => `This was due ${when}`,
    dueText: (name) => `Your routine goes in order: ${name} stays next until you do it or skip it.`,
    skipDay: (name) => `Skip ${name}`,
    isDue: 'This is the one up next',
    nextIs: (rest) =>
      rest === 0
        ? 'Next comes'
        : rest === 1
          ? 'Next comes a rest day, and then'
          : `Next come ${rest} rest days, and then`,
    nextDay: (name, n) => `${name} (day ${n}).`,
    dayOf: (n, of) => `Day ${n} of ${of}`,
    doToday: (name) => `Do ${name} today`,
    keepGoing: (name) => `Go on with ${name}`,
    skipped: (name) => `You skipped ${name}.`,
    restCount: (n, of) => `Rest ${n} of ${of}`,
    after: 'Next',
    trainAnyway: (name) => `Train anyway: ${name}`,
    changeTitle: 'Which day are you doing today?',
    changeNote: 'The cycle continues from the day you do.',
    thisWeek: 'This week',
    nothingYet: 'You haven’t trained this week yet.',
    upcoming: 'Up next',
    today: 'Today',
    rest: 'Rest',
    inOrder: 'In order (cycle)',
  },
  deload: {
    intro: 'An easier week to recover. You can end it whenever you want.',
    title: 'Deload week',
    titleCycle: 'Deload: one cycle round',
    what: 'Half the sets and not to failure.',
    whatLighter: 'Half the sets, 10% less weight and not to failure.',
    until: (when) => `Until ${when}.`,
    ended: 'You ended the deload.',
    end: 'End the deload',
    start: 'Deload now',
    startNote: 'An easier week to recover: half the sets and not to failure. You can end it whenever you want.',
    every: 'How often it starts by itself',
    never: 'Never, only when you ask',
    weeksUnit: 'weeks',
    weeks: (n) => `Every ${n} weeks`,
    everyNote:
      'Counts from the last deload, even if you asked for it or ended it early. It starts on Monday and lasts the week; with a cycle routine, it starts that day and lasts one round.',
    how: 'What it’s like',
    series: 'Fewer sets',
    seriesWeight: 'Fewer sets and less weight',
    seriesHint: 'Half, with the same weight and not to failure.',
    seriesWeightHint: 'Also 10% less, for when you’re very tired.',
    howNote: 'Deload sessions don’t count for the weight suggestion.',
    inWeek: 'To do one now, go to Week',
    detailNever: 'Only when you ask',
  },
  rotation: {
    title: 'Rotate routines',
    intro: 'Your active routine goes first and the others follow in order. It changes by itself, always on a Monday.',
    needTwo: 'You need at least two routines to rotate them.',
    start: 'Rotate routines',
    activeFirst: 'Your active routine goes first and stays this week. The others follow in the order you add them.',
    weeks: 'Weeks in a row',
    weeksCount: (n) => (n === 1 ? '1 week' : `${n} weeks`),
    add: 'Add to the rotation',
    remove: 'Remove',
    save: 'Save rotation',
    saved: 'Done: your routines now rotate on their own every Monday.',
    edit: 'Change rotation',
    stop: 'Turn off rotation',
    stopped: 'Rotation is off: you keep your current routine.',
    now: 'This week',
    from: (day) => `From Monday ${day}`,
    thisWeek: (name) => `This week: ${name}`,
    next: (name, day) => `Next: ${name}, from Monday ${day}`,
    repeat: 'Repeat this routine next week',
    repeating: (name) => `Next week you repeat ${name}.`,
    undoRepeat: 'Don’t repeat',
    stopsRotation: 'Picking a routine yourself turns off the rotation.',
  },
  ai: {
    menu: 'Create with an AI',
    step1:
      'Copy the instructions and paste them into the AI you use (ChatGPT, Claude, Gemini…). You can give it your routine in writing or as a photo, or ask it to build one for you.',
    share: 'Copy instructions',
    copied: 'Instructions copied. Paste them into the AI.',
    shareFailed: 'Couldn’t copy. Press and hold the text below to copy it.',
    showPrompt: 'Show the instructions',
    hidePrompt: 'Hide the instructions',
    step2: 'Paste the AI’s answer here.',
    placeholder: 'ROUTINE: …\nDAY: Monday | …\nBench press | 4 | 6-8 | 1-2 in reserve | 2 min',
    review: 'Review',
    nothing: 'I couldn’t find any day with exercises. Check that the text has "DAY:" lines and one line per exercise.',
    reviewTitle: 'Here’s what I understood',
    reviewNote: 'Check it before creating the routine. You can edit it afterwards like any other.',
    unknown: 'Not in the app',
    pick: 'Pick from the list',
    createIt: 'Create it',
    skip: 'Remove',
    skipped: 'Removed',
    pickTitle: (name) => `Which exercise is “${name}”?`,
    filled: (what) => `${what} was missing: I used a typical value.`,
    fields: { sets: 'Sets', reps: 'Reps', effort: 'Effort', rest: 'Rest' },
    time: 'Time',
    movedMissing: 'It didn’t say the weekday: I put it on the first free one.',
    movedTaken: 'That weekday was already taken: I put it on the next free one.',
    superset: 'Superset with the previous one',
    ignored: (n) => (n === 1 ? 'I didn’t understand 1 line:' : `I didn’t understand ${n} lines:`),
    create: 'Create routine',
    pendingUnknown: (n) =>
      n === 1
        ? '1 exercise still needs a choice (pick it, create it or remove it).'
        : `${n} exercises still need a choice (pick, create or remove them).`,
    back: 'Paste another text',
    prompt: (
      names,
      goal,
      level,
      body,
      timed,
    ) => `I want to move a gym routine into my app. Reply ONLY with the routine in this format, with no tables, no explanations and nothing before or after:

ROUTINE: routine name
DAY: weekday | day name
Exercise | sets | reps | effort | rest | note

Rules:
- One DAY line for each training day (Monday to Sunday). Days that don’t appear are rest days.
- Under each DAY, one line per exercise, in the order they’re done.
- Reps as a range, for example 8-12.${timed.length ? ` These are measured by time, so write seconds there, for example 30-60 s: ${timed.join('; ')}.` : ''}
- Effort: "to failure" or "1-2 in reserve" (reps left undone when finishing the set).
- Rest as a single time, not a range, for example 2 min or 90 s.
- The note is optional (for example: weighted).
- If two exercises are a superset (back to back with no rest), start the second one’s line with +.
- Only use names from this list, written exactly the same. If an exercise isn’t there, write its most common name (separated by semicolons): ${names.join('; ')}.

Example:
ROUTINE: Upper/Lower
DAY: Monday | Upper
Bench press | 4 | 6-8 | 1-2 in reserve | 2 min
Barbell row | 4 | 6-8 | 1-2 in reserve | 2 min
Machine chest fly | 3 | 12-15 | to failure | 90 s
+ Lateral raises | 3 | 12-15 | to failure | 90 s
DAY: Tuesday | Lower
Squat | 4 | 6-8 | 1-2 in reserve | 3 min

If I give you my routine (written or in a photo), convert it to this format without changing the exercises or the numbers. If I don’t give you one, build it for me.${goal ? ` My goal: ${goal.toLowerCase()}.` : ''}${level ? ` My level: ${level.toLowerCase()}.` : ''}${body ? ` Take my discomforts and instructions into account (avoid what loads them): ${body}.` : ''} Before building it ask me how many days a week I can train${goal ? '' : ', my goal'}${level ? '' : ', my level'} and what machines or equipment I have.`,
  },
  edit: {
    missing: 'This routine doesn’t exist.',
    startsHow: (day) => `How does ${day} start?`,
    empty: 'Empty',
    copySaved: (name) => `Copy of ${name} (saved day)`,
    options: (day) => `Options for ${day}`,
    copyTo: (name) => `Which day do you copy ${name} to?`,
    noFreeDays: 'No free days left in the week.',
    confirmRemove: (name) => `Remove ${name} from the routine?`,
    removeNote: 'It’s removed right away. Your history is kept.',
    yesRemove: 'Yes, remove',
    whenGoes: (day) => `From when does ${day} apply?`,
    name: 'Routine name',
    activeNote: 'It’s your active routine: changes show up in Week and Today.',
    tapNote: 'Tap a day to edit its exercises. Days with nothing are rest days.',
    emptyDay: 'Empty: tap to add exercises',
    addDay: 'Add day',
    duplicate: 'Duplicate',
    remove: 'Remove',
    saveAsDay: 'Save as day',
    savedAsDay: 'It’s in your saved days.',
  },
  saved: {
    title: 'Saved days',
    intro:
      'Standalone days you can do one week instead of the scheduled one (from Today or Week) or copy into a routine when adding a day.',
    empty: 'Empty: add exercises to it',
    confirmDelete: (name) => `Delete “${name}”?`,
    loses: 'this saved day.',
    keeps: 'your history.',
    add: 'New saved day',
    newTitle: 'New saved day',
    whichRoutine: 'Which routine?',
    whichDay: (name) => `Which day of “${name}”?`,
    copyFromRoutine: 'Copy a day from a routine',
    copied: (name) => `You copied “${name}” to your saved days.`,
  },
};
