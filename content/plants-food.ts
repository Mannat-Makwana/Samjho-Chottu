import type { Chapter } from '../src/types.js';

// Grade 7 Science: "How plants make their food". Our own text, aligned to the NCERT syllabus.
// AI-drafted, English + Hindi. Every help item starts as "draft" until a teacher approves it
// in the review queue (Teacher → Review). Edit the text here, or override it from the review queue.

export const chapter: Chapter = {
  id: 'plants-food',
  subject: 'Science',
  grade: 7,
  title: { en: 'How Plants Make Their Food', hi: 'पौधे अपना भोजन कैसे बनाते हैं' },
  misconceptions: {
    M_SOIL: {
      label: 'Thinks plants get food from the soil',
      fix: {
        en: 'Many people think this! The soil gives the plant only water and minerals. The plant makes its own food (glucose) in its green leaves.',
        hi: 'बहुत लोग ऐसा सोचते हैं! मिट्टी पौधे को सिर्फ़ पानी और खनिज देती है। पौधा अपना भोजन (ग्लूकोज़) अपनी हरी पत्तियों में खुद बनाता है।',
      },
    },
    M_CO2_OUT: {
      label: 'Mixes up gases: thinks plants take in oxygen to make food',
      fix: {
        en: 'This is easy to mix up! To make food, a leaf takes IN carbon dioxide and gives OUT oxygen.',
        hi: 'इसमें गड़बड़ होना आसान है! भोजन बनाने के लिए पत्ती कार्बन डाइऑक्साइड अंदर लेती है और ऑक्सीजन बाहर छोड़ती है।',
      },
    },
    M_SUN_FOOD: {
      label: 'Thinks sunlight itself is the food',
      fix: {
        en: 'Close! Sunlight is not the food. It gives the energy the leaf uses to make food, like electricity runs a mixer but is not the chutney.',
        hi: 'करीब हो! धूप खुद भोजन नहीं है। यह वह ऊर्जा देती है जिससे पत्ती भोजन बनाती है, जैसे बिजली मिक्सर चलाती है पर चटनी नहीं होती।',
      },
    },
    M_WATER_FOOD: {
      label: 'Thinks water is the plant’s food',
      fix: {
        en: 'Water is needed, but it is a raw material, not the food. The leaf joins water with carbon dioxide to make glucose.',
        hi: 'पानी ज़रूरी है, पर वह कच्चा माल है, भोजन नहीं। पत्ती पानी और कार्बन डाइऑक्साइड को जोड़कर ग्लूकोज़ बनाती है।',
      },
    },
    M_ANIMALS_MAKE: {
      label: 'Thinks animals can make their own food',
      fix: {
        en: 'Animals cannot make their own food. Only green plants can. Animals eat plants, or eat animals that ate plants.',
        hi: 'जानवर अपना भोजन खुद नहीं बना सकते। यह सिर्फ़ हरे पौधे कर सकते हैं। जानवर पौधे खाते हैं, या उन जानवरों को खाते हैं जिन्होंने पौधे खाए।',
      },
    },
    M_NONGREEN: {
      label: 'Thinks only green leaves can make food',
      fix: {
        en: 'Red leaves have chlorophyll too. The red colour just hides the green, so they can still make food.',
        hi: 'लाल पत्तियों में भी क्लोरोफिल होता है। लाल रंग बस हरे रंग को छिपा देता है, इसलिए वे भी भोजन बना सकती हैं।',
      },
    },
    M_KITCHEN: {
      label: 'Confuses cooking with making food',
      fix: {
        en: 'Cooking only changes food that already exists. Making food from air, water and sunlight is something only plants can do.',
        hi: 'खाना पकाना पहले से मौजूद भोजन को बदलता है। हवा, पानी और धूप से भोजन बनाना सिर्फ़ पौधे कर सकते हैं।',
      },
    },
    M_ROOTS_FOOD: {
      label: 'Thinks roots make the food',
      fix: {
        en: 'Roots take in water and minerals. The food is made in the green parts of the plant, mostly the leaves.',
        hi: 'जड़ें पानी और खनिज लेती हैं। भोजन पौधे के हरे भागों में बनता है, ज़्यादातर पत्तियों में।',
      },
    },
    M_PRODUCTS: {
      label: 'Swaps the inputs and outputs of photosynthesis',
      fix: {
        en: 'Glucose and oxygen are what photosynthesis MAKES. What goes IN is carbon dioxide and water.',
        hi: 'ग्लूकोज़ और ऑक्सीजन प्रकाश संश्लेषण से बनते हैं। अंदर जाने वाले कच्चे माल कार्बन डाइऑक्साइड और पानी हैं।',
      },
    },
    M_PLANTS_NO_FOOD: {
      label: 'Thinks plants do not need food',
      fix: {
        en: 'Plants need food too! The difference is that they make it themselves.',
        hi: 'पौधों को भी भोजन चाहिए! फ़र्क बस इतना है कि वे इसे खुद बनाते हैं।',
      },
    },
  },
  mistakes: [
    {
      id: 's1',
      after: 'p3',
      title: { en: 'Riya’s notes: what a plant needs', hi: 'रिया के नोट्स: पौधे को क्या चाहिए' },
      lines: [
        { en: 'Plants make their own food. They are autotrophs.', hi: 'पौधे अपना भोजन खुद बनाते हैं। वे स्वपोषी हैं।' },
        { en: 'The roots take in water and minerals from the soil.', hi: 'जड़ें मिट्टी से पानी और खनिज लेती हैं।' },
        { en: 'So the soil gives the plant its ready-made food.', hi: 'इसलिए मिट्टी पौधे को बना-बनाया भोजन देती है।' },
        { en: 'Thin tubes in the stem carry the water up to the leaves.', hi: 'तने की पतली नलियाँ पानी को ऊपर पत्तियों तक ले जाती हैं।' },
      ],
      wrong: 2,
      fixed: { en: 'The soil gives only water and minerals. The plant makes its food itself.', hi: 'मिट्टी सिर्फ़ पानी और खनिज देती है। भोजन पौधा खुद बनाता है।' },
      mis: 'M_SOIL',
      explain: {
        en: 'Line 3 is wrong. Water and minerals are raw materials, like flour for roti. The food itself is made in the leaves.',
        hi: 'पंक्ति 3 गलत है। पानी और खनिज कच्चा माल हैं, जैसे रोटी के लिए आटा। भोजन तो पत्तियों में बनता है।',
      },
    },
    {
      id: 's2',
      after: 'p6',
      title: { en: 'Arjun explains photosynthesis', hi: 'अर्जुन प्रकाश संश्लेषण समझाता है' },
      lines: [
        { en: 'Leaves have a green pigment, chlorophyll, that catches sunlight.', hi: 'पत्तियों में एक हरा पदार्थ, क्लोरोफिल, होता है जो धूप पकड़ता है।' },
        { en: 'Tiny pores called stomata let air in and out of the leaf.', hi: 'स्टोमेटा नाम के छोटे छिद्र हवा को पत्ती के अंदर-बाहर जाने देते हैं।' },
        { en: 'To make food, the leaf takes in oxygen from the air.', hi: 'भोजन बनाने के लिए पत्ती हवा से ऑक्सीजन लेती है।' },
        { en: 'Using sunlight, the leaf joins water and carbon dioxide to make glucose.', hi: 'धूप की मदद से पत्ती पानी और कार्बन डाइऑक्साइड को जोड़कर ग्लूकोज़ बनाती है।' },
        { en: 'Oxygen is given out into the air.', hi: 'ऑक्सीजन हवा में छोड़ दी जाती है।' },
      ],
      wrong: 2,
      fixed: { en: 'To make food, the leaf takes in carbon dioxide from the air.', hi: 'भोजन बनाने के लिए पत्ती हवा से कार्बन डाइऑक्साइड लेती है।' },
      mis: 'M_CO2_OUT',
      explain: {
        en: 'Line 3 is wrong. Arjun even says it himself in line 4: the leaf uses carbon dioxide. Oxygen is what comes out.',
        hi: 'पंक्ति 3 गलत है। अर्जुन खुद पंक्ति 4 में कहता है: पत्ती कार्बन डाइऑक्साइड इस्तेमाल करती है। ऑक्सीजन तो बाहर निकलती है।',
      },
    },
    {
      id: 's3',
      after: 'p10',
      title: { en: 'Meena’s chapter summary', hi: 'मीना का अध्याय-सार' },
      lines: [
        { en: 'Plants make glucose in their leaves and store the extra as starch.', hi: 'पौधे पत्तियों में ग्लूकोज़ बनाते हैं और बचा हुआ मंड के रूप में जमा करते हैं।' },
        { en: 'Leaves that are not green, like red ones, cannot make any food.', hi: 'जो पत्तियाँ हरी नहीं हैं, जैसे लाल पत्तियाँ, वे बिल्कुल भोजन नहीं बना सकतीं।' },
        { en: 'Animals eat plants, or eat animals that ate plants.', hi: 'जानवर पौधे खाते हैं, या उन जानवरों को खाते हैं जिन्होंने पौधे खाए।' },
        { en: 'So the food on your plate began as sunlight caught by a green plant.', hi: 'इसलिए तुम्हारी थाली का भोजन हरे पौधे द्वारा पकड़ी गई धूप से शुरू हुआ।' },
      ],
      wrong: 1,
      fixed: { en: 'Red or purple leaves also have chlorophyll, hidden by other colours, so they make food too.', hi: 'लाल या बैंगनी पत्तियों में भी क्लोरोफिल होता है, जो दूसरे रंगों से छिप जाता है, इसलिए वे भी भोजन बनाती हैं।' },
      mis: 'M_NONGREEN',
      explain: {
        en: 'Line 2 is wrong. Lal saag and croton have chlorophyll too; red colour just hides the green.',
        hi: 'पंक्ति 2 गलत है। लाल साग और क्रोटन में भी क्लोरोफिल होता है; लाल रंग बस हरे को छिपा देता है।',
      },
    },
  ],
  paras: [
    {
      id: 'p1',
      n: 1,
      title: { en: 'Why do we need food?', hi: 'हमें भोजन क्यों चाहिए?' },
      text: {
        en: 'Every living thing needs food. Food gives us energy to work and play, and it helps our bodies grow and heal. We get our food from plants, like rice, wheat and dal, or from animals that ate plants. But have you ever wondered where a plant gets its food? A mango tree does not go to the market, and it does not eat anything with a mouth.',
        hi: 'हर सजीव को भोजन की ज़रूरत होती है। भोजन हमें काम करने और खेलने की ऊर्जा देता है, और शरीर को बढ़ने और ठीक होने में मदद करता है। हम अपना भोजन पौधों से लेते हैं, जैसे चावल, गेहूँ और दाल, या उन जानवरों से जिन्होंने पौधे खाए। पर क्या तुमने कभी सोचा है कि पौधे को भोजन कहाँ से मिलता है? आम का पेड़ बाज़ार नहीं जाता, और न ही मुँह से कुछ खाता है।',
      },
      words: [
        { term: 'energy', termHi: 'ऊर्जा', meaning: { en: 'the power to do work or move', hi: 'काम करने या चलने-फिरने की शक्ति' } },
        { term: 'heal', termHi: 'ठीक होना', meaning: { en: 'to become healthy again after a cut or illness', hi: 'चोट या बीमारी के बाद फिर से स्वस्थ होना' } },
      ],
      hint: {
        en: 'Think about what food does for YOU. Then ask: does a plant need the same things?',
        hi: 'सोचो कि भोजन तुम्हारे लिए क्या करता है। फिर पूछो: क्या पौधे को भी यही चाहिए?',
      },
      simple: {
        en: 'All living things need food. Food gives energy and helps the body grow. Plants need food too, but they do not eat like us.',
        hi: 'सभी सजीवों को भोजन चाहिए। भोजन ऊर्जा देता है और शरीर को बढ़ाता है। पौधों को भी भोजन चाहिए, पर वे हमारी तरह नहीं खाते।',
      },
      example: {
        en: 'When you skip lunch, you feel tired by evening. Your body is running low on energy. A plant also needs energy, to grow new leaves, flowers and fruits.',
        hi: 'जब तुम दोपहर का खाना नहीं खाते, तो शाम तक थक जाते हो। शरीर में ऊर्जा कम हो जाती है। पौधे को भी नई पत्तियाँ, फूल और फल उगाने के लिए ऊर्जा चाहिए।',
      },
      qc: [
        {
          id: 'p1q1',
          q: { en: 'Why do living things need food?', hi: 'सजीवों को भोजन क्यों चाहिए?' },
          options: [
            { t: { en: 'For energy, growth and healing', hi: 'ऊर्जा, बढ़ने और ठीक होने के लिए' }, correct: true },
            { t: { en: 'Only so they do not feel hungry', hi: 'सिर्फ़ इसलिए कि भूख न लगे' } },
            { t: { en: 'Only animals need food, plants do not', hi: 'सिर्फ़ जानवरों को भोजन चाहिए, पौधों को नहीं' }, mis: 'M_PLANTS_NO_FOOD' },
          ],
          explain: {
            en: 'Food gives energy and helps every living thing grow and heal, and that includes plants.',
            hi: 'भोजन हर सजीव को ऊर्जा देता है और बढ़ने व ठीक होने में मदद करता है, पौधों को भी।',
          },
        },
      ],
      practice: {
        id: 'p1pr',
        q: { en: 'Which of these does NOT need food?', hi: 'इनमें से किसे भोजन की ज़रूरत नहीं है?' },
        options: [
          { t: { en: 'A mango tree', hi: 'आम का पेड़' }, mis: 'M_PLANTS_NO_FOOD' },
          { t: { en: 'A goat', hi: 'बकरी' } },
          { t: { en: 'A stone', hi: 'पत्थर' }, correct: true },
        ],
        explain: { en: 'A stone is not alive, so it does not need food. Trees and goats are alive.', hi: 'पत्थर सजीव नहीं है, इसलिए उसे भोजन नहीं चाहिए। पेड़ और बकरी सजीव हैं।' },
      },
    },
    {
      id: 'p2',
      n: 2,
      title: { en: 'Plants are self-feeders', hi: 'पौधे स्वपोषी हैं' },
      text: {
        en: 'Plants are special. They make their own food inside their bodies. Living things that make their own food are called autotrophs (auto = self, troph = food). Animals and humans cannot make their own food. They depend on plants, directly or indirectly, so they are called heterotrophs (hetero = other). A cow eating grass and a lion eating a deer are both heterotrophs.',
        hi: 'पौधे खास होते हैं। वे अपना भोजन अपने शरीर के अंदर खुद बनाते हैं। जो सजीव अपना भोजन खुद बनाते हैं, उन्हें स्वपोषी कहते हैं (स्व = खुद)। जानवर और मनुष्य अपना भोजन खुद नहीं बना सकते। वे सीधे या घुमा-फिराकर पौधों पर निर्भर रहते हैं, इसलिए उन्हें परपोषी कहते हैं (पर = दूसरा)। घास खाती गाय और हिरण खाता शेर, दोनों परपोषी हैं।',
      },
      words: [
        { term: 'autotroph', termHi: 'स्वपोषी', meaning: { en: 'a living thing that makes its own food', hi: 'जो सजीव अपना भोजन खुद बनाता है' } },
        { term: 'heterotroph', termHi: 'परपोषी', meaning: { en: 'a living thing that gets food from others', hi: 'जो सजीव दूसरों से भोजन लेता है' } },
        { term: 'depend', termHi: 'निर्भर रहना', meaning: { en: 'to need someone or something', hi: 'किसी पर आश्रित होना' } },
      ],
      hint: {
        en: '"Auto" means self. Who can make food by itself: the grass, or the cow?',
        hi: '"स्व" का मतलब है खुद। कौन खुद भोजन बना सकता है: घास या गाय?',
      },
      simple: {
        en: 'Plants make their own food. They are autotrophs. Animals and people must eat other living things. They are heterotrophs.',
        hi: 'पौधे अपना भोजन खुद बनाते हैं। वे स्वपोषी हैं। जानवरों और लोगों को दूसरे सजीव खाने पड़ते हैं। वे परपोषी हैं।',
      },
      example: {
        en: 'Think of a family farm. The field grows the wheat by itself. The family cannot grow wheat inside their bodies, so they eat what the field grows. The field is like an autotroph, and the family is like heterotrophs.',
        hi: 'एक खेत के बारे में सोचो। खेत में गेहूँ अपने आप उगता है। परिवार अपने शरीर में गेहूँ नहीं उगा सकता, इसलिए वे खेत का उगाया खाते हैं। खेत स्वपोषी जैसा है, और परिवार परपोषी जैसा।',
      },
      qc: [
        {
          id: 'p2q1',
          q: { en: 'A lion eats a deer. The deer ate grass. Which one is the autotroph?', hi: 'शेर हिरण खाता है। हिरण ने घास खाई। इनमें स्वपोषी कौन है?' },
          options: [
            { t: { en: 'The grass', hi: 'घास' }, correct: true },
            { t: { en: 'The lion', hi: 'शेर' } },
            { t: { en: 'All three of them', hi: 'तीनों' }, mis: 'M_ANIMALS_MAKE' },
          ],
          explain: { en: 'Only the grass makes its own food. The deer and the lion eat other living things.', hi: 'सिर्फ़ घास अपना भोजन खुद बनाती है। हिरण और शेर दूसरे सजीवों को खाते हैं।' },
        },
      ],
      practice: {
        id: 'p2pr',
        q: { en: 'Humans are heterotrophs because…', hi: 'मनुष्य परपोषी हैं क्योंकि…' },
        options: [
          { t: { en: 'they cannot make their own food', hi: 'वे अपना भोजन खुद नहीं बना सकते' }, correct: true },
          { t: { en: 'they make food in their kitchens', hi: 'वे रसोई में खाना बनाते हैं' }, mis: 'M_KITCHEN' },
          { t: { en: 'they only eat plants', hi: 'वे सिर्फ़ पौधे खाते हैं' } },
        ],
        explain: { en: 'Cooking changes food that already came from plants or animals. Humans cannot make food from air and sunlight.', hi: 'खाना पकाना पौधों या जानवरों से मिले भोजन को बदलता है। मनुष्य हवा और धूप से भोजन नहीं बना सकते।' },
      },
    },
    {
      id: 'p3',
      n: 3,
      title: { en: 'Raw materials from the soil', hi: 'मिट्टी से कच्चा माल' },
      text: {
        en: 'To make food, a plant needs some raw materials, just like a cook needs flour and water to make roti. The roots take in water and minerals from the soil. Thin tubes inside the stem carry this water up to the leaves, like pipes carrying water to the tank on the roof. Remember: the soil gives water and minerals, not ready-made food.',
        hi: 'भोजन बनाने के लिए पौधे को कुछ कच्चे माल की ज़रूरत होती है, जैसे रोटी बनाने के लिए आटा और पानी चाहिए। जड़ें मिट्टी से पानी और खनिज लेती हैं। तने के अंदर की पतली नलियाँ इस पानी को ऊपर पत्तियों तक ले जाती हैं, जैसे पाइप पानी को छत की टंकी तक पहुँचाते हैं। याद रखो: मिट्टी पानी और खनिज देती है, बना-बनाया भोजन नहीं।',
      },
      words: [
        { term: 'raw materials', termHi: 'कच्चा माल', meaning: { en: 'things used to make something else', hi: 'वे चीज़ें जिनसे कुछ और बनाया जाता है' } },
        { term: 'minerals', termHi: 'खनिज', meaning: { en: 'tiny useful substances found in soil', hi: 'मिट्टी में मिलने वाले छोटे उपयोगी पदार्थ' } },
      ],
      hint: {
        en: 'Roti needs flour and water. What does the plant collect from the soil to start making its food?',
        hi: 'रोटी के लिए आटा और पानी चाहिए। भोजन बनाना शुरू करने के लिए पौधा मिट्टी से क्या लेता है?',
      },
      simple: {
        en: 'Roots drink water and minerals from the soil. The stem carries them up to the leaves. The soil does not give food.',
        hi: 'जड़ें मिट्टी से पानी और खनिज लेती हैं। तना उन्हें ऊपर पत्तियों तक पहुँचाता है। मिट्टी भोजन नहीं देती।',
      },
      example: {
        en: 'Put a white flower or a celery stalk in a glass of coloured water. After a few hours, the colour reaches the top. That shows the stem’s tubes carrying water upward.',
        hi: 'एक सफ़ेद फूल की डंडी को रंगीन पानी के गिलास में रखो। कुछ घंटों बाद रंग ऊपर तक पहुँच जाता है। इससे पता चलता है कि तने की नलियाँ पानी ऊपर ले जाती हैं।',
      },
      qc: [
        {
          id: 'p3q1',
          q: { en: 'What does a plant take from the soil?', hi: 'पौधा मिट्टी से क्या लेता है?' },
          options: [
            { t: { en: 'Water and minerals', hi: 'पानी और खनिज' }, correct: true },
            { t: { en: 'Ready-made food', hi: 'बना-बनाया भोजन' }, mis: 'M_SOIL' },
            { t: { en: 'Sunlight', hi: 'धूप' } },
          ],
          explain: { en: 'Roots take in water and minerals. The food is made later, in the leaves.', hi: 'जड़ें पानी और खनिज लेती हैं। भोजन बाद में पत्तियों में बनता है।' },
        },
      ],
      practice: {
        id: 'p3pr',
        q: { en: 'Which part carries water from the roots to the leaves?', hi: 'कौन-सा भाग पानी को जड़ों से पत्तियों तक ले जाता है?' },
        options: [
          { t: { en: 'Thin tubes inside the stem', hi: 'तने के अंदर की पतली नलियाँ' }, correct: true },
          { t: { en: 'The flowers', hi: 'फूल' } },
          { t: { en: 'The roots make food and send it up', hi: 'जड़ें भोजन बनाकर ऊपर भेजती हैं' }, mis: 'M_ROOTS_FOOD' },
        ],
        explain: { en: 'The stem has tubes, like pipes, that carry water up to the leaves.', hi: 'तने में पाइप जैसी नलियाँ होती हैं जो पानी ऊपर पत्तियों तक ले जाती हैं।' },
      },
    },
    {
      id: 'p4',
      n: 4,
      title: { en: 'Leaves breathe in carbon dioxide', hi: 'पत्तियाँ कार्बन डाइऑक्साइड लेती हैं' },
      text: {
        en: 'The leaves are the food factories of a plant. Look closely at the underside of a leaf with a magnifying glass. It has tiny holes called stomata (one hole is called a stoma). Air enters the leaf through these holes. From the air, the leaf takes in a gas called carbon dioxide. This is the second raw material for making food.',
        hi: 'पत्तियाँ पौधे की भोजन बनाने वाली फ़ैक्टरी हैं। किसी पत्ती के नीचे वाले हिस्से को आवर्धक लेंस से ध्यान से देखो। उसमें बहुत छोटे-छोटे छेद होते हैं जिन्हें रंध्र कहते हैं। हवा इन छेदों से पत्ती के अंदर जाती है। हवा में से पत्ती कार्बन डाइऑक्साइड नाम की गैस लेती है। यह भोजन बनाने का दूसरा कच्चा माल है।',
      },
      words: [
        { term: 'stomata', termHi: 'रंध्र', meaning: { en: 'tiny holes on a leaf that let air in and out', hi: 'पत्ती पर छोटे छेद जिनसे हवा अंदर-बाहर जाती है' } },
        { term: 'carbon dioxide', termHi: 'कार्बन डाइऑक्साइड', meaning: { en: 'a gas in the air; we breathe it out', hi: 'हवा में मौजूद एक गैस; हम इसे साँस में बाहर छोड़ते हैं' } },
        { term: 'magnifying glass', termHi: 'आवर्धक लेंस', meaning: { en: 'a glass that makes small things look big', hi: 'एक काँच जिससे छोटी चीज़ें बड़ी दिखती हैं' } },
      ],
      hint: {
        en: 'The factory needs two raw materials. Water comes from the roots. The other one comes from the air, through tiny holes.',
        hi: 'फ़ैक्टरी को दो कच्चे माल चाहिए। पानी जड़ों से आता है। दूसरा हवा से, छोटे छेदों के रास्ते आता है।',
      },
      simple: {
        en: 'Leaves have tiny holes called stomata. Air goes in through them. The leaf takes carbon dioxide gas from that air.',
        hi: 'पत्तियों में छोटे छेद होते हैं जिन्हें रंध्र कहते हैं। हवा इनसे अंदर जाती है। पत्ती उस हवा से कार्बन डाइऑक्साइड गैस लेती है।',
      },
      example: {
        en: 'When you breathe out onto a mirror, the air from your mouth has carbon dioxide in it. A leaf near you can take in that same gas through its stomata and use it to make food.',
        hi: 'जब तुम शीशे पर साँस छोड़ते हो, उस हवा में कार्बन डाइऑक्साइड होती है। पास की पत्ती वही गैस अपने रंध्रों से ले सकती है और उससे भोजन बना सकती है।',
      },
      qc: [
        {
          id: 'p4q1',
          q: { en: 'Which gas does a leaf take in through its stomata to make food?', hi: 'भोजन बनाने के लिए पत्ती रंध्रों से कौन-सी गैस लेती है?' },
          options: [
            { t: { en: 'Carbon dioxide', hi: 'कार्बन डाइऑक्साइड' }, correct: true },
            { t: { en: 'Oxygen', hi: 'ऑक्सीजन' }, mis: 'M_CO2_OUT' },
            { t: { en: 'No gas, leaves only need water', hi: 'कोई गैस नहीं, पत्तियों को बस पानी चाहिए' }, mis: 'M_WATER_FOOD' },
          ],
          explain: { en: 'To make food, the leaf takes in carbon dioxide from the air.', hi: 'भोजन बनाने के लिए पत्ती हवा से कार्बन डाइऑक्साइड लेती है।' },
        },
      ],
      practice: {
        id: 'p4pr',
        q: { en: 'Where are stomata mostly found?', hi: 'रंध्र ज़्यादातर कहाँ होते हैं?' },
        options: [
          { t: { en: 'On the underside of leaves', hi: 'पत्तियों के नीचे वाले हिस्से पर' }, correct: true },
          { t: { en: 'Inside the roots', hi: 'जड़ों के अंदर' } },
          { t: { en: 'In the soil', hi: 'मिट्टी में' } },
        ],
        explain: { en: 'Most stomata are on the underside of leaves.', hi: 'ज़्यादातर रंध्र पत्तियों के नीचे वाले हिस्से पर होते हैं।' },
      },
    },
    {
      id: 'p5',
      n: 5,
      title: { en: 'Chlorophyll catches sunlight', hi: 'क्लोरोफिल धूप पकड़ता है' },
      text: {
        en: 'Leaves look green because they contain a green substance called chlorophyll. Chlorophyll has a special job: it catches the energy of sunlight. A solar panel on a roof catches sunlight to make electricity. In the same way, chlorophyll catches sunlight so that the leaf can use its energy to make food. Without sunlight, the factory cannot run.',
        hi: 'पत्तियाँ हरी दिखती हैं क्योंकि उनमें क्लोरोफिल (पर्णहरित) नाम का एक हरा पदार्थ होता है। क्लोरोफिल का एक खास काम है: यह सूरज की रोशनी की ऊर्जा को पकड़ता है। छत पर लगा सोलर पैनल धूप पकड़कर बिजली बनाता है। उसी तरह क्लोरोफिल धूप पकड़ता है, ताकि पत्ती उस ऊर्जा से भोजन बना सके। धूप के बिना यह फ़ैक्टरी नहीं चल सकती।',
      },
      words: [
        { term: 'chlorophyll', termHi: 'क्लोरोफिल (पर्णहरित)', meaning: { en: 'the green substance in leaves that catches sunlight', hi: 'पत्तियों का हरा पदार्थ जो धूप पकड़ता है' } },
        { term: 'substance', termHi: 'पदार्थ', meaning: { en: 'a kind of material or stuff', hi: 'कोई चीज़ या सामग्री' } },
      ],
      hint: {
        en: 'Think of a solar panel. What does it catch? Chlorophyll does the same job for the leaf.',
        hi: 'सोलर पैनल के बारे में सोचो। वह क्या पकड़ता है? क्लोरोफिल पत्ती के लिए यही काम करता है।',
      },
      simple: {
        en: 'The green colour in leaves is chlorophyll. It catches sunlight. The leaf uses that energy to make food.',
        hi: 'पत्तियों का हरा रंग क्लोरोफिल है। यह धूप पकड़ता है। पत्ती उस ऊर्जा से भोजन बनाती है।',
      },
      example: {
        en: 'If you leave a brick on grass for a week, the grass under it turns yellow. No sunlight reached it, so it could not make food and lost its green.',
        hi: 'अगर घास पर एक हफ़्ते के लिए ईंट रख दो, तो उसके नीचे की घास पीली पड़ जाती है। वहाँ धूप नहीं पहुँची, इसलिए वह भोजन नहीं बना सकी और उसका हरापन चला गया।',
      },
      qc: [
        {
          id: 'p5q1',
          q: { en: 'What is the job of chlorophyll?', hi: 'क्लोरोफिल का काम क्या है?' },
          options: [
            { t: { en: 'To catch the energy of sunlight', hi: 'धूप की ऊर्जा पकड़ना' }, correct: true },
            { t: { en: 'To pull food out of the soil', hi: 'मिट्टी से भोजन खींचना' }, mis: 'M_SOIL' },
            { t: { en: 'To turn sunlight straight into the plant’s food', hi: 'धूप को सीधे पौधे का भोजन बना देना' }, mis: 'M_SUN_FOOD' },
          ],
          explain: { en: 'Chlorophyll catches the energy of sunlight. The leaf then uses that energy to make food.', hi: 'क्लोरोफिल धूप की ऊर्जा पकड़ता है। फिर पत्ती उस ऊर्जा से भोजन बनाती है।' },
        },
      ],
      practice: {
        id: 'p5pr',
        q: { en: 'A plant is kept in a dark room for many days. What happens?', hi: 'एक पौधे को कई दिनों तक अँधेरे कमरे में रखा गया। क्या होगा?' },
        options: [
          { t: { en: 'It cannot make food and becomes weak', hi: 'वह भोजन नहीं बना पाएगा और कमज़ोर हो जाएगा' }, correct: true },
          { t: { en: 'Nothing changes', hi: 'कुछ नहीं बदलेगा' } },
          { t: { en: 'It takes food from the soil instead', hi: 'वह मिट्टी से भोजन ले लेगा' }, mis: 'M_SOIL' },
        ],
        explain: { en: 'Without sunlight, chlorophyll has no energy to catch, so the plant cannot make food.', hi: 'धूप के बिना क्लोरोफिल को पकड़ने के लिए ऊर्जा नहीं मिलती, इसलिए पौधा भोजन नहीं बना पाता।' },
      },
    },
    {
      id: 'p6',
      n: 6,
      title: { en: 'Photosynthesis', hi: 'प्रकाश संश्लेषण' },
      text: {
        en: 'Now the factory is ready. Inside the leaf, chlorophyll uses the energy of sunlight to join carbon dioxide and water. This makes a simple sugar called glucose, which is the plant’s food. Oxygen is made at the same time. This whole process is called photosynthesis (photo = light, synthesis = putting together). We write it like this: carbon dioxide + water → (sunlight, chlorophyll) → glucose + oxygen.',
        hi: 'अब फ़ैक्टरी तैयार है। पत्ती के अंदर क्लोरोफिल सूरज की रोशनी की ऊर्जा से कार्बन डाइऑक्साइड और पानी को जोड़ता है। इससे ग्लूकोज़ नाम की एक सरल शक्कर बनती है, जो पौधे का भोजन है। साथ ही ऑक्सीजन भी बनती है। इस पूरी क्रिया को प्रकाश संश्लेषण कहते हैं (प्रकाश = रोशनी, संश्लेषण = जोड़कर बनाना)। इसे ऐसे लिखते हैं: कार्बन डाइऑक्साइड + पानी → (धूप, क्लोरोफिल) → ग्लूकोज़ + ऑक्सीजन।',
      },
      words: [
        { term: 'glucose', termHi: 'ग्लूकोज़', meaning: { en: 'a simple sugar; the food a plant makes', hi: 'एक सरल शक्कर; पौधे का बनाया भोजन' } },
        { term: 'photosynthesis', termHi: 'प्रकाश संश्लेषण', meaning: { en: 'making food using light', hi: 'रोशनी की मदद से भोजन बनाना' } },
        { term: 'process', termHi: 'क्रिया', meaning: { en: 'a set of steps that happen one after another', hi: 'एक के बाद एक होने वाले कदम' } },
      ],
      hint: {
        en: 'Two things go IN (one from the roots, one from the air). Two things come OUT (one is food, one is a gas).',
        hi: 'दो चीज़ें अंदर जाती हैं (एक जड़ों से, एक हवा से)। दो चीज़ें बाहर आती हैं (एक भोजन, एक गैस)।',
      },
      simple: {
        en: 'Water (from roots) + carbon dioxide (from air) go in. Sunlight gives energy. Out come glucose (food) and oxygen.',
        hi: 'पानी (जड़ों से) + कार्बन डाइऑक्साइड (हवा से) अंदर जाते हैं। धूप ऊर्जा देती है। बाहर आते हैं ग्लूकोज़ (भोजन) और ऑक्सीजन।',
      },
      example: {
        en: 'Think of making tea on a stove. Water and tea leaves go in, the stove’s fire gives the energy, and tea comes out. In a leaf, water and carbon dioxide go in, sunlight gives the energy, and glucose comes out, with oxygen as a bonus.',
        hi: 'चूल्हे पर चाय बनाने के बारे में सोचो। पानी और चाय-पत्ती अंदर जाती है, आग ऊर्जा देती है, और चाय बनती है। पत्ती में पानी और कार्बन डाइऑक्साइड अंदर जाते हैं, धूप ऊर्जा देती है, और ग्लूकोज़ बनता है, साथ में ऑक्सीजन भी।',
      },
      qc: [
        {
          id: 'p6q1',
          q: { en: 'What is the food that a plant makes?', hi: 'पौधा कौन-सा भोजन बनाता है?' },
          options: [
            { t: { en: 'Glucose (a sugar)', hi: 'ग्लूकोज़ (एक शक्कर)' }, correct: true },
            { t: { en: 'Soil', hi: 'मिट्टी' }, mis: 'M_SOIL' },
            { t: { en: 'Sunlight', hi: 'धूप' }, mis: 'M_SUN_FOOD' },
            { t: { en: 'Water', hi: 'पानी' }, mis: 'M_WATER_FOOD' },
          ],
          explain: { en: 'The plant’s food is glucose, a simple sugar made in the leaf.', hi: 'पौधे का भोजन ग्लूकोज़ है, एक सरल शक्कर जो पत्ती में बनती है।' },
        },
        {
          id: 'p6q2',
          q: { en: 'Which two raw materials go IN to photosynthesis?', hi: 'प्रकाश संश्लेषण में कौन-से दो कच्चे माल अंदर जाते हैं?' },
          options: [
            { t: { en: 'Carbon dioxide and water', hi: 'कार्बन डाइऑक्साइड और पानी' }, correct: true },
            { t: { en: 'Oxygen and water', hi: 'ऑक्सीजन और पानी' }, mis: 'M_CO2_OUT' },
            { t: { en: 'Glucose and oxygen', hi: 'ग्लूकोज़ और ऑक्सीजन' }, mis: 'M_PRODUCTS' },
          ],
          explain: { en: 'Carbon dioxide and water go in. Glucose and oxygen come out.', hi: 'कार्बन डाइऑक्साइड और पानी अंदर जाते हैं। ग्लूकोज़ और ऑक्सीजन बाहर आते हैं।' },
        },
      ],
      practice: {
        id: 'p6pr',
        q: { en: 'During photosynthesis, which gas is given out?', hi: 'प्रकाश संश्लेषण में कौन-सी गैस बाहर निकलती है?' },
        options: [
          { t: { en: 'Oxygen', hi: 'ऑक्सीजन' }, correct: true },
          { t: { en: 'Carbon dioxide', hi: 'कार्बन डाइऑक्साइड' }, mis: 'M_CO2_OUT' },
          { t: { en: 'No gas is given out', hi: 'कोई गैस नहीं निकलती' } },
        ],
        explain: { en: 'Oxygen is made along with glucose and goes out of the leaf.', hi: 'ग्लूकोज़ के साथ ऑक्सीजन बनती है और पत्ती से बाहर जाती है।' },
      },
    },
    {
      id: 'p7',
      n: 7,
      title: { en: 'Plants and animals help each other', hi: 'पौधे और जानवर एक-दूसरे की मदद करते हैं' },
      text: {
        en: 'The oxygen made during photosynthesis goes out of the leaf through the stomata. Animals and humans breathe in this oxygen. So when you sit under a neem tree on a sunny day, the leaves above you are giving out fresh oxygen. Plants and animals help each other: we breathe out carbon dioxide, and plants use it to make food.',
        hi: 'प्रकाश संश्लेषण में बनी ऑक्सीजन रंध्रों से होकर पत्ती से बाहर निकलती है। जानवर और मनुष्य इसी ऑक्सीजन में साँस लेते हैं। इसलिए जब तुम धूप वाले दिन नीम के पेड़ के नीचे बैठते हो, ऊपर की पत्तियाँ ताज़ी ऑक्सीजन छोड़ रही होती हैं। पौधे और जानवर एक-दूसरे की मदद करते हैं: हम कार्बन डाइऑक्साइड छोड़ते हैं, और पौधे उससे भोजन बनाते हैं।',
      },
      words: [
        { term: 'breathe in', termHi: 'साँस लेना', meaning: { en: 'to take air into your body', hi: 'हवा को शरीर के अंदर लेना' } },
      ],
      hint: {
        en: 'What do you breathe in? What do you breathe out? Now match each one with what the leaf does.',
        hi: 'तुम साँस में क्या लेते हो? क्या छोड़ते हो? अब हर एक को पत्ती के काम से मिलाओ।',
      },
      simple: {
        en: 'Leaves give out oxygen. We breathe it in. We breathe out carbon dioxide. Leaves take it in. We help each other.',
        hi: 'पत्तियाँ ऑक्सीजन छोड़ती हैं। हम उसे साँस में लेते हैं। हम कार्बन डाइऑक्साइड छोड़ते हैं। पत्तियाँ उसे लेती हैं। हम एक-दूसरे की मदद करते हैं।',
      },
      example: {
        en: 'It is like two neighbours sharing: one gives milk and gets vegetables back. Plants give us oxygen, and we give them carbon dioxide.',
        hi: 'यह दो पड़ोसियों के लेन-देन जैसा है: एक दूध देता है और बदले में सब्ज़ी लेता है। पौधे हमें ऑक्सीजन देते हैं, और हम उन्हें कार्बन डाइऑक्साइड।',
      },
      qc: [
        {
          id: 'p7q1',
          q: { en: 'How do plants and animals help each other?', hi: 'पौधे और जानवर एक-दूसरे की मदद कैसे करते हैं?' },
          options: [
            { t: { en: 'Plants give out oxygen; animals give out carbon dioxide', hi: 'पौधे ऑक्सीजन छोड़ते हैं; जानवर कार्बन डाइऑक्साइड छोड़ते हैं' }, correct: true },
            { t: { en: 'Plants give out carbon dioxide for animals to breathe', hi: 'पौधे जानवरों के साँस लेने के लिए कार्बन डाइऑक्साइड छोड़ते हैं' }, mis: 'M_CO2_OUT' },
            { t: { en: 'Animals give food to plants', hi: 'जानवर पौधों को भोजन देते हैं' } },
          ],
          explain: { en: 'Leaves give out oxygen that we breathe in, and use the carbon dioxide we breathe out.', hi: 'पत्तियाँ वह ऑक्सीजन छोड़ती हैं जो हम लेते हैं, और हमारी छोड़ी कार्बन डाइऑक्साइड का उपयोग करती हैं।' },
        },
      ],
      practice: {
        id: 'p7pr',
        q: { en: 'Through which part does oxygen leave the leaf?', hi: 'ऑक्सीजन पत्ती से किस रास्ते बाहर निकलती है?' },
        options: [
          { t: { en: 'The stomata', hi: 'रंध्र' }, correct: true },
          { t: { en: 'The roots', hi: 'जड़ें' } },
          { t: { en: 'The flowers', hi: 'फूल' } },
        ],
        explain: { en: 'Gases go in and out of the leaf through the stomata.', hi: 'गैसें रंध्रों से पत्ती के अंदर-बाहर जाती हैं।' },
      },
    },
    {
      id: 'p8',
      n: 8,
      title: { en: 'Storing food as starch', hi: 'भोजन को मंड के रूप में जमा करना' },
      text: {
        en: 'A plant often makes more glucose than it needs right away. It changes the extra glucose into starch and stores it, like we store grain in a tin for later. Potatoes and rice grains are full of stored starch. You can test a leaf for starch: put a drop of iodine solution on it. If starch is present, the colour turns blue-black.',
        hi: 'पौधा अक्सर तुरंत ज़रूरत से ज़्यादा ग्लूकोज़ बनाता है। वह बचे हुए ग्लूकोज़ को मंड (स्टार्च) में बदलकर जमा कर लेता है, जैसे हम अनाज को बाद के लिए डिब्बे में रखते हैं। आलू और चावल के दानों में खूब मंड जमा होता है। तुम किसी पत्ती में मंड की जाँच कर सकते हो: उस पर आयोडीन घोल की एक बूँद डालो। अगर मंड है, तो रंग नीला-काला हो जाता है।',
      },
      words: [
        { term: 'starch', termHi: 'मंड (स्टार्च)', meaning: { en: 'the stored form of a plant’s food', hi: 'पौधे के भोजन का जमा किया हुआ रूप' } },
        { term: 'iodine solution', termHi: 'आयोडीन घोल', meaning: { en: 'a brown liquid used to test for starch', hi: 'मंड की जाँच के लिए भूरा द्रव' } },
      ],
      hint: {
        en: 'Where do we keep extra grain? The plant also saves its extra food. What does iodine show?',
        hi: 'हम बचा हुआ अनाज कहाँ रखते हैं? पौधा भी अपना बचा भोजन जमा करता है। आयोडीन क्या दिखाता है?',
      },
      simple: {
        en: 'Extra glucose is saved as starch. Potatoes have lots of starch. Iodine turns blue-black when starch is there.',
        hi: 'बचा हुआ ग्लूकोज़ मंड के रूप में जमा होता है। आलू में बहुत मंड होता है। मंड होने पर आयोडीन नीला-काला हो जाता है।',
      },
      example: {
        en: 'Cut a potato and put one drop of iodine (from the medicine box, with an adult’s help) on it. The spot turns blue-black, which shows the plant’s stored food.',
        hi: 'एक आलू काटो और उस पर आयोडीन की एक बूँद डालो (दवाई के डिब्बे से, किसी बड़े की मदद से)। वह जगह नीली-काली हो जाती है, जिससे पौधे का जमा भोजन दिखता है।',
      },
      qc: [
        {
          id: 'p8q1',
          q: { en: 'Iodine on a potato slice turns blue-black. What does this show?', hi: 'आलू के टुकड़े पर आयोडीन नीला-काला हो गया। इससे क्या पता चलता है?' },
          options: [
            { t: { en: 'Starch is present', hi: 'मंड मौजूद है' }, correct: true },
            { t: { en: 'The potato is rotten', hi: 'आलू सड़ गया है' } },
            { t: { en: 'Oxygen is present', hi: 'ऑक्सीजन मौजूद है' } },
          ],
          explain: { en: 'Iodine turns blue-black only where there is starch.', hi: 'आयोडीन सिर्फ़ वहीं नीला-काला होता है जहाँ मंड हो।' },
        },
      ],
      practice: {
        id: 'p8pr',
        q: { en: 'Why does a plant store starch?', hi: 'पौधा मंड क्यों जमा करता है?' },
        options: [
          { t: { en: 'To use the food later', hi: 'भोजन को बाद में इस्तेमाल करने के लिए' }, correct: true },
          { t: { en: 'Because starch comes from the soil', hi: 'क्योंकि मंड मिट्टी से आता है' }, mis: 'M_SOIL' },
          { t: { en: 'To make the leaves green', hi: 'पत्तियों को हरा बनाने के लिए' } },
        ],
        explain: { en: 'Starch is saved food. The plant uses it when it cannot make enough, like at night.', hi: 'मंड जमा किया हुआ भोजन है। पौधा इसे तब इस्तेमाल करता है जब वह पर्याप्त नहीं बना पाता, जैसे रात में।' },
      },
    },
    {
      id: 'p9',
      n: 9,
      title: { en: 'Leaves that are not green', hi: 'जो पत्तियाँ हरी नहीं हैं' },
      text: {
        en: 'What about plants with red or purple leaves, like croton or red amaranth (lal saag)? They also make food. They have chlorophyll too, but other colours hide the green. Some plants make food in other green parts. A cactus has spines instead of big leaves, so its thick green stem does photosynthesis.',
        hi: 'लाल या बैंगनी पत्तियों वाले पौधों का क्या, जैसे क्रोटन या लाल साग (लाल चौलाई)? वे भी भोजन बनाते हैं। उनमें भी क्लोरोफिल होता है, पर दूसरे रंग हरे रंग को छिपा देते हैं। कुछ पौधे दूसरे हरे भागों में भोजन बनाते हैं। कैक्टस में बड़ी पत्तियों की जगह काँटे होते हैं, इसलिए उसका मोटा हरा तना प्रकाश संश्लेषण करता है।',
      },
      words: [
        { term: 'spines', termHi: 'काँटे', meaning: { en: 'sharp, pointed parts of a plant', hi: 'पौधे के नुकीले भाग' } },
        { term: 'hide', termHi: 'छिपाना', meaning: { en: 'to cover so it cannot be seen', hi: 'ढक देना ताकि दिखे नहीं' } },
      ],
      hint: {
        en: 'Is the green really gone, or just covered up? Which part of a cactus is green?',
        hi: 'क्या हरा रंग सच में गायब है, या बस ढका हुआ है? कैक्टस का कौन-सा भाग हरा है?',
      },
      simple: {
        en: 'Red leaves still have chlorophyll. The red colour covers the green. A cactus makes food in its green stem.',
        hi: 'लाल पत्तियों में भी क्लोरोफिल होता है। लाल रंग हरे को ढक देता है। कैक्टस अपने हरे तने में भोजन बनाता है।',
      },
      example: {
        en: 'If you put on a red sweater over a green shirt, the green shirt is still there, just hidden. Red leaves are the same: the green chlorophyll is under the red.',
        hi: 'अगर तुम हरी कमीज़ के ऊपर लाल स्वेटर पहन लो, तो हरी कमीज़ वहीं रहती है, बस छिप जाती है। लाल पत्तियाँ भी ऐसी ही हैं: हरा क्लोरोफिल लाल के नीचे है।',
      },
      qc: [
        {
          id: 'p9q1',
          q: { en: 'Can a plant with red leaves make food?', hi: 'क्या लाल पत्तियों वाला पौधा भोजन बना सकता है?' },
          options: [
            { t: { en: 'Yes, its chlorophyll is hidden under the red colour', hi: 'हाँ, उसका क्लोरोफिल लाल रंग के नीचे छिपा है' }, correct: true },
            { t: { en: 'No, only green leaves can make food', hi: 'नहीं, सिर्फ़ हरी पत्तियाँ भोजन बना सकती हैं' }, mis: 'M_NONGREEN' },
            { t: { en: 'Yes, but it takes the food from the soil', hi: 'हाँ, पर वह भोजन मिट्टी से लेता है' }, mis: 'M_SOIL' },
          ],
          explain: { en: 'Red leaves still have chlorophyll, so they can make food.', hi: 'लाल पत्तियों में भी क्लोरोफिल होता है, इसलिए वे भोजन बना सकती हैं।' },
        },
      ],
      practice: {
        id: 'p9pr',
        q: { en: 'In a cactus, which part does photosynthesis?', hi: 'कैक्टस में कौन-सा भाग प्रकाश संश्लेषण करता है?' },
        options: [
          { t: { en: 'Its thick green stem', hi: 'उसका मोटा हरा तना' }, correct: true },
          { t: { en: 'Its roots', hi: 'उसकी जड़ें' }, mis: 'M_ROOTS_FOOD' },
          { t: { en: 'It does not make food', hi: 'वह भोजन नहीं बनाता' }, mis: 'M_NONGREEN' },
        ],
        explain: { en: 'The cactus stem is green, so it has chlorophyll and makes food.', hi: 'कैक्टस का तना हरा होता है, इसलिए उसमें क्लोरोफिल है और वह भोजन बनाता है।' },
      },
    },
    {
      id: 'p10',
      n: 10,
      title: { en: 'Sunlight on your plate', hi: 'तुम्हारी थाली में धूप' },
      text: {
        en: 'Photosynthesis is how the energy of the sun enters the world of living things. The grass makes food using sunlight, the cow eats the grass, and we drink the cow’s milk. The rice and dal on your plate also came from sunlight caught by leaves. Without plants and photosynthesis, there would be no food for any animal on Earth.',
        hi: 'प्रकाश संश्लेषण के ज़रिए ही सूरज की ऊर्जा सजीवों की दुनिया में आती है। घास धूप से भोजन बनाती है, गाय घास खाती है, और हम गाय का दूध पीते हैं। तुम्हारी थाली के चावल और दाल भी पत्तियों द्वारा पकड़ी गई धूप से ही आए हैं। पौधों और प्रकाश संश्लेषण के बिना धरती पर किसी भी जानवर के लिए भोजन नहीं होता।',
      },
      words: [
        { term: 'Earth', termHi: 'धरती / पृथ्वी', meaning: { en: 'the planet we live on', hi: 'वह ग्रह जिस पर हम रहते हैं' } },
      ],
      hint: {
        en: 'Follow the food backwards: milk ← cow ← grass ← ? Where did the grass get its energy?',
        hi: 'भोजन को पीछे की ओर देखो: दूध ← गाय ← घास ← ? घास को ऊर्जा कहाँ से मिली?',
      },
      simple: {
        en: 'All food starts with plants. Plants get energy from the sun. So the energy in all our food first came from the sun.',
        hi: 'सारा भोजन पौधों से शुरू होता है। पौधों को ऊर्जा सूरज से मिलती है। इसलिए हमारे सारे भोजन की ऊर्जा सबसे पहले सूरज से आई।',
      },
      example: {
        en: 'Your morning chai: the milk came from a cow that ate grass, and the sugar came from sugarcane. Both grass and sugarcane caught sunlight to make food.',
        hi: 'तुम्हारी सुबह की चाय: दूध उस गाय से आया जिसने घास खाई, और चीनी गन्ने से आई। घास और गन्ना दोनों ने धूप पकड़कर भोजन बनाया।',
      },
      qc: [
        {
          id: 'p10q1',
          q: { en: 'The energy in the milk you drink first came from…', hi: 'तुम्हारे दूध की ऊर्जा सबसे पहले कहाँ से आई?' },
          options: [
            { t: { en: 'The sun', hi: 'सूरज से' }, correct: true },
            { t: { en: 'The cow made it by herself', hi: 'गाय ने खुद बनाई' }, mis: 'M_ANIMALS_MAKE' },
            { t: { en: 'The soil', hi: 'मिट्टी से' }, mis: 'M_SOIL' },
          ],
          explain: { en: 'Grass caught sunlight to make food; the cow ate the grass and made milk.', hi: 'घास ने धूप पकड़कर भोजन बनाया; गाय ने घास खाकर दूध बनाया।' },
        },
      ],
      practice: {
        id: 'p10pr',
        q: { en: 'Which of these starts every food chain?', hi: 'हर भोजन-श्रृंखला किससे शुरू होती है?' },
        options: [
          { t: { en: 'Green plants', hi: 'हरे पौधों से' }, correct: true },
          { t: { en: 'Lions', hi: 'शेरों से' } },
          { t: { en: 'Soil', hi: 'मिट्टी से' }, mis: 'M_SOIL' },
        ],
        explain: { en: 'Green plants make food from sunlight, so every food chain begins with them.', hi: 'हरे पौधे धूप से भोजन बनाते हैं, इसलिए हर भोजन-श्रृंखला उन्हीं से शुरू होती है।' },
      },
    },
  ],
};

