// Run node script/guides.mjs after editing. Publish the generated HTML directly.
import { readFile, writeFile } from 'node:fs/promises';

const labels = {
    en: ['Marriage biodata guides', 'Create my biodata', 'Fictional sample', 'Frequently asked questions', 'More guides', 'Preview templates', 'Age', 'City', 'Education', 'Work', 'Interests', 'Family'],
    hi: ['विवाह बायोडाटा गाइड', 'हिंदी में बायोडाटा बनाएँ', 'काल्पनिक उदाहरण', 'अक्सर पूछे जाने वाले सवाल', 'अन्य गाइड', 'डिज़ाइन देखें', 'उम्र', 'शहर', 'शिक्षा', 'पेशा', 'रुचियाँ', 'परिवार'],
    gu: ['લગ્નના બાયોડાટા માટે માર્ગદર્શન', 'ગુજરાતીમાં બાયોડાટા બનાવો', 'કાલ્પનિક નમૂનો', 'વારંવાર પૂછાતા પ્રશ્નો', 'વધુ માર્ગદર્શન', 'ડિઝાઇન જુઓ', 'ઉંમર', 'શહેર', 'અભ્યાસ', 'વ્યવસાય', 'શોખ', 'પરિવાર'],
    mr: ['विवाह बायोडाटा मार्गदर्शक', 'मराठीत बायोडाटा तयार करा', 'काल्पनिक नमुना', 'नेहमी विचारले जाणारे प्रश्न', 'इतर मार्गदर्शक', 'नमुने पाहा', 'वय', 'शहर', 'शिक्षण', 'व्यवसाय', 'छंद', 'कुटुंब']
};

const guides = [
    {
        slug: 'in-hindi', lang: 'hi', link: 'हिंदी में बायोडाटा',
        title: 'शादी का बायोडाटा हिंदी में', subtitle: 'हिंदी फॉर्मेट और उदाहरण',
        intro: 'अपना परिचय सरल हिंदी में लिखें। इस नमूने की मदद से पढ़ाई, काम और परिवार की जानकारी चुनें और अपना बायोडाटा PDF में सहेजें।',
        sample: ['अनन्या वर्मा', '२८ वर्ष', 'जयपुर', 'अर्थशास्त्र में एम.ए.', 'बैंक अधिकारी', 'कविता और बागवानी', 'माता शिक्षिका हैं। पिता की किताबों की दुकान है।'],
        heading: 'हिंदी में परिचय कैसे लिखें?',
        tips: [
            ['नाम और पढ़ाई', 'नाम की वही वर्तनी रखें जो आप रोज़ इस्तेमाल करते हैं। डिग्री के साथ विषय भी लिखें, जैसे “एम.ए. (अर्थशास्त्र)”।'],
            ['काम का छोटा विवरण', 'सिर्फ़ “नौकरी” लिखने की जगह “जयपुर में बैंक अधिकारी” लिखें। पहली बार बायोडाटा भेजते समय कार्यालय का पूरा पता देना ज़रूरी नहीं है।'],
            ['परिवार का परिचय', 'एक या दो वाक्य काफ़ी हैं। उदाहरण के लिए, “हमारा परिवार कोटा से है। पिछले दस साल से हम जयपुर में रह रहे हैं।”']
        ],
        faq: [
            ['क्या अंग्रेज़ी में लिखा नाम अपने आप हिंदी में बदलेगा?', 'नहीं। हिंदी चुनने पर शीर्षक हिंदी में दिखते हैं। अपना नाम और बाकी जानकारी लिखने के लिए हिंदी कीबोर्ड इस्तेमाल करें।'],
            ['क्या गोत्र या राशि लिखना ज़रूरी है?', 'नहीं। जिन जानकारियों को साझा नहीं करना चाहते, उन्हें फ़ील्ड की सूची से हटा दें। फिर प्रीव्यू देखें।']
        ]
    },
    {
        slug: 'in-gujarati', lang: 'gu', link: 'ગુજરાતી બાયોડાટા',
        title: 'લગ્ન માટે ગુજરાતી બાયોડાટા', subtitle: 'ફોર્મેટ અને નમૂનો',
        intro: 'મૂળ વતન, હાલનું શહેર અને પરિવારની વિગતો ગુજરાતીમાં કેવી રીતે લખવી તે નમૂના સાથે સમજો. તમારી પસંદગીની ડિઝાઇનમાં PDF બનાવો.',
        sample: ['મિત દેસાઈ', '૨૯ વર્ષ', 'અમદાવાદ', 'બી.ઇ. મિકેનિકલ', 'ડિઝાઇન ઇજનેર', 'સાઇકલ ચલાવવી અને વાચન', 'મૂળ વતન પાટણ છે. માતા અને પિતા અમદાવાદમાં રહે છે.'],
        heading: 'વતન અને રહેઠાણ કેવી રીતે દર્શાવવાં?',
        tips: [
            ['હાલનું શહેર', 'તમે જ્યાં રહો છો તે શહેર લખો. કામ માટે અમદાવાદમાં રહેતા હો અને પરિવાર પાટણમાં રહેતો હોય તો આ બંને વિગતો અલગ રાખો.'],
            ['મૂળ વતન', 'પરિવાર વિશેના વિભાગમાં લખી શકો છો કે “અમારું મૂળ વતન પાટણ છે અને અમે છેલ્લા આઠ વર્ષથી અમદાવાદમાં રહીએ છીએ.”'],
            ['સંપર્ક માટે વ્યક્તિ', 'વાતચીતની શરૂઆત કોણ કરશે તે નક્કી કરો. પરિવારના સભ્યનો નંબર આપતાં પહેલાં તેમની સંમતિ લો.']
        ],
        faq: [
            ['ગુજરાતીમાં નામ કેવી રીતે લખવું?', 'ફોનમાં ગુજરાતી કીબોર્ડ પસંદ કરીને નામ લખો. ભાષા બદલવાથી પહેલેથી લખેલું નામ બદલાતું નથી.'],
            ['વ્યવસાય માટે શું લખવું?', 'કામનું ક્ષેત્ર અને તમારી ભૂમિકા લખો. ઉદાહરણ તરીકે “કાપડના વ્યવસાયમાં ખરીદી સંભાળું છું” લખવાથી કામની સ્પષ્ટ સમજ મળે છે.']
        ]
    },
    {
        slug: 'in-marathi', lang: 'mr', link: 'मराठी बायोडाटा',
        title: 'लग्नासाठी मराठी बायोडाटा', subtitle: 'विवाह परिचय पत्राचा नमुना',
        intro: 'मराठी विवाह परिचय पत्रात शिक्षण, नोकरी आणि कौटुंबिक माहिती कशी मांडावी ते पाहा. नमुन्याच्या आधारे स्वतःचा बायोडाटा तयार करून PDF जतन करा.',
        sample: ['सायली जोशी', '२७ वर्षे', 'पुणे', 'एम.एस्सी. गणित', 'महाविद्यालयात प्राध्यापिका', 'गिरिभ्रमण आणि गायन', 'आई आणि वडील नाशिकला राहतात. एक धाकटा भाऊ आहे.'],
        heading: 'परिचय पत्राची मांडणी',
        tips: [
            ['वैयक्तिक माहिती', 'पूर्ण नाव आणि सध्याचे शहर सुरुवातीला द्या. जन्मतारीख लिहिल्यास आपोआप दिसणारे वय बरोबर आहे का ते तपासा.'],
            ['शिक्षण आणि नोकरी', 'शिक्षणात पदवीसोबत विषय लिहा. नोकरीच्या रकान्यात “पुण्यातील महाविद्यालयात गणित शिकवते” अशा एका वाक्यात काम समजावून सांगा.'],
            ['कौटुंबिक माहिती', 'आईवडील आणि भावंडांबद्दल थोडक्यात लिहा. मूळ गाव आणि सध्याचे वास्तव्य वेगवेगळे असल्यास त्यांचा स्पष्ट उल्लेख करा.']
        ],
        faq: [
            ['पत्रिकेची माहिती कुठे द्यावी?', 'रास आणि नक्षत्र यांसाठी स्वतंत्र रकाने आहेत. ही माहिती द्यायची नसल्यास ते रकाने लपवता येतात.'],
            ['PDF पाठवण्याआधी काय तपासावे?', 'जतन केलेली फाइल फोनवर उघडा. नावातील जोडाक्षरे, मात्रांचे स्थान आणि शेवटची ओळ नीट दिसते का ते पाहा.']
        ]
    },
    {
        slug: 'for-boy', link: 'Biodata for a boy',
        title: 'Marriage biodata for a boy', subtitle: 'Groom format with example',
        intro: 'Use this groom biodata example to describe your work, where you live and what you enjoy. See how to explain a move or a family business in a few lines.',
        sample: ['Arjun Menon', '30 years', 'Bengaluru', 'BCom, accounting', 'Operations manager at a family-run bakery', 'Badminton and baking sourdough', 'My parents live in Kochi. My sister runs the bakery with me.'],
        heading: 'Describe what a typical week looks like',
        tips: [
            ['Explain your role', '“Family business” leaves a lot open. Try “I manage orders and deliveries for our two bakeries.” A short explanation is especially helpful when a job title is unfamiliar.'],
            ['Separate home from work', 'If your work takes you between cities, name your home base first. For example, “I live in Bengaluru and visit Kochi once a month.”'],
            ['Add a conversation starter', 'Replace a broad interest like “sports” with a detail you would enjoy talking about, such as “I play doubles with friends on Sunday mornings.”']
        ],
        faq: [
            ['Should I include my salary?', 'Include income only if you want to share it at this stage. If you do, make the time period clear, especially when your earnings vary by season.'],
            ['Can a parent prepare the profile?', 'Yes. Agree on the details together and let the person described approve the final PDF and the contact information before it goes out.']
        ]
    },
    {
        slug: 'for-girl', link: 'Biodata for a girl',
        title: 'Marriage biodata for a girl', subtitle: 'Bride format with example',
        intro: 'Write a bride biodata in your own voice. Use the sample to introduce your education, current plans and interests, and choose who receives the first enquiry.',
        sample: ['Meera Iyer', '29 years', 'Chennai', 'BArch', 'Architect working on school buildings', 'Carnatic violin and coastal walks', 'My parents live in Madurai. I share a home in Chennai with my sister.'],
        heading: 'Choose the details that tell your story',
        tips: [
            ['Start with the present', 'If you are changing careers, give the next step some space. For example, “After four years in architecture, I am studying urban planning in Chennai.”'],
            ['Make interests personal', 'A detail such as “I learn a new violin piece every month” can give someone a natural way to start a conversation.'],
            ['Choose a contact route', 'Use your own email or a family contact who has agreed to respond. A city is usually enough for an introduction. Leave out your street address.']
        ],
        faq: [
            ['Do I need a photograph?', 'You can hide the photo in the field controls. Check the preview to see how the selected design looks without it.'],
            ['How can I describe a career break?', 'Use a short line you are comfortable sharing, such as “Currently on a career break and studying design.” Personal reasons can stay private.']
        ]
    },
    {
        slug: 'word-format', link: 'Word format',
        title: 'Marriage biodata in Word format', subtitle: 'Copyable layout',
        intro: 'Copy the sample into Microsoft Word to make an editable DOCX. For a finished design, use the online creator to save a PDF. The creator does not export Word files.',
        sample: ['Kavya Rao', '28 years', 'Hyderabad', 'MSc, statistics', 'Data analyst', 'Watercolour painting and chess', 'My parents are retired teachers. My younger brother is studying engineering.'],
        heading: 'Turn the sample into an editable Word document',
        tips: [
            ['Copy the text', 'Select the sample below, copy it and paste into a blank Word document using Keep Text Only. Replace the example details and delete any lines you do not need.'],
            ['Set up a single page', 'Choose A4 paper. Try a 16-point name and 11-point body text. Use paragraph spacing between sections so you can add lines without shifting separate text boxes.'],
            ['Keep an editable master', 'Save a DOCX for future changes. Export a PDF copy to share if you want the spacing to stay consistent on another device.']
        ],
        faq: [
            ['Can I add a photo in Word?', 'Insert a picture near your name and choose In Line with Text. Resize from a corner to keep the proportions, then check print preview.'],
            ['Can I import my DOCX into the creator?', 'The creator accepts individual fields. Copy the details you want into the form and choose a design for your PDF.']
        ]
    },
    {
        slug: 'pdf', link: 'PDF download',
        title: 'Marriage biodata PDF download', subtitle: 'Phone and desktop guide',
        intro: 'Create a marriage biodata PDF on a phone or computer. Follow the download steps for your device and check the saved document before sharing it.',
        sample: ['Nikhil Singh', '31 years', 'Lucknow', 'BTech, civil engineering', 'Site engineer', 'Birdwatching and photography', 'Our family is based in Kanpur. I moved to Lucknow for work.'],
        heading: 'Save and check your file',
        tips: [
            ['On a phone', 'Enter your details, review the design and tap Download PDF. Wait for the download request, then find the file in your browser downloads or Files app.'],
            ['On a computer', 'Choose Print / Save as PDF. Allow the print window if prompted, select Save as PDF as the destination and check the A4 preview before saving.'],
            ['Before sharing', 'Open the saved PDF. Zoom in on the photo, check the spelling of names and verify the last contact line is visible. If text runs long, shorten a paragraph or try another layout.']
        ],
        faq: [
            ['How do I send the PDF on WhatsApp?', 'On supported phones, tap Share PDF after downloading and choose WhatsApp. Otherwise, open the chat and attach the saved PDF as a document.'],
            ['Why is the print window missing?', 'Your browser may have blocked the new window. Allow pop-ups for this site and select Print / Save as PDF again.']
        ]
    },
    {
        slug: 'samples', link: 'Sample profiles',
        title: 'Marriage biodata samples', subtitle: 'Three profile examples',
        intro: 'Compare a complete sample with three short introductions for a student, a professional and a self-employed person. Adapt the wording to your own circumstances.',
        sample: ['Rhea Kapoor', '27 years', 'Chandigarh', 'MA, English literature', 'Editor at a children’s publisher', 'Sketching and reading mysteries', 'I live with my parents. My older sister lives in Delhi.'],
        heading: 'Three ways to introduce yourself',
        tips: [
            ['Finishing a degree', '“I am completing my final year of an MBA in Indore. I grew up in Bhopal and spend weekends playing cricket with friends.”'],
            ['Working in another city', '“I teach science in a secondary school in Mysuru. My family lives in Mangaluru, and we get together during school holidays.”'],
            ['Running a small business', '“I run a pottery studio in Vadodara and teach weekend workshops. I enjoy cycling and trying new recipes with my family.”']
        ],
        faq: [
            ['Which sample should I use?', 'Choose the one closest to your current life. Put your role in the occupation field, your interests in hobbies and family details in the family section.'],
            ['How much should I write?', 'Try one line each for education and work, two interests and one or two sentences about family. Preview the result before adding more.']
        ]
    }
];

const filename = guide => 'marriage-biodata-' + guide.slug + '.html';
const origin = 'https://biodata-pro.in/';
const escape = text => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
const links = list => list.map(g => `<a lang="${g.lang || 'en'}" href="/${filename(g)}">${escape(g.link)}</a>`).join('\n            ');

function render(guide) {
    const { lang = 'en', sample, title, subtitle, intro, heading, tips, faq } = guide;
    const [category, action, example, questions, related, templates, ...fields] = labels[lang];
    const url = origin + filename(guide);
    const pageTitle = escape(title + ' – ' + subtitle + ' | biodata-pro');
    const creator = '/?lang=' + lang + '#create';
    const rows = fields.map((field, i) => `<div><dt>${field}</dt><dd>${escape(sample[i+1])}</dd></div>`).join('\n                ');
    const copy = guide.slug === 'word-format' ? `<pre>${escape([sample[0], ...fields.map((field,i) => field + ': ' + sample[i+1]), 'Contact: [preferred contact]'].join('\n'))}</pre>` : '';
    return `<!doctype html>
<html lang="${lang}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${pageTitle}</title>
    <meta name="description" content="${escape(intro)}">
    <link rel="canonical" href="${url}">
    <meta property="og:type" content="article">
    <meta property="og:title" content="${pageTitle}">
    <meta property="og:description" content="${escape(intro)}">
    <meta property="og:url" content="${url}">
    <meta property="og:image" content="${origin}assets/preview.png">
    <meta name="twitter:card" content="summary_large_image">
    <link rel="icon" href="/favicon.svg">
    <link rel="stylesheet" href="/styles/guides.css">
</head>
<body>
<header>
    <a class="brand" href="/?lang=${lang}"><img src="/favicon.svg" width="34" height="34" alt="">biodata-pro</a>
    <a href="/?lang=${lang}#templates">${templates} ↗</a>
</header>
<main>
    <section class="lead">
        <div>
            <a class="category" href="/?lang=${lang}#guides">${category}</a>
            <h1>${escape(title)}</h1>
            <p>${escape(intro)}</p>
            <a class="action" href="${creator}">${action} <span aria-hidden="true">→</span></a>
        </div>
        <article>
            <small>${example}</small>
            <h2>${escape(sample[0])}</h2>
            <dl>
                ${rows}
            </dl>
        </article>
    </section>
    <section class="steps">
        <h2>${escape(heading)}</h2>
        <ol>
            ${tips.map(([name, text]) => `<li><h3>${escape(name)}</h3><p>${escape(text)}</p></li>`).join('\n            ')}
        </ol>
${copy}
    </section>
    <section class="designs">
        <h2><a href="/?lang=${lang}#templates">${templates} ↗</a></h2>
        <div>
            ${['Minimal Zen', 'Elegant Classic', 'Modern Edge'].map((name, i) => `<figure lang="en"><img loading="lazy" src="/assets/guide-${i}.webp" alt="" width="429" height="572"><figcaption>${name}</figcaption></figure>`).join('\n            ')}
        </div>
    </section>
    <section class="faq">
        <h2>${questions}</h2>
        ${faq.map(([question, answer]) => `<details><summary>${escape(question)}</summary><p>${escape(answer)}</p></details>`).join('\n        ')}
        <a class="action" href="${creator}">${action} <span aria-hidden="true">→</span></a>
    </section>
</main>
<footer>
    <h2>${related}</h2>
    <nav>
            ${links(guides.filter(g => g !== guide))}
    </nav>
</footer>
</body>
</html>
`;
}

for (const guide of guides) await writeFile(filename(guide), render(guide));
const sitemap = await readFile('sitemap.xml', 'utf8');
const entries = guides.map(g => '    <url><loc>' + origin + filename(g) + '</loc></url>').join('\n');
await writeFile('sitemap.xml', sitemap.replace(/    <!-- guides -->[\s\S]*?<\/urlset>/, '</urlset>')
    .replace('</urlset>', '    <!-- guides -->\n' + entries + '\n</urlset>'));
const index = await readFile('index.html', 'utf8');
await writeFile('index.html', index.replace(/<!-- guide links -->[\s\S]*?<!-- end guide links -->/,
    '<!-- guide links -->\n            ' + links(guides) + '\n            <!-- end guide links -->'));
