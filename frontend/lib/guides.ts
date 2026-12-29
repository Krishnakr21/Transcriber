// The guides are in English only. Each one leads to the tools that it is about.
import type { ToolSlug } from './i18n/en';

export interface Guide {
  slug: string;
  title: string;
  meta: string;
  intro: string;
  /** A list is shown as numbered steps. */
  sections: [heading: string, ...content: (string | string[])[]][];
  tools: ToolSlug[];
}

export const GUIDES: Guide[] = [
  {
    slug: 'transcribe-whatsapp-voice-messages',
    title: 'How to Turn WhatsApp Voice Messages into Text',
    meta: 'Three ways to read a WhatsApp voice message instead of playing it: the built-in transcripts, sharing it to a website, and WhatsApp Web on a computer.',
    intro: 'Somebody sent you a voice message of four minutes and you are in a meeting, on a bus or in a class. Here are three ways to read it instead.',
    sections: [
      [
        '1. Try the transcripts inside WhatsApp',
        'WhatsApp can write voice messages itself. It works on your phone and is private, but it only knows some languages, and not every phone has it.',
        ['Open WhatsApp and go to Settings, then Chats.', 'Turn on Voice message transcripts and choose your language.', 'In a chat, press and hold a voice message and choose Transcribe.'],
        'If your language is not in the list, or the text is poor, use the next way.',
      ],
      [
        '2. Send the voice message to a website',
        'This works for more languages, and you can copy, translate or search the text afterwards.',
        ['Press and hold the voice message.', 'Press Share. On iPhone you may have to press Forward first, and then the share icon.', 'Save the file to your phone, for example in Files.', 'Open our WhatsApp Voice to Text tool and choose that file.'],
        'On Android there is a shorter way. Install our site as an app from the browser menu. After that, it appears in the list when you press Share, and the voice message opens in it directly.',
      ],
      [
        '3. Use WhatsApp Web on a computer',
        ['Open the chat in WhatsApp Web.', 'Point at the voice message, press the small arrow and choose Download.', 'Drop the downloaded .ogg file on the tool.'],
        'This is the best way if you have many messages, because you can do one after the other.',
      ],
      [
        'What about privacy?',
        'A voice message is somebody’s private conversation, so think about where you send it. In our tool you can choose Unlimited. Your own device then writes the text, and the file never goes to a server. If you choose Fast, the file goes to our server and is deleted as soon as the text is ready.',
      ],
      [
        'Why is the text sometimes wrong?',
        'Voice messages are often recorded on a street, in a car or far from the mouth. Names, addresses and numbers are the most common mistakes. If the message has a phone number, a price or a time in it, listen to that part once. You can press the time next to the line to hear only that part.',
      ],
    ],
    tools: ['whatsapp-voice-to-text', 'voice-typing'],
  },
  {
    slug: 'get-youtube-transcript',
    title: 'How to Get the Transcript of a YouTube Video',
    meta: 'How to see a transcript on YouTube itself, how to copy it without the times, and what to do when a video has no captions at all.',
    intro: 'Reading a video is faster than watching it, and you can search it. Most YouTube videos already have a transcript. You only need to know where it is.',
    sections: [
      [
        'On YouTube itself',
        ['Open the video on a computer.', 'Press “more” in the description under the video.', 'Press Show transcript. The text opens next to the video.'],
        'It is free and quick. The weak side is copying: the lines are short and broken, and there is no button to download the text.',
      ],
      [
        'With a transcript tool',
        ['Copy the link of the video.', 'Paste it into our YouTube Transcript Generator.', 'Copy the text, or download it as a Word, PDF, text or subtitle file.'],
        'The length does not matter if the video has captions. A lecture of three hours takes about as long as a clip of three minutes, because the captions are already written.',
      ],
      [
        'If the video has no captions',
        'Then somebody, or something, has to listen to it. Our tool does this with AI for the first minutes of the video. If it is your own video, use the original file with Video to Text and choose Unlimited, which has no length limit.',
      ],
      [
        'Captions from people and captions from YouTube',
        'Some channels write their captions by hand. These have commas, full stops and correct names. Most channels use the automatic captions of YouTube. These are good for clear speech, but often have no punctuation and get names wrong. Fix grammar, one of the AI buttons under the text, adds the punctuation.',
      ],
      [
        'What people do with a transcript',
        'Students search a long lecture for one word. Writers quote an interview correctly. People who learn a language read along while they listen. Channel owners turn a video into a blog post, so that Google can find it too. If you use the words of somebody else, name the video and keep the quote short.',
      ],
    ],
    tools: ['youtube-transcript', 'convert-video-to-text'],
  },
  {
    slug: 'add-subtitles-to-video',
    title: 'How to Make Subtitles for a Video for Free',
    meta: 'Make an SRT subtitle file from your video, correct it, and add it to YouTube, Facebook, LinkedIn, CapCut or VLC. With a simple explanation of SRT and VTT.',
    intro: 'Many people watch videos without sound. Subtitles keep them watching, and they help people who hear badly or are still learning the language. You need one small file, called SRT.',
    sections: [
      [
        'What is an SRT file?',
        'It is a plain text file. Each subtitle has a number, a start time, an end time and the words. You can open it in Notepad and correct it by hand. A VTT file is almost the same thing and is made for websites. If you are not sure, choose SRT.',
      ],
      [
        'Make the file',
        ['Open our Video to Text tool and choose your video.', 'Choose Unlimited if the video is long. Your own device then does the work.', 'Read the text once. Press Edit and correct names and numbers.', 'Press SRT to download the file.'],
      ],
      [
        'Add it to YouTube',
        ['Open YouTube Studio and press Subtitles.', 'Choose your video and its language.', 'Press Add, then Upload file, then With timing, and choose the SRT file.'],
        'YouTube makes automatic captions too, but your corrected file is better, because the names and special words are right.',
      ],
      [
        'Add it anywhere else',
        'Facebook and LinkedIn have a place for an SRT file when you upload a video on a computer. Many video editors can import an SRT file too, and then draw the words into the picture. Do that for Reels, TikTok and Shorts, where you cannot add a separate file. In VLC on a computer, give the SRT file the same name as the video and put it in the same folder.',
      ],
      [
        'Four rules for good subtitles',
        ['Not more than two lines at a time.', 'Leave out “um” and repeated words, but do not change the meaning.', 'Write important sounds in brackets, such as [laughs] or [door closes].', 'Watch the whole video once with the sound off. If you can follow it, the subtitles are good.'],
      ],
    ],
    tools: ['convert-video-to-text', 'youtube-transcript'],
  },
  {
    slug: 'hindi-voice-typing',
    title: 'Hindi Voice Typing on Phone and Computer',
    meta: 'How to type in Hindi by speaking: in the browser, with the phone keyboard and in Google Docs. With tips for mixed Hindi and English and for punctuation.',
    intro: 'Typing Hindi on an English keyboard is slow. Speaking is easier, and it is free on almost every phone and computer. Here is how to do it, and how to avoid the common problems.',
    sections: [
      [
        'In the browser, on any device',
        ['Open our Hindi Voice Typing page in Chrome, Edge or Safari.', 'Press the microphone and allow it.', 'Speak in Hindi. The words appear in Devanagari.', 'Copy the text to WhatsApp, Word or an online form.'],
      ],
      [
        'With the keyboard of your phone',
        'On Android, the Google keyboard (Gboard) has a microphone key. Add Hindi in the keyboard’s language settings first, and then switch to Hindi before you press the microphone. On an iPhone, add the Hindi keyboard in Settings and use the microphone key in the same way. This is best for short messages inside an app.',
      ],
      [
        'In Google Docs',
        ['Open a document in Chrome on a computer.', 'Press Tools, then Voice typing.', 'Press the language name above the microphone and choose हिन्दी.', 'Press the microphone and speak.'],
        'This is good for long documents that you want to keep in Google Drive.',
      ],
      [
        'Hindi and English in one sentence',
        'Most of us say things like “कल meeting है”. Voice typing in Hindi usually writes the English word in Devanagari, as मीटिंग. If you need Latin letters for a name or a brand, correct it at the end. If most of your text is English, choose English (India) instead of Hindi.',
      ],
      [
        'Unicode and Kruti Dev',
        'Voice typing gives you Unicode text, which works in every modern app and website. Some old typing software and a few offices still ask for the Kruti Dev font. Changing the font in Word is not enough in that case. You need a Unicode to Kruti Dev converter.',
      ],
      [
        'If it writes the wrong words',
        'Hold the phone about a hand’s width from your mouth. Speak in full sentences and not word by word, because the computer uses the other words to understand each one. Turn off the fan or the TV if you can. Check your internet connection too, because most browsers send the sound to a server to understand it.',
      ],
    ],
    tools: ['hindi-voice-typing', 'voice-typing'],
  },
  {
    slug: 'record-and-transcribe-meetings',
    title: 'How to Record and Transcribe an Online Meeting without a Bot',
    meta: 'Record Google Meet, Zoom or Teams in your browser without a bot joining the call, turn it into text and write the notes. With the rules on asking for permission.',
    intro: 'Many meeting tools send a bot into the call. Guests see an unknown name in the list and get nervous. You can also record the sound in your own browser, with no extra person in the meeting.',
    sections: [
      [
        'Ask first',
        'Tell everybody that you are recording, and why. In many countries, and in several US states, everybody in the call has to agree. It is also simply polite. One sentence is enough: “I would like to record this for my notes. Is that all right for everyone?”',
      ],
      [
        'Record the call',
        ['Open the meeting in a tab of Chrome or Edge on a computer. Google Meet, Zoom and Teams can all run in the browser.', 'Open our Meeting Recorder in another tab and press the red button.', 'Choose the tab with the meeting, and turn on the switch that shares its audio. Without it, only your own voice is recorded.', 'When the meeting is over, stop the recording and get the text.'],
        'Wear headphones. If the others come out of your speakers, your microphone hears them a second time.',
      ],
      [
        'If Zoom or Teams already recorded it',
        'Then use that file. A Zoom recording on your computer has a separate sound file ending in .m4a, which is much smaller than the video. Drop it on our Teams, Zoom & Meet Transcript tool. Choose Unlimited for a long meeting.',
      ],
      [
        'Turn the text into notes',
        ['Press Meeting notes under the text to get the main points and decisions.', 'Press To-do list to get the tasks, with names if they were said.', 'Ask a question, such as “What did we decide about the price?”', 'Read it before you send it. AI can give a task to the wrong person.'],
      ],
      [
        'How long should you keep it?',
        'A recording of your colleagues is personal data. Delete the sound when the notes are ready, and keep only the notes. Our tool saves the text only in your own browser, and you can delete it there at any time.',
      ],
    ],
    tools: ['meeting-recorder', 'teams-meeting-transcript'],
  },
  {
    slug: 'lecture-recording-to-study-notes',
    title: 'From Lecture Recording to Study Notes',
    meta: 'A simple method for students: record the lecture well, turn it into text, and make notes, flashcards and a quiz from it. Works for YouTube lectures too.',
    intro: 'You cannot listen, understand and write at the same time. Let a recording do the writing, and use your attention for understanding. Here is a method that takes about twenty minutes after each class.',
    sections: [
      [
        'Record it well',
        ['Ask the teacher if you may record. Many universities have a rule about this.', 'Sit near the front and put the phone on the desk with the microphone towards the teacher.', 'For a long lecture, use the recorder app of your phone, and turn on flight mode so that a call does not stop it.', 'Write down only two things: the time when something important is said, and what you do not understand.'],
      ],
      [
        'Turn it into text',
        'A lecture is long, so choose Unlimited in our Lecture Recorder & Notes tool. Your laptop writes the text itself, however long the lecture is. Start it, plug in the charger, and have lunch. If the lecture is on YouTube, paste the link instead. That takes a few seconds.',
      ],
      [
        'Make notes that you remember',
        ['Search the text for the times and words you wrote down, and read those parts first.', 'Press Study notes for a short version with headings.', 'Rewrite the notes in your own words. This is the step that makes you remember.', 'Press Flashcards or Quiz, and test yourself on the next day and again after a week.'],
        'Testing yourself works much better than reading the same page again. It feels harder, and that is why it helps.',
      ],
      [
        'Check the special words',
        'AI makes mistakes with formulas, names and rare terms, and those are exactly the things that come up in the exam. Compare them with your book or the slides of the teacher. Never learn a definition from a transcript only.',
      ],
    ],
    tools: ['record-lecture', 'youtube-transcript'],
  },
  {
    slug: 'better-speech-to-text',
    title: 'How to Get Better Results from Speech to Text',
    meta: 'Why AI writes the wrong words, and seven simple things that help: microphone, noise, language, speakers, file type, names and checking.',
    intro: 'Good sound gives good text. The same AI can be almost perfect with one recording and useless with another. These points make the biggest difference.',
    sections: [
      ['1. Get closer', 'Distance is the biggest problem. A cheap headset near the mouth beats an expensive microphone on the other side of the room. If two people talk, put the phone between them.'],
      ['2. Make the room quiet', 'Fans, air conditioners, traffic and music cover the quiet letters. Close the window. A room with a carpet, curtains or a bed is better than an empty room, because it has less echo.'],
      ['3. Choose the language yourself', 'Tools find the language from the first seconds. If a recording starts with music, a greeting in another language or a long silence, they can choose the wrong one. Choose the language in the list if you know it.'],
      ['4. One person at a time', 'No tool is good at two voices at the same moment. In an interview, wait a second before your next question. Turn on “Tell speakers apart” to see who said what.'],
      ['5. Use the original file', 'Every time an app sends a recording on, it can make it smaller and worse. Use the original from the phone or the recorder. The type of file, MP3, M4A or WAV, hardly matters for speech.'],
      ['6. Help with names', 'AI has never heard of your colleague or your street. Correct the first one, then use the search box to find the others.'],
      ['7. Check what matters', 'Numbers, dates, names and the word “not” change the meaning of a sentence. Press the time next to a line to hear that part again. For a contract, a medical note or a quote in a newspaper, a person must always listen to the original.'],
    ],
    tools: ['transcribe-audio-to-text', 'speaker-labels'],
  },
];
