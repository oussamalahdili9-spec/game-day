import { findPreset, presetMedia } from "./media/presets";
import type { QuestionSet } from "./types";

const q = (id: string, list: Array<[string, string]>) =>
  list.map(([prompt, answer], i) => ({ id: `${id}-q${i + 1}`, prompt, answer }));

/** Picture questions from the built-in sample pictures: [picture id, question, answer]. */
const pq = (id: string, list: Array<[string, string, string]>) =>
  list.map(([pic, prompt, answer], i) => {
    const preset = findPreset(pic);
    return { id: `${id}-q${i + 1}`, prompt, answer, ...(preset ? { media: presetMedia(preset) } : {}) };
  });

/** Ready-made sets shown in the public library and copied into new accounts. */
export const SAMPLE_SETS: QuestionSet[] = [
  {
    id: "demo",
    title: "English Vocabulary: Animals",
    subject: "English",
    grade: "Grade 4",
    accent: "emerald",
    updatedAt: Date.UTC(2026, 10, 2),
    questions: q("demo", [
      ["What do we call a baby cat?", "A kitten"],
      ["Which animal has a very long neck?", "A giraffe"],
      ["What is the plural of \"mouse\"?", "Mice"],
      ["Which animal is called the king of the jungle?", "A lion"],
      ["Spell the word: elephant", "E-L-E-P-H-A-N-T"],
      ["What do bees make?", "Honey"],
      ["Name an animal that lives in the sea.", "Any sea animal, e.g. a dolphin"],
      ["What do we call a baby dog?", "A puppy"],
      ["Which animal says \"moo\"?", "A cow"],
      ["Opposite of \"fast\": a tortoise is ___.", "Slow"],
      ["Which bird cannot fly and lives in very cold places?", "A penguin"],
      ["How many legs does a spider have?", "Eight"],
    ]),
  },
  {
    id: "picture-quiz",
    title: "Picture Quiz: Photos, PNGs & GIFs",
    subject: "English",
    grade: "Grade 2–4",
    accent: "rose",
    updatedAt: Date.UTC(2026, 11, 4),
    questions: pq("pics", [
      ["cat", "What is this?", "A cat"],
      ["rain", "What's the weather like?", "It's rainy."],
      ["beach", "Where is this?", "At the beach"],
      ["elephant", "What is this animal?", "An elephant"],
      ["ball", "What is the ball doing?", "It's bouncing."],
      ["banana", "What colour is it?", "Yellow"],
      ["dog", "", "A dog"],
      ["clock", "What is this?", "A clock"],
      ["sun", "What's the weather like?", "It's sunny."],
      ["mountains", "Where is this?", "In the mountains"],
      ["star", "What shape is this?", "A star"],
      ["umbrella", "When do we need this?", "When it's rainy"],
      ["apple", "What is this?", "An apple"],
      ["bus", "How do they go to school?", "By bus"],
      ["book", "What is this?", "A book"],
    ]),
  },
  {
    id: "maths-fractions",
    title: "Grade 6 Maths: Fractions",
    subject: "Maths",
    grade: "Grade 6",
    accent: "brand",
    updatedAt: Date.UTC(2026, 10, 9),
    questions: q("frac", [
      ["What is 1/2 + 1/4?", "3/4"],
      ["Simplify 6/8.", "3/4"],
      ["What is 2/3 of 12?", "8"],
      ["Which is bigger: 3/5 or 2/3?", "2/3"],
      ["Write 0.75 as a fraction.", "3/4"],
      ["What is 5/6 − 1/3?", "1/2"],
      ["What is 3/4 × 8?", "6"],
      ["Turn 7/2 into a mixed number.", "3 1/2"],
      ["What is 1/3 + 1/6?", "1/2"],
      ["Write 2/5 as a percentage.", "40%"],
      ["What is 1/2 ÷ 1/4?", "2"],
      ["Name a fraction equal to 1/2 with 10 as the bottom number.", "5/10"],
    ]),
  },
  {
    id: "science-space",
    title: "Science Trivia: Our Solar System",
    subject: "Science",
    grade: "Grade 5",
    accent: "sky",
    updatedAt: Date.UTC(2026, 10, 16),
    questions: q("space", [
      ["Which planet is closest to the Sun?", "Mercury"],
      ["Which planet is known as the Red Planet?", "Mars"],
      ["What is the largest planet in our solar system?", "Jupiter"],
      ["What does the Moon orbit?", "The Earth"],
      ["Which planet has the most famous rings?", "Saturn"],
      ["How many planets are in our solar system?", "Eight"],
      ["What is the Sun: a planet or a star?", "A star"],
      ["About how long does Earth take to orbit the Sun?", "One year (about 365 days)"],
      ["Which planet do we live on?", "Earth"],
      ["What force keeps the planets moving around the Sun?", "Gravity"],
      ["Which planet is the hottest?", "Venus"],
      ["What is a scientist who studies space called?", "An astronomer"],
    ]),
  },
  {
    id: "tienganh4-u1",
    title: "Tiếng Anh 4, Unit 1: My friends",
    subject: "English",
    grade: "Grade 4",
    accent: "amber",
    updatedAt: Date.UTC(2026, 11, 4),
    questions: q("ta4u1", [
      ["Answer about you: Where are you from?", "e.g. I'm from Viet Nam."],
      ["Finish it: I'm ___ Thailand.", "from"],
      ["Put in order: from / you / are / Where", "Where are you from?"],
      ["Ask the question: – He's from Britain.", "Where's he from?"],
      ["Missing letters: J _ p _ n", "Japan"],
      ["Missing letters: Si _ g _ pore", "Singapore"],
      ["Odd one out: Japan, Britain, Sunday, Thailand", "Sunday"],
      ["Mai is a girl from Viet Nam. Say a sentence about her.", "She's from Viet Nam."],
      ["Fix the mistake: I from Japan.", "I'm from Japan."],
      ["Fix the mistake: Where he from?", "Where's he from?"],
      ["Which country starts with \"S\"?", "Singapore"],
      ["Name three countries in English.", "Any three, e.g. Japan, Malaysia, Britain"],
    ]),
  },
];

export function findSampleSet(id: string): QuestionSet | undefined {
  return SAMPLE_SETS.find((s) => s.id === id);
}
