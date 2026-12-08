import type { Chapter } from '../src/types.js';

// Grade 7 Maths: "Simple Equations", as a stuck-step finder. Each worked example is split into steps, and
// every step is its own "part", so the struggle detector, quick check and help ladder work per step, and the
// teacher sees exactly which step the class stalled on. Our own text, aligned to the NCERT syllabus.
// AI-drafted, English + Hindi: every help item stays "draft" until a teacher approves it.

const P1 = { en: 'Solve: 3x + 5 = 20', hi: 'हल करो: 3x + 5 = 20' };
const P2 = { en: 'Solve: x/4 − 2 = 3', hi: 'हल करो: x/4 − 2 = 3' };
const P3 = {
  en: 'Meena had some marbles. Her friend gave her 7 more. Now she has 19. How many marbles did she have at first?',
  hi: 'मीना के पास कुछ कंचे थे। उसकी सहेली ने उसे 7 और दिए। अब उसके पास 19 हैं। शुरू में उसके पास कितने कंचे थे?',
};

export const chapter: Chapter = {
  id: 'simple-equations',
  subject: 'Maths',
  grade: 7,
  title: { en: 'Simple Equations', hi: 'सरल समीकरण' },
  misconceptions: {
    M_3X_ADD: {
      label: 'Reads 3x as 3 + x (instead of 3 × x)',
      fix: {
        en: 'Easy to mix up! When a number sits right next to a letter, it means multiply: 3x = 3 × x, like 3 bags with x mangoes in each.',
        hi: 'इसमें गड़बड़ होना आसान है! जब कोई संख्या अक्षर के ठीक पास लिखी हो, तो उसका मतलब गुणा है: 3x = 3 × x, जैसे 3 थैले, हर थैले में x आम।',
      },
    },
    M_ONE_SIDE: {
      label: 'Changes only one side of the equation',
      fix: {
        en: 'Think of a taraazu (balance). If you change only one side, it tips over. Whatever you do to one side, do the same to the other.',
        hi: 'तराज़ू के बारे में सोचो। अगर एक ही तरफ़ बदलोगे तो वह झुक जाएगा। एक पक्ष के साथ जो करो, वही दूसरे पक्ष के साथ भी करो।',
      },
    },
    M_SIGN: {
      label: 'Uses the wrong operation to undo + or − (adds when it should subtract)',
      fix: {
        en: 'Each step uses the opposite. To undo + 5, take away 5. To undo − 2, add 2.',
        hi: 'हर कदम में उल्टा काम करते हैं। + 5 हटाने के लिए 5 घटाओ। − 2 हटाने के लिए 2 जोड़ो।',
      },
    },
    M_DIVIDE_SUB: {
      label: 'Tries to undo multiplying or dividing by adding or subtracting',
      fix: {
        en: '3x means 3 times x. Taking away 3 does not undo "times 3". The opposite of multiplying is dividing, so divide both sides by 3.',
        hi: '3x का मतलब है 3 गुणा x। 3 घटाने से "3 से गुणा" नहीं हटता। गुणा का उल्टा भाग है, इसलिए दोनों पक्षों को 3 से भाग दो।',
      },
    },
    M_OPPOSITE: {
      label: 'Multiplies when it should divide (or the other way round)',
      fix: {
        en: 'Multiplying and dividing undo each other. To undo × 3, divide by 3. To undo ÷ 4, multiply by 4.',
        hi: 'गुणा और भाग एक-दूसरे को उलट देते हैं। × 3 हटाने के लिए 3 से भाग दो। ÷ 4 हटाने के लिए 4 से गुणा करो।',
      },
    },
    M_NO_CHECK: {
      label: 'Thinks only the teacher can check an answer',
      fix: {
        en: 'You can check it yourself! Put your answer back in place of x. If both sides come out equal, you are right.',
        hi: 'तुम खुद जाँच सकते हो! अपना उत्तर x की जगह रखो। अगर दोनों पक्ष बराबर आएँ, तो तुम सही हो।',
      },
    },
    M_WORDS_SIGN: {
      label: 'Turns words into the wrong operation (e.g. "gave away" as +)',
      fix: {
        en: 'Read the story slowly. "Got more" means +. "Gave away" or "spent" means −. "Times" or "each" often means ×.',
        hi: 'कहानी धीरे-धीरे पढ़ो। "और मिले" का मतलब + है। "दे दिए" या "खर्च किए" का मतलब − है। "गुना" या "हर एक" का मतलब अक्सर × होता है।',
      },
    },
  },
  mistakes: [
    {
      id: 'e1',
      after: 'p4',
      title: { en: 'Ravi solved 2x + 6 = 14', hi: 'रवि ने 2x + 6 = 14 हल किया' },
      lines: ['2x + 6 = 14', '2x + 6 − 6 = 14', '2x = 14', 'x = 7'],
      wrong: 1,
      fixed: '2x + 6 − 6 = 14 − 6',
      mis: 'M_ONE_SIDE',
      explain: {
        en: 'Line 2 is wrong: Ravi took 6 away from the left side only. Take 6 from both sides: 2x = 8, so x = 4. Check: 2 × 4 + 6 = 14 ✓',
        hi: 'पंक्ति 2 गलत है: रवि ने 6 सिर्फ़ बाएँ पक्ष से घटाया। दोनों पक्षों से 6 घटाओ: 2x = 8, तो x = 4। जाँच: 2 × 4 + 6 = 14 ✓',
      },
    },
    {
      id: 'e2',
      after: 'p7',
      title: { en: 'Pooja solved x/5 + 1 = 4', hi: 'पूजा ने x/5 + 1 = 4 हल किया' },
      lines: ['x/5 + 1 = 4', 'x/5 = 3', 'x = 3 ÷ 5', 'x = 0.6'],
      wrong: 2,
      fixed: 'x = 3 × 5',
      mis: 'M_OPPOSITE',
      explain: {
        en: 'Line 3 is wrong: to undo "divide by 5", multiply by 5. So x = 15. Check: 15 ÷ 5 + 1 = 4 ✓',
        hi: 'पंक्ति 3 गलत है: "5 से भाग" उलटने के लिए 5 से गुणा करो। तो x = 15। जाँच: 15 ÷ 5 + 1 = 4 ✓',
      },
    },
    {
      id: 'e3',
      after: 'p10',
      title: { en: 'Imran’s word problem', hi: 'इमरान का शब्द-सवाल' },
      lines: [
        { en: 'Story: Asha spent ₹15 and has ₹40 left. How much did she have?', hi: 'कहानी: आशा ने ₹15 खर्च किए और ₹40 बचे। उसके पास कितने थे?' },
        { en: 'Let x = money at first', hi: 'मान लो x = शुरू के पैसे' },
        'x + 15 = 40',
        'x = 25',
      ],
      wrong: 2,
      fixed: 'x − 15 = 40',
      mis: 'M_WORDS_SIGN',
      explain: {
        en: 'Line 3 is wrong: "spent" means the money went down, so it is − 15. Then x = 40 + 15 = 55. Asha had ₹55 at first.',
        hi: 'पंक्ति 3 गलत है: "खर्च किए" मतलब पैसे कम हुए, इसलिए − 15। फिर x = 40 + 15 = 55। शुरू में आशा के पास ₹55 थे।',
      },
    },
  ],
  paras: [
    // ---------------- Example 1: 3x + 5 = 20
    {
      id: 'p1',
      n: 1,
      title: { en: 'Example 1 · Step 1: What does it say?', hi: 'उदाहरण 1 · स्टेप 1: यह क्या कहता है?' },
      problem: P1,
      work: ['3x + 5 = 20'],
      text: {
        en: 'An equation is like a taraazu (balance) that is level. The left side, 3x + 5, weighs exactly the same as the right side, 20. The letter x stands for a number we do not know yet. 3x means 3 times x, like 3 bags with x mangoes in each bag. Our job is to find x.',
        hi: 'समीकरण एक सीधे खड़े तराज़ू जैसा है। बायाँ पक्ष, 3x + 5, ठीक उतना ही भारी है जितना दायाँ पक्ष, 20। अक्षर x एक ऐसी संख्या है जो हमें अभी पता नहीं। 3x का मतलब है 3 गुणा x, जैसे 3 थैले और हर थैले में x आम। हमें x पता करना है।',
      },
      words: [
        { term: 'equation', termHi: 'समीकरण', meaning: { en: 'a statement that two sides are equal, with an = sign', hi: 'ऐसा कथन जिसमें = चिह्न हो और दोनों पक्ष बराबर हों' } },
        { term: 'variable', termHi: 'चर', meaning: { en: 'a letter, like x, that stands for an unknown number', hi: 'x जैसा अक्षर जो किसी अनजान संख्या की जगह है' } },
        { term: 'side', termHi: 'पक्ष', meaning: { en: 'everything to the left or to the right of the = sign', hi: '= चिह्न के बाईं या दाईं ओर लिखा सब कुछ' } },
      ],
      hint: {
        en: 'Look at the = sign. Everything on the left is equal to everything on the right, like the two pans of a level taraazu.',
        hi: '= चिह्न को देखो। बाईं ओर का सब कुछ दाईं ओर के सब कुछ के बराबर है, जैसे सीधे तराज़ू के दो पलड़े।',
      },
      simple: {
        en: '3x + 5 = 20 says: 3 times some number, plus 5, makes 20. We have to find that number.',
        hi: '3x + 5 = 20 कहता है: किसी संख्या का 3 गुना, और उसमें 5 जोड़ो, तो 20 बनता है। हमें वह संख्या ढूँढनी है।',
      },
      example: {
        en: 'You have 3 bags of mangoes with the same number in each, plus 5 loose mangoes. Altogether you have 20 mangoes. How many are in each bag? That is exactly 3x + 5 = 20.',
        hi: 'तुम्हारे पास आम के 3 थैले हैं, हर थैले में बराबर आम, और 5 आम अलग से। कुल 20 आम हैं। हर थैले में कितने आम हैं? यही 3x + 5 = 20 है।',
      },
      qc: [
        {
          id: 'm1q1',
          q: { en: 'In 3x + 5 = 20, what does 3x mean?', hi: '3x + 5 = 20 में 3x का क्या मतलब है?' },
          options: [
            { t: { en: '3 times x', hi: '3 गुणा x' }, correct: true },
            { t: { en: '3 added to x', hi: 'x में 3 जोड़ना' }, mis: 'M_3X_ADD' },
            { t: { en: 'x is 3', hi: 'x बराबर 3' } },
          ],
          explain: { en: 'A number written right next to a letter means multiply: 3x = 3 × x.', hi: 'अक्षर के ठीक पास लिखी संख्या का मतलब गुणा है: 3x = 3 × x।' },
        },
      ],
      practice: {
        id: 'm1pr',
        q: { en: 'In 4y − 2 = 10, which is the unknown number?', hi: '4y − 2 = 10 में अनजान संख्या कौन-सी है?' },
        options: [
          { t: { en: 'y', hi: 'y' }, correct: true },
          { t: { en: '4', hi: '4' } },
          { t: { en: '10', hi: '10' } },
        ],
        explain: { en: 'The letter is the unknown. 4y means 4 times y.', hi: 'अक्षर ही अनजान संख्या है। 4y का मतलब 4 गुणा y।' },
      },
    },
    {
      id: 'p2',
      n: 2,
      title: { en: 'Example 1 · Step 2: Take 5 from both sides', hi: 'उदाहरण 1 · स्टेप 2: दोनों पक्षों से 5 घटाओ' },
      problem: P1,
      work: ['3x + 5 = 20', '3x + 5 − 5 = 20 − 5', '3x = 15'],
      text: {
        en: 'We want x alone. The + 5 is in the way, so we take 5 away. But if we take 5 from only one side, the taraazu tips. So we take 5 away from both sides. Left side: 3x + 5 − 5 = 3x. Right side: 20 − 5 = 15. Now we have 3x = 15.',
        hi: 'हमें x अकेला चाहिए। + 5 रास्ते में है, इसलिए हम 5 घटाते हैं। पर अगर एक ही पक्ष से 5 घटाएँ तो तराज़ू झुक जाएगा। इसलिए दोनों पक्षों से 5 घटाते हैं। बायाँ पक्ष: 3x + 5 − 5 = 3x। दायाँ पक्ष: 20 − 5 = 15। अब 3x = 15 है।',
      },
      words: [
        { term: 'subtract', termHi: 'घटाना', meaning: { en: 'to take away', hi: 'कम करना' } },
        { term: 'both sides', termHi: 'दोनों पक्ष', meaning: { en: 'the left side and the right side of =', hi: '= के बाएँ और दाएँ, दोनों ओर' } },
      ],
      hint: {
        en: 'Why both sides? A taraazu stays level only if you remove the same weight from both pans.',
        hi: 'दोनों पक्ष क्यों? तराज़ू तभी सीधा रहता है जब दोनों पलड़ों से बराबर वज़न हटाओ।',
      },
      simple: {
        en: 'Subtract 5 on the left and 5 on the right. The + 5 disappears and we get 3x = 15.',
        hi: 'बाईं ओर से 5 घटाओ और दाईं ओर से भी 5। + 5 गायब हो जाता है और 3x = 15 बचता है।',
      },
      example: {
        en: 'Two friends have the same number of sweets. If both eat 5, they still have the same number as each other. Doing the same thing to both sides keeps them equal.',
        hi: 'दो दोस्तों के पास बराबर मिठाइयाँ हैं। अगर दोनों 5-5 खा लें, तब भी दोनों के पास बराबर बचेंगी। दोनों पक्षों के साथ एक जैसा करने से वे बराबर रहते हैं।',
      },
      qc: [
        {
          id: 'm2q1',
          q: { en: 'What do we get after taking 5 away from both sides of 3x + 5 = 20?', hi: '3x + 5 = 20 के दोनों पक्षों से 5 घटाने पर क्या मिलता है?' },
          options: [
            { t: { en: '3x = 15', hi: '3x = 15' }, correct: true },
            { t: { en: '3x = 20', hi: '3x = 20' }, mis: 'M_ONE_SIDE' },
            { t: { en: '3x = 25', hi: '3x = 25' }, mis: 'M_SIGN' },
          ],
          explain: { en: '20 − 5 = 15, and on the left 3x + 5 − 5 = 3x. So 3x = 15.', hi: '20 − 5 = 15, और बाईं ओर 3x + 5 − 5 = 3x। इसलिए 3x = 15।' },
        },
      ],
      practice: {
        id: 'm2pr',
        q: { en: 'First step for 2x + 7 = 19: what should we do?', hi: '2x + 7 = 19 का पहला कदम: हमें क्या करना चाहिए?' },
        options: [
          { t: { en: 'Subtract 7 from both sides', hi: 'दोनों पक्षों से 7 घटाओ' }, correct: true },
          { t: { en: 'Add 7 to both sides', hi: 'दोनों पक्षों में 7 जोड़ो' }, mis: 'M_SIGN' },
          { t: { en: 'Subtract 7 from the left side only', hi: 'सिर्फ़ बाएँ पक्ष से 7 घटाओ' }, mis: 'M_ONE_SIDE' },
        ],
        explain: { en: 'Take 7 from both sides: 2x = 12.', hi: 'दोनों पक्षों से 7 घटाओ: 2x = 12।' },
      },
    },
    {
      id: 'p3',
      n: 3,
      title: { en: 'Example 1 · Step 3: Divide both sides by 3', hi: 'उदाहरण 1 · स्टेप 3: दोनों पक्षों को 3 से भाग दो' },
      problem: P1,
      work: ['3x + 5 = 20', '3x = 15', '3x ÷ 3 = 15 ÷ 3', 'x = 5'],
      text: {
        en: '3x means 3 times x. To undo "times 3", we divide by 3. Again we do it to both sides. Left side: 3x ÷ 3 = x. Right side: 15 ÷ 3 = 5. So x = 5.',
        hi: '3x का मतलब है 3 गुणा x। "3 से गुणा" को उलटने के लिए हम 3 से भाग देते हैं। फिर से, दोनों पक्षों में। बायाँ पक्ष: 3x ÷ 3 = x। दायाँ पक्ष: 15 ÷ 3 = 5। तो x = 5।',
      },
      words: [
        { term: 'divide', termHi: 'भाग देना', meaning: { en: 'to share into equal parts', hi: 'बराबर हिस्सों में बाँटना' } },
        { term: 'undo', termHi: 'उलटना', meaning: { en: 'to reverse what was done', hi: 'किए हुए काम को वापस करना' } },
      ],
      hint: {
        en: 'What is the opposite of multiplying by 3? Use that opposite on both sides.',
        hi: '3 से गुणा करने का उल्टा क्या है? वही उल्टा काम दोनों पक्षों में करो।',
      },
      simple: {
        en: '3 bags together have 15 mangoes. Share 15 equally into 3 bags: 5 in each. So x = 5.',
        hi: '3 थैलों में कुल 15 आम हैं। 15 को 3 थैलों में बराबर बाँटो: हर थैले में 5। तो x = 5।',
      },
      example: {
        en: '15 rotis are shared equally by 3 people. Each person gets 15 ÷ 3 = 5 rotis.',
        hi: '15 रोटियाँ 3 लोगों में बराबर बाँटी गईं। हर व्यक्ति को 15 ÷ 3 = 5 रोटियाँ मिलीं।',
      },
      qc: [
        {
          id: 'm3q1',
          q: { en: '3x = 15. How do we get x alone?', hi: '3x = 15। x को अकेला कैसे करें?' },
          options: [
            { t: { en: 'Divide both sides by 3', hi: 'दोनों पक्षों को 3 से भाग दो' }, correct: true },
            { t: { en: 'Subtract 3 from both sides', hi: 'दोनों पक्षों से 3 घटाओ' }, mis: 'M_DIVIDE_SUB' },
            { t: { en: 'Multiply both sides by 3', hi: 'दोनों पक्षों को 3 से गुणा करो' }, mis: 'M_OPPOSITE' },
          ],
          explain: { en: 'x is multiplied by 3, so we divide by 3 to undo it.', hi: 'x को 3 से गुणा किया गया है, इसलिए उलटने के लिए 3 से भाग देते हैं।' },
        },
      ],
      practice: {
        id: 'm3pr',
        q: { en: '5x = 35. What is x?', hi: '5x = 35। x क्या है?' },
        options: [
          { t: { en: '7', hi: '7' }, correct: true },
          { t: { en: '30', hi: '30' }, mis: 'M_DIVIDE_SUB' },
          { t: { en: '175', hi: '175' }, mis: 'M_OPPOSITE' },
        ],
        explain: { en: '35 ÷ 5 = 7.', hi: '35 ÷ 5 = 7।' },
      },
    },
    {
      id: 'p4',
      n: 4,
      title: { en: 'Example 1 · Step 4: Check the answer', hi: 'उदाहरण 1 · स्टेप 4: उत्तर जाँचो' },
      problem: P1,
      work: ['x = 5', '3 × 5 + 5 = 15 + 5 = 20 ✓'],
      text: {
        en: 'Always check! Put x = 5 back into the first equation: 3 × 5 + 5 = 15 + 5 = 20. The right side is also 20. Both sides match, so x = 5 is correct. Checking takes only a few seconds and catches mistakes.',
        hi: 'हमेशा जाँचो! x = 5 को पहले समीकरण में वापस रखो: 3 × 5 + 5 = 15 + 5 = 20। दायाँ पक्ष भी 20 है। दोनों पक्ष बराबर हैं, इसलिए x = 5 सही है। जाँचने में बस कुछ सेकंड लगते हैं और गलती पकड़ में आ जाती है।',
      },
      words: [{ term: 'substitute', termHi: 'रखना / प्रतिस्थापित करना', meaning: { en: 'to put a number in place of the letter', hi: 'अक्षर की जगह संख्या रखना' } }],
      hint: {
        en: 'Replace x with your answer in the very first line. Do both sides come out the same?',
        hi: 'सबसे पहली पंक्ति में x की जगह अपना उत्तर रखो। क्या दोनों पक्ष बराबर आते हैं?',
      },
      simple: {
        en: 'Put 5 where x was. If both sides are equal, the answer is right.',
        hi: 'जहाँ x था वहाँ 5 रखो। अगर दोनों पक्ष बराबर हैं, तो उत्तर सही है।',
      },
      example: {
        en: 'After counting money, a shopkeeper counts it again to be sure. Checking an equation is the same good habit.',
        hi: 'पैसे गिनने के बाद दुकानदार पक्का करने के लिए फिर से गिनता है। समीकरण जाँचना भी वैसी ही अच्छी आदत है।',
      },
      qc: [
        {
          id: 'm4q1',
          q: { en: 'Someone says x = 6 for 3x + 5 = 20. Is that right?', hi: 'कोई कहता है कि 3x + 5 = 20 में x = 6 है। क्या यह सही है?' },
          options: [
            { t: { en: 'No: 3 × 6 + 5 = 23, not 20', hi: 'नहीं: 3 × 6 + 5 = 23, 20 नहीं' }, correct: true },
            { t: { en: 'Yes, it is close enough', hi: 'हाँ, काफ़ी पास है' } },
            { t: { en: 'Only the teacher can tell', hi: 'यह सिर्फ़ टीचर बता सकते हैं' }, mis: 'M_NO_CHECK' },
          ],
          explain: { en: 'Put 6 in place of x: 18 + 5 = 23. The sides do not match, so 6 is wrong.', hi: 'x की जगह 6 रखो: 18 + 5 = 23। पक्ष बराबर नहीं हैं, इसलिए 6 गलत है।' },
        },
      ],
      practice: {
        id: 'm4pr',
        q: { en: 'Is y = 4 the answer to 2y + 3 = 11?', hi: 'क्या y = 4, 2y + 3 = 11 का उत्तर है?' },
        options: [
          { t: { en: 'Yes: 2 × 4 + 3 = 11', hi: 'हाँ: 2 × 4 + 3 = 11' }, correct: true },
          { t: { en: 'No: 2 × 4 + 3 = 9', hi: 'नहीं: 2 × 4 + 3 = 9' } },
          { t: { en: 'We cannot check it ourselves', hi: 'हम खुद नहीं जाँच सकते' }, mis: 'M_NO_CHECK' },
        ],
        explain: { en: '2 × 4 = 8 and 8 + 3 = 11. Both sides match.', hi: '2 × 4 = 8 और 8 + 3 = 11। दोनों पक्ष बराबर हैं।' },
      },
    },

    // ---------------- Example 2: x/4 − 2 = 3
    {
      id: 'p5',
      n: 5,
      title: { en: 'Example 2 · Step 1: Add 2 to both sides', hi: 'उदाहरण 2 · स्टेप 1: दोनों पक्षों में 2 जोड़ो' },
      problem: P2,
      work: ['x/4 − 2 = 3', 'x/4 − 2 + 2 = 3 + 2', 'x/4 = 5'],
      text: {
        en: 'This time something is taken away: − 2. To undo "minus 2", we add 2, on both sides. Left side: x/4 − 2 + 2 = x/4. Right side: 3 + 2 = 5. Now we have x/4 = 5. (x/4 means x divided by 4.)',
        hi: 'इस बार कुछ घटाया गया है: − 2। "2 घटाना" उलटने के लिए हम 2 जोड़ते हैं, दोनों पक्षों में। बायाँ पक्ष: x/4 − 2 + 2 = x/4। दायाँ पक्ष: 3 + 2 = 5। अब x/4 = 5 है। (x/4 का मतलब है x को 4 से भाग।)',
      },
      words: [{ term: 'x/4', termHi: 'x/4', meaning: { en: 'x divided by 4, one quarter of x', hi: 'x को 4 से भाग, यानी x का चौथाई' } }],
      hint: {
        en: 'The opposite of subtracting 2 is adding 2. Add it on both sides.',
        hi: '2 घटाने का उल्टा 2 जोड़ना है। दोनों पक्षों में जोड़ो।',
      },
      simple: {
        en: 'Add 2 on both sides. The − 2 disappears, and we get x/4 = 5.',
        hi: 'दोनों पक्षों में 2 जोड़ो। − 2 गायब हो जाता है, और x/4 = 5 बचता है।',
      },
      example: {
        en: 'You spent ₹2 and have ₹3 left. To find what you had before spending, add the ₹2 back: ₹5.',
        hi: 'तुमने ₹2 खर्च किए और ₹3 बचे। खर्च से पहले कितने थे, यह जानने के लिए ₹2 वापस जोड़ो: ₹5।',
      },
      qc: [
        {
          id: 'm5q1',
          q: { en: 'x/4 − 2 = 3. What is the next line?', hi: 'x/4 − 2 = 3। अगली पंक्ति क्या होगी?' },
          options: [
            { t: { en: 'x/4 = 5', hi: 'x/4 = 5' }, correct: true },
            { t: { en: 'x/4 = 1', hi: 'x/4 = 1' }, mis: 'M_SIGN' },
            { t: { en: 'x/4 = 3', hi: 'x/4 = 3' }, mis: 'M_ONE_SIDE' },
          ],
          explain: { en: 'Add 2 to both sides: 3 + 2 = 5, so x/4 = 5.', hi: 'दोनों पक्षों में 2 जोड़ो: 3 + 2 = 5, तो x/4 = 5।' },
        },
      ],
      practice: {
        id: 'm5pr',
        q: { en: 'y/3 − 4 = 2. What do we do first?', hi: 'y/3 − 4 = 2। पहले क्या करें?' },
        options: [
          { t: { en: 'Add 4 to both sides', hi: 'दोनों पक्षों में 4 जोड़ो' }, correct: true },
          { t: { en: 'Subtract 4 from both sides', hi: 'दोनों पक्षों से 4 घटाओ' }, mis: 'M_SIGN' },
          { t: { en: 'Add 4 to the left side only', hi: 'सिर्फ़ बाएँ पक्ष में 4 जोड़ो' }, mis: 'M_ONE_SIDE' },
        ],
        explain: { en: 'Adding 4 undoes − 4: y/3 = 6.', hi: '4 जोड़ने से − 4 हट जाता है: y/3 = 6।' },
      },
    },
    {
      id: 'p6',
      n: 6,
      title: { en: 'Example 2 · Step 2: Multiply both sides by 4', hi: 'उदाहरण 2 · स्टेप 2: दोनों पक्षों को 4 से गुणा करो' },
      problem: P2,
      work: ['x/4 − 2 = 3', 'x/4 = 5', 'x/4 × 4 = 5 × 4', 'x = 20'],
      text: {
        en: 'x/4 means x shared into 4 equal parts. To undo "divide by 4", we multiply by 4, on both sides. Left side: x/4 × 4 = x. Right side: 5 × 4 = 20. So x = 20.',
        hi: 'x/4 का मतलब है x को 4 बराबर हिस्सों में बाँटना। "4 से भाग" उलटने के लिए 4 से गुणा करते हैं, दोनों पक्षों में। बायाँ पक्ष: x/4 × 4 = x। दायाँ पक्ष: 5 × 4 = 20। तो x = 20।',
      },
      words: [{ term: 'multiply', termHi: 'गुणा करना', meaning: { en: 'to take a number so many times', hi: 'किसी संख्या को उतनी बार लेना' } }],
      hint: {
        en: 'Dividing and multiplying undo each other. x/4 is "x divided by 4", so what undoes it?',
        hi: 'भाग और गुणा एक-दूसरे को उलटते हैं। x/4 यानी "x को 4 से भाग", तो इसे क्या उलटेगा?',
      },
      simple: {
        en: 'One quarter of x is 5. So the whole of x is 4 times 5, which is 20.',
        hi: 'x का एक चौथाई 5 है। तो पूरा x, 5 का 4 गुना है, यानी 20।',
      },
      example: {
        en: '4 friends shared some laddoos equally, and each got 5. How many laddoos were there? 4 × 5 = 20.',
        hi: '4 दोस्तों ने कुछ लड्डू बराबर बाँटे, और हर एक को 5 मिले। कुल कितने लड्डू थे? 4 × 5 = 20।',
      },
      qc: [
        {
          id: 'm6q1',
          q: { en: 'x/4 = 5. What is x?', hi: 'x/4 = 5। x क्या है?' },
          options: [
            { t: { en: '20', hi: '20' }, correct: true },
            { t: { en: '9', hi: '9' }, mis: 'M_DIVIDE_SUB' },
            { t: { en: '5/4', hi: '5/4' }, mis: 'M_OPPOSITE' },
          ],
          explain: { en: 'Multiply both sides by 4: x = 5 × 4 = 20.', hi: 'दोनों पक्षों को 4 से गुणा करो: x = 5 × 4 = 20।' },
        },
      ],
      practice: {
        id: 'm6pr',
        q: { en: 'y/3 = 6. What is y?', hi: 'y/3 = 6। y क्या है?' },
        options: [
          { t: { en: '18', hi: '18' }, correct: true },
          { t: { en: '2', hi: '2' }, mis: 'M_OPPOSITE' },
          { t: { en: '9', hi: '9' }, mis: 'M_DIVIDE_SUB' },
        ],
        explain: { en: 'y = 6 × 3 = 18.', hi: 'y = 6 × 3 = 18।' },
      },
    },
    {
      id: 'p7',
      n: 7,
      title: { en: 'Example 2 · Step 3: Check the answer', hi: 'उदाहरण 2 · स्टेप 3: उत्तर जाँचो' },
      problem: P2,
      work: ['x = 20', '20/4 − 2 = 5 − 2 = 3 ✓'],
      text: {
        en: 'Check: put x = 20 into x/4 − 2. First 20 ÷ 4 = 5, then 5 − 2 = 3. The right side is 3. Both sides match, so x = 20 is correct.',
        hi: 'जाँचो: x = 20 को x/4 − 2 में रखो। पहले 20 ÷ 4 = 5, फिर 5 − 2 = 3। दायाँ पक्ष 3 है। दोनों पक्ष बराबर हैं, इसलिए x = 20 सही है।',
      },
      words: [],
      hint: {
        en: 'Put 20 in place of x in the first line, then work it out in order: divide first, then subtract.',
        hi: 'पहली पंक्ति में x की जगह 20 रखो, फिर क्रम से हल करो: पहले भाग, फिर घटाना।',
      },
      simple: {
        en: '20 ÷ 4 = 5. 5 − 2 = 3. That is the right side, so the answer is right.',
        hi: '20 ÷ 4 = 5। 5 − 2 = 3। यही दायाँ पक्ष है, इसलिए उत्तर सही है।',
      },
      example: {
        en: 'If 20 laddoos are shared by 4 friends, each gets 5. If each friend then gives away 2, each has 3 left. The story matches.',
        hi: 'अगर 20 लड्डू 4 दोस्तों में बँटें, तो हर एक को 5 मिलेंगे। फिर हर दोस्त 2 दे दे, तो हर एक के पास 3 बचेंगे। कहानी मिल जाती है।',
      },
      qc: [
        {
          id: 'm7q1',
          q: { en: 'Check x = 12 in x/4 − 2 = 3. What do you find?', hi: 'x/4 − 2 = 3 में x = 12 जाँचो। क्या मिलता है?' },
          options: [
            { t: { en: '12/4 − 2 = 1, not 3, so 12 is wrong', hi: '12/4 − 2 = 1, 3 नहीं, इसलिए 12 गलत है' }, correct: true },
            { t: { en: '12 is right because it is bigger than 3', hi: '12 सही है क्योंकि यह 3 से बड़ा है' } },
            { t: { en: 'We cannot check it without the teacher', hi: 'टीचर के बिना नहीं जाँच सकते' }, mis: 'M_NO_CHECK' },
          ],
          explain: { en: '12 ÷ 4 = 3 and 3 − 2 = 1. The right side is 3, so 12 does not work.', hi: '12 ÷ 4 = 3 और 3 − 2 = 1। दायाँ पक्ष 3 है, इसलिए 12 सही नहीं।' },
        },
      ],
      practice: {
        id: 'm7pr',
        q: { en: 'Is y = 18 the answer to y/3 − 4 = 2?', hi: 'क्या y = 18, y/3 − 4 = 2 का उत्तर है?' },
        options: [
          { t: { en: 'Yes: 18 ÷ 3 = 6, and 6 − 4 = 2', hi: 'हाँ: 18 ÷ 3 = 6, और 6 − 4 = 2' }, correct: true },
          { t: { en: 'No: 18 − 4 = 14', hi: 'नहीं: 18 − 4 = 14' } },
          { t: { en: 'We cannot check it ourselves', hi: 'हम खुद नहीं जाँच सकते' }, mis: 'M_NO_CHECK' },
        ],
        explain: { en: 'Divide first, then subtract: 6 − 4 = 2. It matches.', hi: 'पहले भाग, फिर घटाना: 6 − 4 = 2। मिल गया।' },
      },
    },

    // ---------------- Example 3: a word problem
    {
      id: 'p8',
      n: 8,
      title: { en: 'Example 3 · Step 1: Turn the story into an equation', hi: 'उदाहरण 3 · स्टेप 1: कहानी को समीकरण में बदलो' },
      problem: P3,
      work: [{ en: 'Let x = marbles at first', hi: 'मान लो x = शुरू के कंचे' }, 'x + 7 = 19'],
      text: {
        en: 'First, choose a letter for the number we do not know: let x be the marbles Meena had at first. "Gave her 7 more" means + 7. "Now she has 19" means = 19. So the story becomes x + 7 = 19.',
        hi: 'पहले, जो संख्या नहीं पता उसके लिए एक अक्षर चुनो: मान लो x वे कंचे हैं जो मीना के पास शुरू में थे। "7 और दिए" का मतलब + 7। "अब 19 हैं" का मतलब = 19। तो कहानी बनती है x + 7 = 19।',
      },
      words: [
        { term: 'let x be', termHi: 'मान लो x है', meaning: { en: 'we use x as the name of the unknown number', hi: 'हम अनजान संख्या को x नाम देते हैं' } },
        { term: 'at first', termHi: 'शुरू में', meaning: { en: 'at the beginning, before anything changed', hi: 'शुरुआत में, कुछ बदलने से पहले' } },
      ],
      hint: {
        en: 'Ask: which number do I not know? Call it x. Then write the story in order: start with x, what happened to it, and what it became.',
        hi: 'खुद से पूछो: कौन-सी संख्या मुझे नहीं पता? उसे x कहो। फिर कहानी क्रम से लिखो: x से शुरू करो, उसके साथ क्या हुआ, और वह क्या बन गया।',
      },
      simple: {
        en: 'Unknown marbles = x. She got 7 more: x + 7. That equals 19. So x + 7 = 19.',
        hi: 'अनजान कंचे = x। उसे 7 और मिले: x + 7। वह 19 के बराबर है। तो x + 7 = 19।',
      },
      example: {
        en: 'You had some rupees, earned ₹10 more, and now have ₹50. As an equation: x + 10 = 50.',
        hi: 'तुम्हारे पास कुछ रुपये थे, तुमने ₹10 और कमाए, और अब ₹50 हैं। समीकरण में: x + 10 = 50।',
      },
      qc: [
        {
          id: 'm8q1',
          q: { en: 'Ravi had some books. He gave away 3 and now has 8. Which equation fits?', hi: 'रवि के पास कुछ किताबें थीं। उसने 3 दे दीं और अब 8 हैं। कौन-सा समीकरण सही है?' },
          options: [
            { t: { en: 'x − 3 = 8', hi: 'x − 3 = 8' }, correct: true },
            { t: { en: 'x + 3 = 8', hi: 'x + 3 = 8' }, mis: 'M_WORDS_SIGN' },
            { t: { en: '3x = 8', hi: '3x = 8' }, mis: 'M_WORDS_SIGN' },
          ],
          explain: { en: '"Gave away" means the books went down, so it is − 3.', hi: '"दे दीं" का मतलब किताबें कम हुईं, इसलिए − 3।' },
        },
      ],
      practice: {
        id: 'm8pr',
        q: { en: '"A number times 4 is 28." Which equation fits?', hi: '"किसी संख्या का 4 गुना 28 है।" कौन-सा समीकरण सही है?' },
        options: [
          { t: { en: '4x = 28', hi: '4x = 28' }, correct: true },
          { t: { en: 'x + 4 = 28', hi: 'x + 4 = 28' }, mis: 'M_WORDS_SIGN' },
          { t: { en: 'x − 4 = 28', hi: 'x − 4 = 28' }, mis: 'M_WORDS_SIGN' },
        ],
        explain: { en: '"Times 4" means multiply: 4x = 28.', hi: '"4 गुना" का मतलब गुणा: 4x = 28।' },
      },
    },
    {
      id: 'p9',
      n: 9,
      title: { en: 'Example 3 · Step 2: Solve it', hi: 'उदाहरण 3 · स्टेप 2: हल करो' },
      problem: P3,
      work: ['x + 7 = 19', 'x + 7 − 7 = 19 − 7', 'x = 12'],
      text: {
        en: 'Now it is just like Example 1. To undo + 7, take 7 away from both sides. Left side: x + 7 − 7 = x. Right side: 19 − 7 = 12. So x = 12.',
        hi: 'अब यह बिल्कुल उदाहरण 1 जैसा है। + 7 उलटने के लिए दोनों पक्षों से 7 घटाओ। बायाँ पक्ष: x + 7 − 7 = x। दायाँ पक्ष: 19 − 7 = 12। तो x = 12।',
      },
      words: [],
      hint: {
        en: 'x has + 7 with it. What takes away + 7? Do it to both sides.',
        hi: 'x के साथ + 7 है। + 7 को क्या हटाएगा? वही दोनों पक्षों में करो।',
      },
      simple: {
        en: 'Subtract 7 from both sides. 19 − 7 = 12, so x = 12.',
        hi: 'दोनों पक्षों से 7 घटाओ। 19 − 7 = 12, तो x = 12।',
      },
      example: {
        en: 'If Meena gives the 7 marbles back to her friend, she is left with what she had at first: 19 − 7 = 12.',
        hi: 'अगर मीना 7 कंचे सहेली को वापस दे दे, तो उसके पास उतने बचेंगे जितने शुरू में थे: 19 − 7 = 12।',
      },
      qc: [
        {
          id: 'm9q1',
          q: { en: 'x + 7 = 19. What is x?', hi: 'x + 7 = 19। x क्या है?' },
          options: [
            { t: { en: '12', hi: '12' }, correct: true },
            { t: { en: '26', hi: '26' }, mis: 'M_SIGN' },
            { t: { en: '7', hi: '7' } },
          ],
          explain: { en: 'Take 7 from both sides: x = 19 − 7 = 12.', hi: 'दोनों पक्षों से 7 घटाओ: x = 19 − 7 = 12।' },
        },
      ],
      practice: {
        id: 'm9pr',
        q: { en: 'x − 3 = 8. What is x?', hi: 'x − 3 = 8। x क्या है?' },
        options: [
          { t: { en: '11', hi: '11' }, correct: true },
          { t: { en: '5', hi: '5' }, mis: 'M_SIGN' },
          { t: { en: '8', hi: '8' }, mis: 'M_ONE_SIDE' },
        ],
        explain: { en: 'Add 3 to both sides: x = 8 + 3 = 11.', hi: 'दोनों पक्षों में 3 जोड़ो: x = 8 + 3 = 11।' },
      },
    },
    {
      id: 'p10',
      n: 10,
      title: { en: 'Example 3 · Step 3: Check, and answer in words', hi: 'उदाहरण 3 · स्टेप 3: जाँचो, और शब्दों में उत्तर दो' },
      problem: P3,
      work: ['x = 12', '12 + 7 = 19 ✓', { en: 'Meena had 12 marbles at first.', hi: 'शुरू में मीना के पास 12 कंचे थे।' }],
      text: {
        en: 'Check with the story: if Meena had 12 and got 7 more, she has 12 + 7 = 19. That matches! Finally, answer the question in words: "Meena had 12 marbles at first." In a word problem the answer is a sentence, not just x = 12.',
        hi: 'कहानी से जाँचो: अगर मीना के पास 12 थे और 7 और मिले, तो 12 + 7 = 19 हुए। मिल गया! आखिर में, सवाल का उत्तर शब्दों में दो: "शुरू में मीना के पास 12 कंचे थे।" शब्द-सवाल में उत्तर एक वाक्य होता है, सिर्फ़ x = 12 नहीं।',
      },
      words: [{ term: 'word problem', termHi: 'शब्द-सवाल', meaning: { en: 'a maths question told as a short story', hi: 'छोटी कहानी के रूप में पूछा गया गणित का सवाल' } }],
      hint: {
        en: 'Read the question again. What did it ask about: x, or marbles?',
        hi: 'सवाल फिर से पढ़ो। उसने किसके बारे में पूछा था: x के, या कंचों के?',
      },
      simple: {
        en: '12 + 7 = 19, so 12 is right. Say the answer about marbles: Meena had 12 marbles at first.',
        hi: '12 + 7 = 19, इसलिए 12 सही है। उत्तर कंचों के बारे में बोलो: शुरू में मीना के पास 12 कंचे थे।',
      },
      example: {
        en: 'If someone asks "How many rotis did you eat?", you say "I ate 3 rotis", not just "3" or "x = 3".',
        hi: 'अगर कोई पूछे "तुमने कितनी रोटियाँ खाईं?", तो तुम कहते हो "मैंने 3 रोटियाँ खाईं", सिर्फ़ "3" या "x = 3" नहीं।',
      },
      qc: [
        {
          id: 'm10q1',
          q: { en: 'Why do we write the answer as a sentence?', hi: 'हम उत्तर वाक्य में क्यों लिखते हैं?' },
          options: [
            { t: { en: 'The question asked about marbles, not about x', hi: 'सवाल कंचों के बारे में था, x के बारे में नहीं' }, correct: true },
            { t: { en: 'Because x = 12 is wrong', hi: 'क्योंकि x = 12 गलत है' } },
            { t: { en: 'To make the answer longer', hi: 'उत्तर लंबा करने के लिए' } },
          ],
          explain: { en: 'x was only our name for the number. The real answer is about Meena’s marbles.', hi: 'x तो बस उस संख्या का नाम था। असली उत्तर मीना के कंचों के बारे में है।' },
        },
      ],
      practice: {
        id: 'm10pr',
        q: { en: 'Ravi had some books, gave away 3, and now has 8. What is the full answer?', hi: 'रवि के पास कुछ किताबें थीं, उसने 3 दे दीं, और अब 8 हैं। पूरा उत्तर क्या है?' },
        options: [
          { t: { en: 'Ravi had 11 books at first.', hi: 'शुरू में रवि के पास 11 किताबें थीं।' }, correct: true },
          { t: { en: 'Ravi had 5 books at first.', hi: 'शुरू में रवि के पास 5 किताबें थीं।' }, mis: 'M_SIGN' },
          { t: { en: 'x = 3', hi: 'x = 3' } },
        ],
        explain: { en: 'x − 3 = 8, so x = 11. Check: 11 − 3 = 8.', hi: 'x − 3 = 8, तो x = 11। जाँच: 11 − 3 = 8।' },
      },
    },
  ],
};
