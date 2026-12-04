/**
 * Question generator used by the "Generate with AI" button (Pro).
 *
 * This starter build has no AI provider connected, so it builds questions from
 * small built-in banks matched to the subject. To use a real model, replace the
 * body of generateQuestions with a call to your own API route.
 */
const BANKS: Record<string, Array<[string, string]>> = {
  english: [
    ["What is the opposite of \"hot\"?", "Cold"],
    ["What is the past tense of \"go\"?", "Went"],
    ["What is the plural of \"child\"?", "Children"],
    ["She ___ to school every day. (go / goes)", "Goes"],
    ["I have ___ apple. (a / an)", "An"],
    ["What day comes after Wednesday?", "Thursday"],
    ["Make a question: you / like / football", "Do you like football?"],
    ["What is the past tense of \"eat\"?", "Ate"],
  ],
  maths: [
    ["7 × 8", "56"],
    ["What is 25% of 80?", "20"],
    ["144 ÷ 12", "12"],
    ["What is the next prime number after 7?", "11"],
    ["How many minutes are in 2.5 hours?", "150"],
    ["What is the area of a 6 cm by 4 cm rectangle?", "24 cm²"],
    ["Round 3.68 to one decimal place.", "3.7"],
    ["What is 15 squared?", "225"],
  ],
  science: [
    ["What gas do plants take in from the air?", "Carbon dioxide"],
    ["What is the boiling point of water in °C?", "100 °C"],
    ["Which organ pumps blood around the body?", "The heart"],
    ["What are the three states of matter?", "Solid, liquid and gas"],
    ["What do we call animals that eat only plants?", "Herbivores"],
    ["Which planet is known as the Red Planet?", "Mars"],
    ["What part of the plant makes food using sunlight?", "The leaves"],
    ["What is H₂O better known as?", "Water"],
  ],
  general: [
    ["What is the capital city of Japan?", "Tokyo"],
    ["How many continents are there?", "Seven"],
    ["Which ocean is the largest?", "The Pacific Ocean"],
    ["How many days are in a leap year?", "366"],
    ["What colour do you get by mixing blue and yellow?", "Green"],
    ["Which is the longest river in Africa?", "The Nile"],
    ["How many sides does a hexagon have?", "Six"],
    ["What is the tallest animal in the world?", "The giraffe"],
  ],
};

export async function generateQuestions(subject: string, count = 6): Promise<Array<{ prompt: string; answer: string }>> {
  await new Promise((r) => setTimeout(r, 900));
  const key = subject.trim().toLowerCase();
  const bank = BANKS[key] ?? BANKS.general;
  return bank.slice(0, count).map(([prompt, answer]) => ({ prompt, answer }));
}
