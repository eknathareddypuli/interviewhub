/* UI language switcher: English, Hindi, Telugu, Tamil, Kannada, Malayalam.
   Translates the interface (buttons, labels, headings, placeholders) only. Question and answer text stays in English.
   Works by exact-match / pattern lookup on text nodes, so no page markup needs editing; a MutationObserver keeps
   dynamically rendered text (spoken-answer blocks, counters, interview mode) translated. English originals are remembered
   so switching back restores them. Add a row to ROWS to translate one more string: [english, hi, te, ta, kn, ml].
   Placeholders {n}, {m}, {i}, {t} stand for numbers / times that are kept as they are. */
(function () {
  'use strict';
  var LANGS = [['en', 'English'], ['hi', 'हिन्दी'], ['te', 'తెలుగు'], ['ta', 'தமிழ்'], ['kn', 'ಕನ್ನಡ'], ['ml', 'മലയാളം']];
  var ROWS = [
    ['Diagrams', 'आरेख', 'రేఖాచిత్రాలు', 'வரைபடங்கள்', 'ರೇಖಾಚಿತ್ರಗಳು', 'ഡയഗ്രമുകൾ'],
    ['Mock interview', 'मॉक इंटरव्यू', 'మాక్ ఇంటర్వ్యూ', 'மாதிரி நேர்காணல்', 'ಮಾಕ್ ಇಂಟರ್ವ್ಯೂ', 'മോക്ക് ഇന്റർവ്യൂ'],
    ['Daily drill', 'रोज़ का अभ्यास', 'రోజువారీ డ్రిల్', 'தினசரி பயிற்சி', 'ದೈನಂದಿನ ಅಭ್ಯಾಸ', 'ദിനചര്യ പരിശീലനം'],
    ['Search', 'खोजें', 'వెతకండి', 'தேடு', 'ಹುಡುಕಿ', 'തിരയുക'],
    ['Resume mapper', 'रिज़्यूमे मैपर', 'రెజ్యూమ్ మ్యాపర్', 'ரெஸ்யூம் மேப்பர்', 'ರೆಸ್ಯೂಮ್ ಮ್ಯಾಪರ್', 'റെസ്യൂമെ മാപ്പർ'],
    ['Decision trees', 'निर्णय वृक्ष', 'నిర్ణయ వృక్షాలు', 'முடிவு மரங்கள்', 'ನಿರ್ಧಾರ ವೃಕ್ಷಗಳು', 'തീരുമാന വൃക്ഷങ്ങൾ'],
    ['← All guides', '← सभी गाइड', '← అన్ని గైడ్‌లు', '← அனைத்து வழிகாட்டிகள்', '← ಎಲ್ಲಾ ಮಾರ್ಗದರ್ಶಿಗಳು', '← എല്ലാ ഗൈഡുകളും'],
    ['Troubleshooting decision trees', 'समस्या-निवारण निर्णय वृक्ष', 'సమస్య పరిష్కార నిర్ణయ వృక్షాలు', 'சிக்கல் தீர்வு முடிவு மரங்கள்', 'ದೋಷ ನಿವಾರಣೆ ನಿರ್ಧಾರ ವೃಕ್ಷಗಳು', 'ട്രബിൾഷൂട്ടിംഗ് ഡിസിഷൻ ട്രീകൾ'],
    ['Theme', 'थीम', 'థీమ్', 'தீம்', 'ಥೀಮ್', 'തീം'],
    ['Pick a symptom, answer what you see, and land on the checks to run plus the interview questions that cover it. Say the path out loud in an interview: symptom, hypothesis, evidence, action.', 'एक लक्षण चुनें, जो आप देखते हैं उसका उत्तर दें, और चलाने योग्य जाँचों तथा उनसे जुड़े इंटरव्यू प्रश्नों तक पहुँचें। इंटरव्यू में रास्ता बोलकर बताएँ: लक्षण, परिकल्पना, प्रमाण, कार्रवाई।', 'ఒక లక్షణాన్ని ఎంచుకోండి, మీరు చూసేదానికి సమాధానం ఇవ్వండి, చేయాల్సిన తనిఖీలు మరియు వాటికి సంబంధించిన ఇంటర్వ్యూ ప్రశ్నలకు చేరుకోండి. ఇంటర్వ్యూలో మార్గాన్ని బిగ్గరగా చెప్పండి: లక్షణం, ఊహ, ఆధారం, చర్య.', 'ஒரு அறிகுறியைத் தேர்ந்தெடுங்கள், நீங்கள் காண்பதற்குப் பதிலளியுங்கள், செய்ய வேண்டிய சோதனைகளையும் அவற்றுடன் தொடர்புடைய நேர்காணல் கேள்விகளையும் அடையுங்கள். நேர்காணலில் வழியை உரக்கச் சொல்லுங்கள்: அறிகுறி, அனுமானம், ஆதாரம், நடவடிக்கை.', 'ಒಂದು ಲಕ್ಷಣವನ್ನು ಆರಿಸಿ, ನೀವು ನೋಡುವುದಕ್ಕೆ ಉತ್ತರಿಸಿ, ಮಾಡಬೇಕಾದ ಪರಿಶೀಲನೆಗಳು ಮತ್ತು ಅವುಗಳಿಗೆ ಸಂಬಂಧಿಸಿದ ಸಂದರ್ಶನ ಪ್ರಶ್ನೆಗಳನ್ನು ತಲುಪಿ. ಸಂದರ್ಶನದಲ್ಲಿ ದಾರಿಯನ್ನು ಗಟ್ಟಿಯಾಗಿ ಹೇಳಿ: ಲಕ್ಷಣ, ಊಹೆ, ಸಾಕ್ಷ್ಯ, ಕ್ರಮ.', 'ഒരു ലക്ഷണം തിരഞ്ഞെടുക്കുക, നിങ്ങൾ കാണുന്നതിന് ഉത്തരം നൽകുക, ചെയ്യേണ്ട പരിശോധനകളിലേക്കും അവ ഉൾക്കൊള്ളുന്ന ഇന്റർവ്യൂ ചോദ്യങ്ങളിലേക്കും എത്തുക. ഇന്റർവ്യൂവിൽ വഴി ഉറക്കെ പറയുക: ലക്ഷണം, അനുമാനം, തെളിവ്, നടപടി.'],
    ['Pod won’t run', 'पॉड नहीं चल रहा', 'పాడ్ నడవడం లేదు', 'பாட் இயங்கவில்லை', 'ಪಾಡ್ ಚಲಿಸುತ್ತಿಲ್ಲ', 'പോഡ് പ്രവർത്തിക്കുന്നില്ല'],
    ['Service unreachable', 'सर्विस पहुँच से बाहर', 'సర్వీస్ చేరుకోలేకపోతోంది', 'சேவையை அடைய முடியவில்லை', 'ಸೇವೆ ತಲುಪಲಾಗುತ್ತಿಲ್ಲ', 'സർവീസ് ലഭ്യമല്ല'],
    ['High latency / slow service', 'अधिक लेटेंसी / धीमी सर्विस', 'అధిక లేటెన్సీ / నెమ్మదైన సర్వీస్', 'அதிக தாமதம் / மெதுவான சேவை', 'ಹೆಚ್ಚಿನ ಲೇಟೆನ್ಸಿ / ನಿಧಾನ ಸೇವೆ', 'ഉയർന്ന ലേറ്റൻസി / മന്ദഗതിയിലുള്ള സർവീസ്'],
    ['Disk full', 'डिस्क भर गई', 'డిస్క్ నిండిపోయింది', 'டிஸ்க் நிரம்பிவிட்டது', 'ಡಿಸ್ಕ್ ತುಂಬಿದೆ', 'ഡിസ്ക് നിറഞ്ഞു'],
    ['Node NotReady', 'नोड NotReady', 'నోడ్ NotReady', 'நோடு NotReady', 'ನೋಡ್ NotReady', 'നോഡ് NotReady'],
    ['Rollout stuck', 'रोलआउट अटका', 'రోలౌట్ ఆగిపోయింది', 'ரோல்அவுட் சிக்கியுள்ளது', 'ರೋಲ್‌ಔಟ್ ಸಿಲುಕಿದೆ', 'റോൾഔട്ട് കുടുങ്ങി'],
    ['Pipeline failing', 'पाइपलाइन फेल हो रही', 'పైప్‌లైన్ విఫలమవుతోంది', 'பைப்லைன் தோல்வியடைகிறது', 'ಪೈಪ್‌ಲೈನ್ ವಿಫಲವಾಗುತ್ತಿದೆ', 'പൈപ്പ്‌ലൈൻ പരാജയപ്പെടുന്നു'],
    ['5xx spike', '5xx में उछाल', '5xx పెరుగుదల', '5xx உயர்வு', '5xx ಏರಿಕೆ', '5xx വർദ്ധനവ്'],
    ['Terraform trouble', 'Terraform समस्या', 'Terraform సమస్య', 'Terraform சிக்கல்', 'Terraform ಸಮಸ್ಯೆ', 'Terraform പ്രശ്നം'],
    ['Database slow', 'डेटाबेस धीमा', 'డేటాబేస్ నెమ్మదిగా ఉంది', 'டேட்டாபேஸ் மெதுவாக உள்ளது', 'ಡೇಟಾಬೇಸ್ ನಿಧಾನ', 'ഡാറ്റാബേസ് മന്ദഗതി'],
    ['DNS failures', 'DNS विफलताएँ', 'DNS వైఫల్యాలు', 'DNS தோல்விகள்', 'DNS ವೈಫಲ್ಯಗಳು', 'DNS പരാജയങ്ങൾ'],
    ['Practise these questions', 'इन प्रश्नों का अभ्यास करें', 'ఈ ప్రశ్నలను సాధన చేయండి', 'இந்தக் கேள்விகளைப் பயிற்சி செய்யுங்கள்', 'ಈ ಪ್ರಶ್ನೆಗಳನ್ನು ಅಭ್ಯಾಸ ಮಾಡಿ', 'ഈ ചോദ്യങ്ങൾ പരിശീലിക്കുക'],
    ['↺ Start over', '↺ फिर से शुरू करें', '↺ మళ్లీ మొదలుపెట్టండి', '↺ மீண்டும் தொடங்கு', '↺ ಮತ್ತೆ ಪ್ರಾರಂಭಿಸಿ', '↺ വീണ്ടും തുടങ്ങുക'],
    ['Back', 'वापस', 'వెనుకకు', 'பின்', 'ಹಿಂದೆ', 'പിന്നോട്ട്'],
    ['visitors', 'विज़िटर', 'సందర్శకులు', 'பார்வையாளர்கள்', 'ಸಂದರ್ಶಕರು', 'സന്ദർശകർ'],
    ['Dark', 'डार्क', 'డార్క్', 'இருள்', 'ಡಾರ್ಕ್', 'ഡാർക്ക്'],
    ['Light', 'लाइट', 'లైట్', 'ஒளி', 'ಲೈಟ್', 'ലൈറ്റ്'],
    ['Crack your next', 'अपना अगला', 'మీ తదుపరి', 'உங்கள் அடுத்த', 'ನಿಮ್ಮ ಮುಂದಿನ', 'നിങ്ങളുടെ അടുത്ത'],
    ['Platform or DevOps Engineer', 'प्लेटफ़ॉर्म या DevOps इंजीनियर', 'ప్లాట్‌ఫామ్ లేదా DevOps ఇంజినీర్', 'பிளாட்ஃபார்ம் அல்லது DevOps பொறியாளர்', 'ಪ್ಲಾಟ್‌ಫಾರ್ಮ್ ಅಥವಾ DevOps ಎಂಜಿನಿಯರ್', 'പ്ലാറ്റ്ഫോം അല്ലെങ്കിൽ DevOps എൻജിനീയർ'],
    ['interview', 'इंटरव्यू पास करें', 'ఇంటర్వ్యూను ఛేదించండి', 'நேர்காணலில் வெற்றி பெறுங்கள்', 'ಸಂದರ್ಶನವನ್ನು ಗೆಲ್ಲಿರಿ', 'ഇന്റർവ്യൂ വിജയിക്കൂ'],
    ['Platform & DevOps Engineer Interview Prep', 'प्लेटफ़ॉर्म और DevOps इंजीनियर इंटरव्यू तैयारी', 'ప్లాట్‌ఫామ్ & DevOps ఇంజినీర్ ఇంటర్వ్యూ ప్రిపరేషన్', 'பிளாட்ஃபார்ம் & DevOps பொறியாளர் நேர்காணல் தயாரிப்பு', 'ಪ್ಲಾಟ್‌ಫಾರ್ಮ್ & DevOps ಎಂಜಿನಿಯರ್ ಸಂದರ್ಶನ ತಯಾರಿ', 'പ്ലാറ്റ്ഫോം & DevOps എൻജിനീയർ ഇന്റർവ്യൂ തയ്യാറെടുപ്പ്'],
    ['3,700+ production-grade questions with real commands, architecture patterns, and Principal-level answers.', 'असली कमांड, आर्किटेक्चर पैटर्न और प्रिंसिपल-स्तर के उत्तरों के साथ 3,700+ प्रोडक्शन-ग्रेड प्रश्न।', 'నిజమైన కమాండ్లు, ఆర్కిటెక్చర్ ప్యాటర్న్లు, ప్రిన్సిపల్ స్థాయి సమాధానాలతో 3,700+ ప్రొడక్షన్-గ్రేడ్ ప్రశ్నలు.', 'உண்மையான கட்டளைகள், கட்டமைப்பு வடிவங்கள், பிரின்சிபல் நிலை பதில்களுடன் 3,700+ உற்பத்தித் தர கேள்விகள்.', 'ನಿಜವಾದ ಕಮಾಂಡ್‌ಗಳು, ಆರ್ಕಿಟೆಕ್ಚರ್ ಪ್ಯಾಟರ್ನ್‌ಗಳು ಮತ್ತು ಪ್ರಿನ್ಸಿಪಲ್ ಮಟ್ಟದ ಉತ್ತರಗಳೊಂದಿಗೆ 3,700+ ಪ್ರೊಡಕ್ಷನ್-ಗ್ರೇಡ್ ಪ್ರಶ್ನೆಗಳು.', 'യഥാർത്ഥ കമാൻഡുകൾ, ആർക്കിടെക്ചർ പാറ്റേണുകൾ, പ്രിൻസിപ്പൽ തലത്തിലുള്ള ഉത്തരങ്ങൾ എന്നിവയോടെ 3,700+ പ്രൊഡക്ഷൻ-ഗ്രേഡ് ചോദ്യങ്ങൾ.'],
    ['Total questions', 'कुल प्रश्न', 'మొత్తం ప్రశ్నలు', 'மொத்த கேள்விகள்', 'ಒಟ್ಟು ಪ್ರಶ್ನೆಗಳು', 'ആകെ ചോദ്യങ്ങൾ'],
    ['Topic guides', 'विषय गाइड', 'టాపిక్ గైడ్‌లు', 'தலைப்பு வழிகாட்டிகள்', 'ವಿಷಯ ಮಾರ್ಗದರ್ಶಿಗಳು', 'വിഷയ ഗൈഡുകൾ'],
    ['Free & offline', 'मुफ़्त और ऑफ़लाइन', 'ఉచితం & ఆఫ్‌లైన్', 'இலவசம் & ஆஃப்லைன்', 'ಉಚಿತ & ಆಫ್‌ಲೈನ್', 'സൗജന്യം & ഓഫ്‌ലൈൻ'],
    ['Login required', 'लॉगिन आवश्यक', 'లాగిన్ అవసరం', 'உள்நுழைவு தேவை', 'ಲಾಗಿನ್ ಅಗತ್ಯ', 'ലോഗിൻ ആവശ്യമാണ്'],
    ['All ({n})', 'सभी ({n})', 'అన్నీ ({n})', 'அனைத்தும் ({n})', 'ಎಲ್ಲಾ ({n})', 'എല്ലാം ({n})'],
    ['Infrastructure', 'इन्फ्रास्ट्रक्चर', 'ఇన్‌ఫ్రాస్ట్రక్చర్', 'உள்கட்டமைப்பு', 'ಇನ್‌ಫ್ರಾಸ್ಟ್ರಕ್ಚರ್', 'ഇൻഫ്രാസ്ട്രക്ചർ'],
    ['Containers', 'कंटेनर', 'కంటైనర్లు', 'கன்டெய்னர்கள்', 'ಕಂಟೈನರ್‌ಗಳು', 'കണ്ടെയ്നറുകൾ'],
    ['Cloud', 'क्लाउड', 'క్లౌడ్', 'கிளவுட்', 'ಕ್ಲೌಡ್', 'ക്ലൗഡ്'],
    ['Ops', 'ऑप्स', 'ఆప్స్', 'ஆப்ஸ்', 'ಆಪ್ಸ್', 'ഓപ്സ്'],
    ['Dev', 'डेव', 'డెవ్', 'டெவ்', 'ಡೆವ್', 'ഡെവ്'],
    ['Showing {n} guides · 3,700+ questions', '{n} गाइड दिखा रहे हैं · 3,700+ प्रश्न', '{n} గైడ్‌లు చూపుతోంది · 3,700+ ప్రశ్నలు', '{n} வழிகாட்டிகள் · 3,700+ கேள்விகள்', '{n} ಮಾರ್ಗದರ್ಶಿಗಳು · 3,700+ ಪ್ರಶ್ನೆಗಳು', '{n} ഗൈഡുകൾ · 3,700+ ചോദ്യങ്ങൾ'],
    ['{n} questions', '{n} प्रश्न', '{n} ప్రశ్నలు', '{n} கேள்விகள்', '{n} ಪ್ರಶ್ನೆಗಳು', '{n} ചോദ്യങ്ങൾ'],
    ['{n} scenarios', '{n} परिदृश्य', '{n} సన్నివేశాలు', '{n} சூழ்நிலைகள்', '{n} ಸನ್ನಿವೇಶಗಳು', '{n} സാഹചര്യങ്ങൾ'],
    ['{n} decisions', '{n} निर्णय', '{n} నిర్ణయాలు', '{n} முடிவுகள்', '{n} ನಿರ್ಧಾರಗಳು', '{n} തീരുമാനങ്ങൾ'],
    ['Open guide', 'गाइड खोलें', 'గైడ్ తెరవండి', 'வழிகாட்டியைத் திறக்கவும்', 'ಮಾರ್ಗದರ್ಶಿ ತೆರೆಯಿರಿ', 'ഗൈഡ് തുറക്കുക'],
    ['Intermediate', 'मध्यम', 'మధ్యస్థ', 'இடைநிலை', 'ಮಧ್ಯಮ', 'ഇന്റർമീഡിയറ്റ്'],
    ['Advanced', 'उन्नत', 'అధునాతన', 'மேம்பட்ட', 'ಸುಧಾರಿತ', 'അഡ്വാൻസ്ഡ്'],
    ['Expert', 'विशेषज्ञ', 'నిపుణ', 'நிபுணர்', 'ತಜ್ಞ', 'വിദഗ്ധൻ'],
    ['All levels', 'सभी स्तर', 'అన్ని స్థాయిలు', 'அனைத்து நிலைகள்', 'ಎಲ್ಲಾ ಮಟ್ಟಗಳು', 'എല്ലാ തലങ്ങളും'],
    ['NEW', 'नया', 'కొత్త', 'புதியது', 'ಹೊಸದು', 'പുതിയത്'],
    ['🔍 No guides match. Try a different keyword.', '🔍 कोई गाइड नहीं मिली। कोई दूसरा कीवर्ड आज़माएँ।', '🔍 గైడ్‌లు ఏవీ సరిపోలలేదు. వేరే కీవర్డ్ ప్రయత్నించండి.', '🔍 பொருந்தும் வழிகாட்டிகள் இல்லை. வேறு சொல்லை முயற்சிக்கவும்.', '🔍 ಯಾವುದೇ ಮಾರ್ಗದರ್ಶಿ ಹೊಂದಿಕೆಯಾಗಿಲ್ಲ. ಬೇರೆ ಕೀವರ್ಡ್ ಪ್ರಯತ್ನಿಸಿ.', '🔍 ഗൈഡുകളൊന്നും പൊരുത്തപ്പെടുന്നില്ല. മറ്റൊരു കീവേഡ് ശ്രമിക്കൂ.'],
    ['Interview mode', 'इंटरव्यू मोड', 'ఇంటర్వ్యూ మోడ్', 'நேர்காணல் முறை', 'ಸಂದರ್ಶನ ಮೋಡ್', 'ഇന്റർവ്യൂ മോഡ്'],
    ['Flashcard drill in every guide — random Q, reveal, Got it / Missed it scoring, progress bar.', 'हर गाइड में फ़्लैशकार्ड अभ्यास — रैंडम प्रश्न, उत्तर दिखाएँ, समझ गया / छूट गया स्कोरिंग, प्रोग्रेस बार।', 'ప్రతి గైడ్‌లో ఫ్లాష్‌కార్డ్ సాధన — యాదృచ్ఛిక ప్రశ్న, సమాధానం చూపు, వచ్చింది / మిస్ అయ్యింది స్కోరింగ్, ప్రోగ్రెస్ బార్.', 'ஒவ்வொரு வழிகாட்டியிலும் ஃபிளாஷ்கார்டு பயிற்சி — சீரற்ற கேள்வி, பதிலைக் காட்டு, தெரிந்தது / தவறியது மதிப்பெண், முன்னேற்றப் பட்டி.', 'ಪ್ರತಿ ಮಾರ್ಗದರ್ಶಿಯಲ್ಲಿ ಫ್ಲ್ಯಾಶ್‌ಕಾರ್ಡ್ ಅಭ್ಯಾಸ — ಯಾದೃಚ್ಛಿಕ ಪ್ರಶ್ನೆ, ಉತ್ತರ ತೋರಿಸಿ, ಗೊತ್ತಾಯಿತು / ತಪ್ಪಿತು ಸ್ಕೋರಿಂಗ್, ಪ್ರಗತಿ ಪಟ್ಟಿ.', 'ഓരോ ഗൈഡിലും ഫ്ലാഷ്കാർഡ് പരിശീലനം — റാൻഡം ചോദ്യം, ഉത്തരം കാണിക്കുക, മനസ്സിലായി / തെറ്റി സ്കോറിംഗ്, പ്രോഗ്രസ് ബാർ.'],
    ['Dark mode', 'डार्क मोड', 'డార్క్ మోడ్', 'இருள் பயன்முறை', 'ಡಾರ್ಕ್ ಮೋಡ್', 'ഡാർക്ക് മോഡ്'],
    ['One-click toggle on every guide and the portal. Saved across sessions automatically.', 'हर गाइड और पोर्टल पर एक क्लिक में बदलें। अपने-आप सेव रहता है।', 'ప్రతి గైడ్‌లో, పోర్టల్‌లో ఒక్క క్లిక్‌తో మార్చండి. ఆటోమేటిక్‌గా సేవ్ అవుతుంది.', 'ஒவ்வொரு வழிகாட்டியிலும் போர்ட்டலிலும் ஒரு கிளிக்கில் மாற்றலாம். தானாகச் சேமிக்கப்படும்.', 'ಪ್ರತಿ ಮಾರ್ಗದರ್ಶಿ ಮತ್ತು ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಒಂದು ಕ್ಲಿಕ್‌ನಲ್ಲಿ ಬದಲಿಸಿ. ತಾನಾಗಿ ಉಳಿಯುತ್ತದೆ.', 'ഓരോ ഗൈഡിലും പോർട്ടലിലും ഒറ്റ ക്ലിക്കിൽ മാറ്റാം. സ്വയമേവ സേവ് ആകും.'],
    ['Full-text search', 'पूर्ण-पाठ खोज', 'పూర్తి-పాఠ శోధన', 'முழு-உரை தேடல்', 'ಪೂರ್ಣ-ಪಠ್ಯ ಹುಡುಕಾಟ', 'പൂർണ്ണ-ടെക്സ്റ്റ് തിരയൽ'],
    ['Find any command, concept, or error message instantly inside each guide.', 'हर गाइड के अंदर कोई भी कमांड, अवधारणा या एरर संदेश तुरंत खोजें।', 'ప్రతి గైడ్‌లో ఏ కమాండ్, భావన లేదా ఎర్రర్ సందేశాన్నైనా వెంటనే కనుగొనండి.', 'ஒவ்வொரு வழிகாட்டியிலும் எந்தக் கட்டளை, கருத்து அல்லது பிழைச் செய்தியையும் உடனே கண்டறியுங்கள்.', 'ಪ್ರತಿ ಮಾರ್ಗದರ್ಶಿಯಲ್ಲಿ ಯಾವುದೇ ಕಮಾಂಡ್, ಪರಿಕಲ್ಪನೆ ಅಥವಾ ದೋಷ ಸಂದೇಶವನ್ನು ತಕ್ಷಣ ಹುಡುಕಿ.', 'ഓരോ ഗൈഡിലും ഏതു കമാൻഡും ആശയവും എറർ സന്ദേശവും ഉടൻ കണ്ടെത്തുക.'],
    ['Production answers', 'प्रोडक्शन उत्तर', 'ప్రొడక్షన్ సమాధానాలు', 'உற்பத்தி பதில்கள்', 'ಪ್ರೊಡಕ್ಷನ್ ಉತ್ತರಗಳು', 'പ്രൊഡക്ഷൻ ഉത്തരങ്ങൾ'],
    ['Real commands, architecture patterns, Principal-level context — not textbook definitions.', 'असली कमांड, आर्किटेक्चर पैटर्न, प्रिंसिपल-स्तर का संदर्भ — किताबी परिभाषाएँ नहीं।', 'నిజమైన కమాండ్లు, ఆర్కిటెక్చర్ ప్యాటర్న్లు, ప్రిన్సిపల్ స్థాయి సందర్భం — పాఠ్యపుస్తక నిర్వచనాలు కాదు.', 'உண்மையான கட்டளைகள், கட்டமைப்பு வடிவங்கள், பிரின்சிபல் நிலை சூழல் — பாடநூல் வரையறைகள் அல்ல.', 'ನಿಜವಾದ ಕಮಾಂಡ್‌ಗಳು, ಆರ್ಕಿಟೆಕ್ಚರ್ ಪ್ಯಾಟರ್ನ್‌ಗಳು, ಪ್ರಿನ್ಸಿಪಲ್ ಮಟ್ಟದ ಸಂದರ್ಭ — ಪಠ್ಯಪುಸ್ತಕದ ವ್ಯಾಖ್ಯಾನಗಳಲ್ಲ.', 'യഥാർത്ഥ കമാൻഡുകൾ, ആർക്കിടെക്ചർ പാറ്റേണുകൾ, പ്രിൻസിപ്പൽ തലത്തിലുള്ള സന്ദർഭം — പാഠപുസ്തക നിർവചനങ്ങളല്ല.'],
    ['Printable PDF guides', 'प्रिंट करने योग्य PDF गाइड', 'ప్రింట్ చేయదగిన PDF గైడ్‌లు', 'அச்சிடக்கூடிய PDF வழிகாட்டிகள்', 'ಮುದ್ರಿಸಬಹುದಾದ PDF ಮಾರ್ಗದರ್ಶಿಗಳು', 'പ്രിന്റ് ചെയ്യാവുന്ന PDF ഗൈഡുകൾ'],
    ['Every answer expanded, spoken answers and official-doc links included. Free to download and share.', 'हर उत्तर विस्तृत, बोले जाने वाले उत्तर और आधिकारिक डॉक्स लिंक सहित। डाउनलोड और शेयर करना मुफ़्त।', 'ప్రతి సమాధానం విస్తరించి, స్పోకెన్ సమాధానాలు, అధికారిక డాక్స్ లింకులతో. డౌన్‌లోడ్, షేర్ ఉచితం.', 'ஒவ்வொரு பதிலும் விரிவாக, பேச்சுப் பதில்கள் மற்றும் அதிகாரப்பூர்வ ஆவண இணைப்புகளுடன். பதிவிறக்கவும் பகிரவும் இலவசம்.', 'ಪ್ರತಿ ಉತ್ತರ ವಿಸ್ತರಿಸಿ, ಮಾತಿನ ಉತ್ತರಗಳು ಮತ್ತು ಅಧಿಕೃತ ಡಾಕ್ಸ್ ಲಿಂಕ್‌ಗಳೊಂದಿಗೆ. ಡೌನ್‌ಲೋಡ್ ಮತ್ತು ಹಂಚಿಕೆ ಉಚಿತ.', 'ഓരോ ഉത്തരവും വിപുലീകരിച്ച്, സ്പോക്കൺ ഉത്തരങ്ങളും ഔദ്യോഗിക ഡോക്സ് ലിങ്കുകളും ഉൾപ്പെടെ. ഡൗൺലോഡും ഷെയറും സൗജന്യം.'],
    ['Built with ❤ by', '❤ के साथ बनाया:', '❤తో రూపొందించినది:', '❤ உடன் உருவாக்கியவர்:', '❤ ನೊಂದಿಗೆ ರೂಪಿಸಿದವರು:', '❤ യോടെ നിർമ്മിച്ചത്:'],
    ['· Free forever · No login · No ads · No cookies · Anonymous visit counter only', '· हमेशा मुफ़्त · लॉगिन नहीं · विज्ञापन नहीं · कुकीज़ नहीं · केवल अनाम विज़िट काउंटर', '· ఎల్లప్పుడూ ఉచితం · లాగిన్ లేదు · ప్రకటనలు లేవు · కుకీలు లేవు · అనామక సందర్శన కౌంటర్ మాత్రమే', '· எப்போதும் இலவசம் · உள்நுழைவு இல்லை · விளம்பரங்கள் இல்லை · குக்கீகள் இல்லை · பெயரற்ற வருகை கணக்கு மட்டும்', '· ಯಾವಾಗಲೂ ಉಚಿತ · ಲಾಗಿನ್ ಇಲ್ಲ · ಜಾಹೀರಾತುಗಳಿಲ್ಲ · ಕುಕೀಗಳಿಲ್ಲ · ಅನಾಮಧೇಯ ಭೇಟಿ ಕೌಂಟರ್ ಮಾತ್ರ', '· എന്നും സൗജന്യം · ലോഗിൻ വേണ്ട · പരസ്യങ്ങളില്ല · കുക്കികളില്ല · അജ്ഞാത സന്ദർശക കൗണ്ടർ മാത്രം'],
    ['← Portal', '← पोर्टल', '← పోర్టల్', '← போர்ட்டல்', '← ಪೋರ್ಟಲ್', '← പോർട്ടൽ'],
    ['Print', 'प्रिंट', 'ప్రింట్', 'அச்சிடு', 'ಮುದ್ರಿಸಿ', 'പ്രിന്റ്'],
    ['Questions', 'प्रश्न', 'ప్రశ్నలు', 'கேள்விகள்', 'ಪ್ರಶ್ನೆಗಳು', 'ചോദ്യങ്ങൾ'],
    ['{n} questions · spoken answers included', '{n} प्रश्न · बोले जाने वाले उत्तर शामिल', '{n} ప్రశ్నలు · స్పోకెన్ సమాధానాలు చేర్చబడ్డాయి', '{n} கேள்விகள் · பேச்சுப் பதில்கள் உள்ளடக்கம்', '{n} ಪ್ರಶ್ನೆಗಳು · ಮಾತಿನ ಉತ್ತರಗಳು ಸೇರಿವೆ', '{n} ചോദ്യങ്ങൾ · സ്പോക്കൺ ഉത്തരങ്ങൾ ഉൾപ്പെടുന്നു'],
    ['Core operations', 'कोर ऑपरेशन्स', 'కోర్ ఆపరేషన్లు', 'முக்கிய செயல்பாடுகள்', 'ಕೋರ್ ಕಾರ್ಯಾಚರಣೆಗಳು', 'കോർ ഓപ്പറേഷൻസ്'],
    ['Production scenarios', 'प्रोडक्शन परिदृश्य', 'ప్రొడక్షన్ సన్నివేశాలు', 'உற்பத்தி சூழ்நிலைகள்', 'ಪ್ರೊಡಕ್ಷನ್ ಸನ್ನಿವೇಶಗಳು', 'പ്രൊഡക്ഷൻ സാഹചര്യങ്ങൾ'],
    ['Viewed', 'देखे गए', 'చూసినవి', 'பார்த்தவை', 'ವೀಕ್ಷಿಸಿದ್ದು', 'കണ്ടത്'],
    ['Showing {n} of {m} questions', '{m} में से {n} प्रश्न दिखा रहे हैं', '{m} లో {n} ప్రశ్నలు చూపుతోంది', '{m} இல் {n} கேள்விகள் காட்டப்படுகின்றன', '{m} ರಲ್ಲಿ {n} ಪ್ರಶ್ನೆಗಳನ್ನು ತೋರಿಸಲಾಗುತ್ತಿದೆ', '{m} ൽ {n} ചോദ്യങ്ങൾ കാണിക്കുന്നു'],
    ['Showing {n} questions', '{n} प्रश्न दिखा रहे हैं', '{n} ప్రశ్నలు చూపుతోంది', '{n} கேள்விகள் காட்டப்படுகின்றன', '{n} ಪ್ರಶ್ನೆಗಳನ್ನು ತೋರಿಸಲಾಗುತ್ತಿದೆ', '{n} ചോദ്യങ്ങൾ കാണിക്കുന്നു'],
    ['Question {i} of {n}', 'प्रश्न {i} / {n}', 'ప్రశ్న {i} / {n}', 'கேள்வி {i} / {n}', 'ಪ್ರಶ್ನೆ {i} / {n}', 'ചോദ്യം {i} / {n}'],
    ['Reveal answer', 'उत्तर दिखाएँ', 'సమాధానం చూపండి', 'பதிலைக் காட்டு', 'ಉತ್ತರ ತೋರಿಸಿ', 'ഉത്തരം കാണിക്കുക'],
    ['Got it', 'समझ गया', 'వచ్చింది', 'தெரிந்தது', 'ಗೊತ್ತಾಯಿತು', 'മനസ്സിലായി'],
    ['Missed it', 'छूट गया', 'మిస్ అయ్యింది', 'தவறியது', 'ತಪ್ಪಿತು', 'തെറ്റി'],
    ['Stop', 'रोकें', 'ఆపు', 'நிறுத்து', 'ನಿಲ್ಲಿಸಿ', 'നിർത്തുക'],
    ['Search guides…', 'गाइड खोजें…', 'గైడ్‌లు వెతకండి…', 'வழிகாட்டிகளைத் தேடு…', 'ಮಾರ್ಗದರ್ಶಿಗಳನ್ನು ಹುಡುಕಿ…', 'ഗൈഡുകൾ തിരയുക…'],
    ['Search questions and answers...', 'प्रश्न और उत्तर खोजें...', 'ప్రశ్నలు, సమాధానాలు వెతకండి...', 'கேள்விகள், பதில்களைத் தேடு...', 'ಪ್ರಶ್ನೆಗಳು, ಉತ್ತರಗಳನ್ನು ಹುಡುಕಿ...', 'ചോദ്യങ്ങളും ഉത്തരങ്ങളും തിരയുക...'],
    ['Download the printable PDF of this guide', 'इस गाइड का प्रिंट योग्य PDF डाउनलोड करें', 'ఈ గైడ్ ప్రింట్ PDF డౌన్‌లోడ్ చేయండి', 'இந்த வழிகாட்டியின் PDF ஐப் பதிவிறக்கு', 'ಈ ಮಾರ್ಗದರ್ಶಿಯ PDF ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ', 'ഈ ഗൈഡിന്റെ PDF ഡൗൺലോഡ് ചെയ്യുക'],
    ['Print this guide with every answer expanded', 'हर उत्तर विस्तृत करके यह गाइड प्रिंट करें', 'ప్రతి సమాధానం విస్తరించి ఈ గైడ్ ప్రింట్ చేయండి', 'ஒவ்வொரு பதிலையும் விரித்து இந்த வழிகாட்டியை அச்சிடு', 'ಪ್ರತಿ ಉತ್ತರ ವಿಸ್ತರಿಸಿ ಈ ಮಾರ್ಗದರ್ಶಿ ಮುದ್ರಿಸಿ', 'ഓരോ ഉത്തരവും വിപുലീകരിച്ച് ഈ ഗൈഡ് പ്രിന്റ് ചെയ്യുക'],
    ['Has a spoken answer', 'बोला जाने वाला उत्तर है', 'స్పోకెన్ సమాధానం ఉంది', 'பேச்சுப் பதில் உள்ளது', 'ಮಾತಿನ ಉತ್ತರ ಇದೆ', 'സ്പോക്കൺ ഉത്തരം ഉണ്ട്'],
    ['Spoken answer · ~{n} s', 'बोला जाने वाला उत्तर · ~{n} से', 'స్పోకెన్ సమాధానం · ~{n} సె', 'பேச்சுப் பதில் · ~{n} வி', 'ಮಾತಿನ ಉತ್ತರ · ~{n} ಸೆ', 'സ്പോക്കൺ ഉത്തരം · ~{n} സെ'],
    ['Practice', 'अभ्यास', 'సాధన', 'பயிற்சி', 'ಅಭ್ಯಾಸ', 'പരിശീലിക്കുക'],
    ['Practice again', 'फिर अभ्यास करें', 'మళ్ళీ సాధన', 'மீண்டும் பயிற்சி', 'ಮತ್ತೆ ಅಭ್ಯಾಸ', 'വീണ്ടും പരിശീലിക്കുക'],
    ['Show answer', 'उत्तर दिखाएँ', 'సమాధానం చూపండి', 'பதிலைக் காட்டு', 'ಉತ್ತರ ತೋರಿಸಿ', 'ഉത്തരം കാണിക്കുക'],
    ['Hide answer', 'उत्तर छिपाएँ', 'సమాధానం దాచండి', 'பதிலை மறை', 'ಉತ್ತರ ಮರೆಮಾಡಿ', 'ഉത്തരം മറയ്ക്കുക'],
    ['Listen', 'सुनें', 'వినండి', 'கேள்', 'ಆಲಿಸಿ', 'കേൾക്കുക'],
    ['Stop & compare', 'रोकें और तुलना करें', 'ఆపి పోల్చండి', 'நிறுத்தி ஒப்பிடு', 'ನಿಲ್ಲಿಸಿ ಹೋಲಿಸಿ', 'നിർത്തി താരതമ്യം ചെയ്യുക'],
    ['Speak your own answer out loud first (target 60–90 s), then compare.', 'पहले अपना उत्तर ज़ोर से बोलें (लक्ष्य 60–90 सेकंड), फिर तुलना करें।', 'ముందు మీ సమాధానం బిగ్గరగా చెప్పండి (లక్ష్యం 60–90 సె), తర్వాత పోల్చండి.', 'முதலில் உங்கள் பதிலை உரக்கச் சொல்லுங்கள் (இலக்கு 60–90 வி), பிறகு ஒப்பிடுங்கள்.', 'ಮೊದಲು ನಿಮ್ಮ ಉತ್ತರವನ್ನು ಗಟ್ಟಿಯಾಗಿ ಹೇಳಿ (ಗುರಿ 60–90 ಸೆ), ನಂತರ ಹೋಲಿಸಿ.', 'ആദ്യം നിങ്ങളുടെ ഉത്തരം ഉറക്കെ പറയൂ (ലക്ഷ്യം 60–90 സെ), തുടർന്ന് താരതമ്യം ചെയ്യൂ.'],
    ['Likely follow-ups', 'संभावित अनुवर्ती प्रश्न', 'సంభావ్య తదుపరి ప్రశ్నలు', 'சாத்தியமான தொடர் கேள்விகள்', 'ಸಂಭಾವ್ಯ ಅನುಸರಣಾ ಪ್ರಶ್ನೆಗಳು', 'സാധ്യതയുള്ള തുടർചോദ്യങ്ങൾ'],
    ['You spoke for {t} — a bit short. Add a concrete example or command.', 'आप {t} बोले — थोड़ा छोटा। कोई ठोस उदाहरण या कमांड जोड़ें।', 'మీరు {t} మాట్లాడారు — కొంచెం చిన్నది. ఒక స్పష్టమైన ఉదాహరణ లేదా కమాండ్ జోడించండి.', 'நீங்கள் {t} பேசினீர்கள் — சற்றுக் குறைவு. ஒரு உறுதியான எடுத்துக்காட்டு அல்லது கட்டளையைச் சேர்க்கவும்.', 'ನೀವು {t} ಮಾತನಾಡಿದಿರಿ — ಸ್ವಲ್ಪ ಚಿಕ್ಕದು. ಒಂದು ಸ್ಪಷ್ಟ ಉದಾಹರಣೆ ಅಥವಾ ಕಮಾಂಡ್ ಸೇರಿಸಿ.', 'നിങ്ങൾ {t} സംസാരിച്ചു — അൽപ്പം ചെറുത്. ഒരു കൃത്യമായ ഉദാഹരണമോ കമാൻഡോ ചേർക്കൂ.'],
    ['You spoke for {t} — right in the 60–90 s window.', 'आप {t} बोले — ठीक 60–90 सेकंड के दायरे में।', 'మీరు {t} మాట్లాడారు — సరిగ్గా 60–90 సె పరిధిలో.', 'நீங்கள் {t} பேசினீர்கள் — சரியாக 60–90 வி வரம்பில்.', 'ನೀವು {t} ಮಾತನಾಡಿದಿರಿ — ಸರಿಯಾಗಿ 60–90 ಸೆ ವ್ಯಾಪ್ತಿಯಲ್ಲಿ.', 'നിങ്ങൾ {t} സംസാരിച്ചു — കൃത്യം 60–90 സെ പരിധിയിൽ.'],
    ['You spoke for {t} — over 90 s. Lead with the conclusion and trim detail.', 'आप {t} बोले — 90 सेकंड से अधिक। निष्कर्ष से शुरू करें और विवरण घटाएँ।', 'మీరు {t} మాట్లాడారు — 90 సె దాటింది. ముగింపుతో ప్రారంభించి వివరాలు తగ్గించండి.', 'நீங்கள் {t} பேசினீர்கள் — 90 வி மேல். முடிவுடன் தொடங்கி விவரங்களைக் குறைக்கவும்.', 'ನೀವು {t} ಮಾತನಾಡಿದಿರಿ — 90 ಸೆ ಮೀರಿದೆ. ತೀರ್ಮಾನದಿಂದ ಆರಂಭಿಸಿ ವಿವರ ಕಡಿಮೆ ಮಾಡಿ.', 'നിങ്ങൾ {t} സംസാരിച്ചു — 90 സെ കടന്നു. നിഗമനത്തോടെ തുടങ്ങി വിശദാംശങ്ങൾ കുറയ്ക്കൂ.'],
    ['Official docs', 'आधिकारिक दस्तावेज़', 'అధికారిక డాక్యుమెంటేషన్', 'அதிகாரப்பூர்வ ஆவணங்கள்', 'ಅಧಿಕೃತ ಡಾಕ್ಯುಮೆಂಟೇಶನ್', 'ഔദ്യോഗിക ഡോക്യുമെന്റേഷൻ'],
    ['Start here (official docs)', 'यहाँ से शुरू करें (आधिकारिक दस्तावेज़)', 'ఇక్కడ ప్రారంభించండి (అధికారిక డాక్స్)', 'இங்கே தொடங்குங்கள் (அதிகாரப்பூர்வ ஆவணங்கள்)', 'ಇಲ್ಲಿಂದ ಆರಂಭಿಸಿ (ಅಧಿಕೃತ ಡಾಕ್ಸ್)', 'ഇവിടെ തുടങ്ങാം (ഔദ്യോഗിക ഡോക്സ്)'],
    ['Link wrong or moved?', 'लिंक गलत या हट गया?', 'లింక్ తప్పు లేదా మారిందా?', 'இணைப்பு தவறா அல்லது மாறிவிட்டதா?', 'ಲಿಂಕ್ ತಪ್ಪು ಅಥವಾ ಸ್ಥಳಾಂತರವೇ?', 'ലിങ്ക് തെറ്റോ മാറിയതോ?'],
    ['Report it', 'रिपोर्ट करें', 'నివేదించండి', 'புகாரளி', 'ವರದಿ ಮಾಡಿ', 'റിപ്പോർട്ട് ചെയ്യുക']
  ];

  var KEY = 'ekn-lang', lang = 'en', IDX = { hi: 1, te: 2, ta: 3, kn: 4, ml: 5 };
  var exact = Object.create(null), patterns = [];
  function norm(s) { return s.replace(/\s+/g, ' ').trim(); }
  function esc(s) { return s.replace(/[.*+?^$()|[\]\\]/g, '\\$&'); }
  ROWS.forEach(function (r) {
    var k = norm(r[0]);
    if (/\{[a-z]\}/.test(k)) {
      var names = [];
      var src = esc(k).replace(/\{([a-z])\}/g, function (_, n) { names.push(n); return '(.+?)'; });
      patterns.push({ re: new RegExp('^' + src + '$'), names: names, row: r });
    } else exact[k] = r;
  });
  patterns.sort(function (a, b) { return b.row[0].length - a.row[0].length; });   // most specific pattern first
  var PREFIX = /^([^\p{L}\p{N}{(]*)(.*)$/u;

  function pick(row, vars) {
    var t = row[IDX[lang]]; if (!t) return null;
    return vars ? t.replace(/\{([a-z])\}/g, function (_, n) { return vars[n] != null ? vars[n] : ''; }) : t;
  }
  function lookup(text) {            // returns translated text or null
    var n = norm(text); if (!n) return null;
    var r = exact[n]; if (r) return pick(r);
    var pre = '', core = n, m = n.match(PREFIX);
    if (m && m[1].trim()) { pre = m[1].trim() + ' '; core = m[2].trim(); r = exact[core]; if (r) return pre + pick(r); }
    for (var i = 0; i < patterns.length; i++) {
      var p = patterns[i], mm = n.match(p.re), pm = null;
      if (!mm && pre) { pm = core.match(p.re); }
      var hit = mm || pm; if (!hit) continue;
      var vars = {}; p.names.forEach(function (nm, j) { vars[nm] = hit[j + 1]; });
      return (mm ? '' : pre) + pick(p.row, vars);
    }
    return null;
  }

  var state = new WeakMap();
  var SKIP = 'script,style,pre,code,textarea,.q-title,.sp-text,.sp-follow li,.lang-pick';
  function skip(el) {
    if (!el || el.closest(SKIP)) return true;
    var body = el.closest('.q-body');
    return !!body && !el.closest('.sp-block,.docs-block');
  }
  function doText(node) {
    var el = node.parentElement; if (skip(el)) return;
    var s = state.get(node), cur = node.nodeValue;
    if (s && cur === s.set && s.lang === lang) return;
    var base = (s && cur === s.set) ? s.orig : cur;
    if (lang === 'en') { if (s && cur === s.set) { node.nodeValue = s.orig; state.delete(node); } return; }
    var t = lookup(base);
    if (t == null) { if (s) state.delete(node); return; }
    var lead = base.match(/^\s*/)[0], trail = base.match(/\s*$/)[0];
    var out = lead + t + trail;
    state.set(node, { orig: base, set: out, lang: lang });
    node.nodeValue = out;
  }
  var ATTRS = ['placeholder', 'title', 'aria-label'];
  function doAttrs(el) {
    if (skip(el.parentElement) && !el.matches('.lang-pick')) { /* attributes inside answers are content */ }
    ATTRS.forEach(function (a) {
      if (!el.hasAttribute(a)) return;
      var ok = 'data-i18n-' + a, orig = el.getAttribute(ok);
      var cur = el.getAttribute(a);
      if (orig == null) { orig = cur; }
      else if (lang !== 'en' && el.getAttribute(ok + '-set') !== cur) { orig = cur; } // changed by page script
      if (lang === 'en') { if (el.hasAttribute(ok)) { el.setAttribute(a, orig); el.removeAttribute(ok); el.removeAttribute(ok + '-set'); } return; }
      var t = lookup(orig);
      if (t == null) { return; }
      el.setAttribute(ok, orig); el.setAttribute(ok + '-set', t); el.setAttribute(a, t);
    });
  }
  function walk(root) {
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1) return;
    if (root.matches && root.matches('script,style')) return;
    doAttrs(root);
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null), n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) doText(n); else if (!n.matches('script,style')) doAttrs(n); }
  }

  var pending = false, queue = [];
  var mo = new MutationObserver(function (muts) {
    muts.forEach(function (m) {
      if (m.type === 'characterData') queue.push(m.target);
      else if (m.type === 'childList') m.addedNodes.forEach(function (n) { queue.push(n); });
      else if (m.type === 'attributes') queue.push(m.target);
    });
    if (!pending) { pending = true; requestAnimationFrame(flush); }
  });
  function flush() {
    pending = false; var q = queue; queue = [];
    mo.disconnect();
    q.forEach(function (n) { if (n.isConnected) { if (n.nodeType === 1 && !n.childNodes.length) doAttrs(n); else walk(n); } });
    observe();
  }
  function observe() { mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS }); }

  function apply(l) {
    lang = IDX[l] ? l : 'en';
    try { localStorage.setItem(KEY, lang); } catch (e) { }
    document.documentElement.lang = lang;
    mo.disconnect(); walk(document.body); if (lang !== 'en') observe();   // English needs no observer, which keeps big guides fast
    var sel = document.querySelector('.lang-pick'); if (sel && sel.value !== lang) sel.value = lang;
  }

  function build() {
    var pre = document.querySelector('select.lang-pick'), sel = pre || document.createElement('select');   // tools/inject_ui.mjs ships a static one so the header never shifts
    if (!pre) { sel.className = 'lang-pick'; sel.setAttribute('aria-label', 'Language'); }
    if (!sel.options.length) LANGS.forEach(function (l) { var o = document.createElement('option'); o.value = l[0]; o.textContent = l[1]; sel.appendChild(o); });
    sel.addEventListener('change', function () { apply(sel.value); });
    var st = document.createElement('style');
    st.textContent = '.lang-pick{font:inherit;font-size:12px;padding:5px 8px;border-radius:8px;border:1px solid #d6d6cc;background:#fff;color:#444;cursor:pointer;max-width:110px}' +
      'body.dark .lang-pick{background:#1a1d1f;color:#ddd;border-color:#2e3235}' +
      '.lang-pick.fixed{position:fixed;top:8px;right:8px;z-index:2000}' +
      '@media print{.lang-pick{display:none}}';
    document.head.appendChild(st);
    var anchor = document.getElementById('dm-btn') || document.getElementById('dm') || document.getElementById('theme');
    if (pre) { }
    else if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(sel, anchor);
    else { sel.classList.add('fixed'); document.body.appendChild(sel); }
    document.documentElement.classList.add('ih-hdr-ready');
    return sel;
  }

  function init() {
    var sel = build(), saved = null;
    try { saved = new URLSearchParams(location.search).get('lang') || localStorage.getItem(KEY); } catch (e) { }
    if (saved && IDX[saved]) { sel.value = saved; apply(saved); }
    window.EknI18n = { set: apply, get: function () { return lang; } };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
