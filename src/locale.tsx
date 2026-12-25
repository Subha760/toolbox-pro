import React,{createContext,useContext,useEffect,useState} from "react";
import {TOOL_TITLES, TOOL_DESCRIPTIONS} from "./catalog-locales";
import type {ToolConfig} from "./catalog";
export type Language="en"|"hi"|"bn";
const dictionary={
 home:["Home","होम","হোম"],tools:["Tools","टूल्स","টুলস"],daily:["Daily life","दैनिक जीवन","দৈনন্দিন জীবন"],guides:["Guides","मार्गदर्शिका","নির্দেশিকা"],saved:["Saved tools","सहेजे गए टूल्स","সংরক্ষিত টুলস"],space:["My space & backups","मेरा स्थान और बैकअप","আমার স্পেস ও ব্যাকআপ"],find:["Find a tool…","टूल खोजें…","টুল খুঁজুন…"],headline:["Make room for","समय निकालें","সময় রাখুন"],headline2:["the good stuff.","अच्छी चीज़ों के लिए।","ভালো কিছুর জন্য।"],intro:["Resize a photo, merge a PDF, plan your day. Practical tools that get out of your way.","फ़ोटो का आकार बदलें, PDF जोड़ें और दिन की योजना बनाएं। रोज़मर्रा के उपयोगी टूल्स।","ছবির আকার বদলান, PDF জুড়ুন, দিন সাজান। দৈনন্দিন কাজের উপযোগী টুলস।"],try:["Try","आज़माएं","চেষ্টা করুন"],query:["What would you like to do?","आप क्या करना चाहते हैं?","আপনি কী করতে চান?"],routine:["Build your daily routine","अपनी दिनचर्या बनाएं","নিজের রুটিন তৈরি করুন"],privacy:["Files stay on your device","फ़ाइलें आपके डिवाइस पर रहती हैं","ফাইল আপনার ডিভাইসেই থাকে"],free:["Free to use","मुफ़्त उपयोग","বিনামূল্যে ব্যবহার"],search:["Quick search","त्वरित खोज","দ্রুত অনুসন্ধান"],need:["What do you need?","आपको क्या चाहिए?","আপনার কী দরকার?"],noMatch:["No matching tools. Try a shorter phrase.","कोई टूल नहीं मिला। छोटा शब्द आज़माएं।","কোনো টুল মেলেনি। ছোট শব্দ ব্যবহার করুন।"],browse:["All tools","सभी टूल्स","সব টুলস"],reset:["Reset","रीसेट","রিসেট"],share:["Share link","लिंक साझा करें","লিংক শেয়ার করুন"],save:["Save tool","टूल सहेजें","টুল সংরক্ষণ করুন"],stored:["Saved","सहेजा गया","সংরক্ষিত"],device:["On your device","आपके डिवाइस पर","আপনার ডিভাইসে"],
 image:["Image Tools","छवि टूल्स","ছবির টুলস"],pdf:["PDF Tools","PDF टूल्स","PDF টুলস"],text:["Text Tools","टेक्स्ट टूल्स","টেক্সট টুলস"],document:["Document Tools","दस्तावेज़ टूल्स","ডকুমেন্ট টুলস"],developer:["Developer Tools","डेवलपर टूल्स","ডেভেলপার টুলস"],health:["Health Tools","स्वास्थ्य टूल्स","স্বাস্থ্য টুলস"],finance:["Finance Tools","वित्त टूल्स","অর্থ টুলস"],converter:["Unit Converters","इकाई कन्वर्टर","একক রূপান্তর"],facebook:["Facebook Tools","Facebook टूल्स","Facebook টুলস"],instagram:["Instagram Tools","Instagram टूल्स","Instagram টুলস"],youtube:["YouTube Tools","YouTube टूल्स","YouTube টুলস"],ai:["Local AI Tools","स्थानीय AI टूल्स","লোকাল AI টুলস"],utility:["Utility Tools","उपयोगी टूल्स","ইউটিলিটি টুলস"],lifestyle:["Daily Life","दैनिक जीवन","দৈনন্দিন জীবন"],media:["Audio & Video","ऑडियो और वीडियो","অডিও ও ভিডিও"],
 open:["Open tool","टूल खोलें","টুল খুলুন"],
 searchResults:["Search results","खोज परिणाम","অনুসন্ধানের ফল"],
 savedTitle:["Your saved tools","आपके सहेजे टूल","আপনার সংরক্ষিত টুল"],
 directory:["Find your next shortcut.","अपना अगला उपयोगी टूल खोजें।","পরবর্তী দরকারি টুল খুঁজুন।"],
 sort:["Sort","क्रम","সাজান"],
 featured:["Featured first","प्रमुख पहले","বিশেষ টুল আগে"],
 az:["Name A–Z","नाम A–Z","নাম A–Z"],
 recent:["Recently opened","हाल में खोले गए","সম্প্রতি খোলা"],
 noTools:["No tools found.","कोई टूल नहीं मिला।","কোনো টুল পাওয়া যায়নি।"],
 help:["A little guidance","उपयोग की जानकारी","ব্যবহারের নির্দেশনা"],
 enter:["Enter content or choose a file.","सामग्री भरें या फ़ाइल चुनें।","টেক্সট দিন বা ফাইল বাছুন।"],
 plans:["Enter your plans or values.","अपनी योजना या मान भरें।","পরিকল্পনা বা মান দিন।"],
 adjust:["Adjust the options and run the tool.","विकल्प बदलें और टूल चलाएं।","বিকল্প ঠিক করে টুল চালান।"],
 review:["Review, then save or download.","जांचें, फिर सहेजें या डाउनलोड करें।","পরীক্ষা করে সংরক্ষণ বা ডাউনলোড করুন।"],
 more:["More to explore","और टूल देखें","আরও টুল দেখুন"],
 example:["Try an example","उदाहरण आज़माएं","উদাহরণ চেষ্টা করুন"],
 explore:["Explore tools","टूल देखें","টুল দেখুন"],
 run:["Run Tool","टूल चलाएं","টুল চালান"],
 copy:["Copy","कॉपी करें","কপি করুন"],
 download:["Download","डाउनलोड करें","ডাউনলোড"],
 runStudio:["Run Studio","स्टूडियो चलाएं","স্টুডিও চালান"],
 source:["Source file","मूल फ़ाइल","মূল ফাইল"],
 export:["Review & export","जांचें और निर्यात करें","পরীক্ষা ও রপ্তানি"],
 cancel:["Cancel","रद्द करें","বাতিল"],
 saveFile:["Save file","फ़ाइल सहेजें","ফাইল সংরক্ষণ"],
 processing:["Processing…","प्रोसेस हो रहा है…","প্রসেস হচ্ছে…"],
 localNote:["Tool controls and detailed help may be in English.","कुछ टूल नियंत्रण और विस्तृत सहायता अंग्रेज़ी में हैं।","কিছু টুলের নিয়ন্ত্রণ ও বিস্তারিত সাহায্য ইংরেজিতে রয়েছে।"],
 guideRead:["Read the guide →","मार्गदर्शिका पढ़ें →","নির্দেশিকা পড়ুন →"],
 choose:["Choose a file","फ़ाइल चुनें","ফাইল বাছুন"],
 input:["Input","इनपुट","ইনপুট"],
 output:["Output","परिणाम","ফলাফল"],
} as const;
type Key=keyof typeof dictionary;
const index={en:0,hi:1,bn:2} as const;
const fallback=(key:string)=>key;
const Context=createContext<{language:Language;setLanguage:(x:Language)=>void;t:(k:string)=>string}>({language:"en",setLanguage:()=>{},t:fallback});
export function LocaleProvider({children}:{children:React.ReactNode}){
 const [language,setLanguage]=useState<Language>(()=>{try{const v=localStorage.getItem("toolinger-language");return v==="hi"||v==="bn"?v:"en";}catch{return "en";}});
 useEffect(()=>{document.documentElement.lang=language;try{localStorage.setItem("toolinger-language",language);}catch{}},[language]);
 const t=(key:string)=>Object.hasOwn(dictionary,key)?dictionary[key as Key][index[language]]:key;
 return <Context.Provider value={{language,setLanguage,t}}>{children}</Context.Provider>;
}
export function useLocale(){const context=useContext(Context);const toolName=(tool:ToolConfig)=>context.language==="en"?tool.name:TOOL_TITLES[tool.id]?.[context.language==="hi"?0:1]||tool.name;const toolDescription=(tool:ToolConfig)=>context.language==="en"?tool.description:TOOL_DESCRIPTIONS[tool.id]?.[context.language==="hi"?0:1]||tool.description;return {...context,toolName,toolDescription};}
export function LanguageSelector(){const {language,setLanguage}=useLocale();return <label className="language-selector"><span className="sr-only">Interface language</span><select aria-label="Interface language" title="Navigation and tool titles; some detailed controls remain English" value={language} onChange={e=>setLanguage(e.target.value as Language)}><option value="en">EN</option><option value="hi">हिंदी</option><option value="bn">বাংলা</option></select></label>;}
