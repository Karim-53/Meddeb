# Third-party notices

Meddeb, Copyright (c) 2026 Mohamed Karim Belaid, is licensed under the Meddeb No-Profit License 1.0
(draft): see LICENSE.md. That licence covers only Meddeb's own code, interface and documentation.

The components below are not Meddeb's work. Each one is used under its own licence or terms, which stay
in force for it; nothing in the Meddeb licence limits the rights that those licences give you. The full
licence texts are in the folder licenses/ next to this file; each entry names its file.

Checked on 2026-10-01 for the Android app 0.5, the PC app and the web repository; section 1 and the build
and test tools updated on 2026-10-17 (0.12) for the website's screenshots; py-fsrs (section 6) added on
2026-10-25 (0.16) for the Review page; QUL's tajweed rule code (section 1) added on 2026-12-25 (0.38) for the
two tajweed colour sets.

Where a component ships:

- Android app: inside the APK of Meddeb for Android.
- Android app, downloaded: fetched by the Android app when needed, not inside the APK.
- Web: in the public repository https://github.com/Karim-53/Meddeb (site: https://karim-53.github.io/Meddeb/).
- Web app: the browser version at https://karim-53.github.io/Meddeb/app/ (files under app/ of that repository).
- PC app: the PC version, run from the source repository on the user's own computer.
- Dev only: used to build, test or evaluate Meddeb; never shipped.

Contents

1. Qur'an text and data
2. Speech model
3. Recitation audio (Listen, voice commands)
4. Fonts
5. Android app: Java and Kotlin libraries
6. Android app: Python (Chaquopy)
7. Web app: Python, NumPy and the speech model's runtime in the browser
8. PC app: Python packages and fallback models (not redistributed)
9. Development only
10. Files in licenses/


## 1. Qur'an text and data

### Tanzil Quran Text (Uthmani, Simple, Simple Clean)

- Version: 1.1 (all three texts), downloaded from Tanzil in 2026; the ayah lines are unchanged.
- SPDX: CC-BY-3.0, with Tanzil's terms of use (verbatim copies only)
- Copyright: Copyright (C) 2007-2026 Tanzil Project
- Source: https://tanzil.net (updates: http://tanzil.net/updates/)
- Ships in: Android app, web app and PC app. Meddeb displays the Uthmani text; the Simple texts are the reference
  for the speech recognition. The PC app reads the three files (recite/data/quran_*.txt); the apps carry
  the word tables built from them (recite/data/quran_words.json.gz). Web: pictures of mushaf pages in
  screenshots/ (the Uthmani text as the app shows it, unchanged), credited with a link to tanzil.net
  next to them (index.html, README.md).
- Licence text: licenses/tanzil_quran_text.txt (the copyright block of each file, verbatim; in the
  source repository also recite/data/TANZIL_NOTICE.txt); CC BY 3.0:
  https://creativecommons.org/licenses/by/3.0/
- Notes: the Qur'an text may never be changed. The copyright block of the Uthmani text, exactly as Tanzil
  publishes it (the Simple and Simple Clean blocks differ only in their title line):

```
# PLEASE DO NOT REMOVE OR CHANGE THIS COPYRIGHT BLOCK
#====================================================================
#
#  Tanzil Quran Text (Uthmani, Version 1.1)
#  Copyright (C) 2007-2026 Tanzil Project
#  License: Creative Commons Attribution 3.0
#
#  This copy of the Quran text is carefully produced, highly 
#  verified and continuously monitored by a group of specialists 
#  at Tanzil Project.
#
#  TERMS OF USE:
#
#  - Permission is granted to copy and distribute verbatim copies 
#    of this text, but CHANGING IT IS NOT ALLOWED.
#
#  - This Quran text can be used in any website or application, 
#    provided that its source (Tanzil Project) is clearly indicated, 
#    and a link is made to tanzil.net to enable users to keep
#    track of changes.
#
#  - This copyright notice shall be included in all verbatim copies 
#    of the text, and shall be reproduced appropriately in all files 
#    derived from or containing substantial portion of this text.
#
#  Please check updates at: http://tanzil.net/updates/
#
#====================================================================
```

### Tanzil Quran Metadata

- Version: 1.0 (quran-data.js)
- SPDX: CC-BY-3.0
- Copyright: Copyright (C) 2008-2009 Tanzil.info
- Source: https://tanzil.net/res/text/metadata/quran-data.js
- Ships in: Android app, web app and PC app (recite/data/mushaf_meta.json: page, juz and hizb-quarter boundaries;
  adapted: converted to JSON, other tables left out)
- Licence text: licenses/tanzil_quran_text.txt (the file's header, verbatim); CC BY 3.0:
  https://creativecommons.org/licenses/by/3.0/

### Quran.com tajweed markup and chapter list

- Version: quran.com API v4 (uthmani_tajweed verses, chapters), fetched in 2026
- SPDX: NOASSERTION (no licence is published for this data)
- Copyright: Quran.com / Quran Foundation
- Source: https://quran.com , https://api.quran.com/api/v4 ; developer terms:
  https://api-docs.quran.foundation/legal/developer-terms/
- Ships in: Android app, web app and PC app (recite/data/quran_tajweed.json: the tajweed colours;
  recite/data/chapters.json: surah names and ayah counts). Web: the tajweed colours in the pictures of
  screenshots/, credited next to them
- Licence text: none published; the Quran Foundation developer terms above apply.
- Notes: credit: Quran.com / Quran Foundation. The Meddeb licence grants no right in this data. The eight colour
  values of the Simple tajweed set (0.38) are those of the coloured Hafs mushaf font shown on quran.com (QPC V4
  tajweed, COLRv1), credited to Quran.com / Quran Foundation too. No font file is shipped: only the developer
  tool tools/tajweed_font_check.py downloads that font, into the git-ignored build/tajweed_font_cache, to measure
  where its colours go.

### QUL tajweed rule code (ported)

- Version: Quranic Universal Library (QUL), branch main as read on 2026-12-25: lib/tajweed_annotation/letter_token.rb,
  word_token.rb and service.rb, and WordsUtil#split_chars_with_tashkeel of lib/words_util.rb, translated from Ruby
  to Python in Meddeb's recite/tajweed_qul.py (no QUL file or package is shipped or installed)
- SPDX: MIT
- Copyright: Copyright (c) 2024-present Tarteel, Inc
- Source: https://github.com/TarteelAI/quranic-universal-library
- Ships in: Android app (recite/tajweed_qul.py: where the colours of the Detailed tajweed set go, U1.3, 0.38);
  PC app (the same file); web app (the same file in the engine, from the web app's next export)
- Licence text: licenses/mit_qul.txt (the repository's LICENSE file, verbatim; the same text is in the docstring of
  recite/tajweed_qul.py)
- Notes: credit: Quranic Universal Library (QUL), Tarteel. The colour values of the Detailed tajweed set (0.38) are
  those of the "tajweed-new" block of the same repository's stylesheet
  app/assets/stylesheets/shared/tajweed_color_new.scss (MIT, the same licence text), unchanged; the stylesheet
  itself is not shipped. How Meddeb's reading of the ported code differs from the published one is listed in
  recite/tajweed_qul.py. This licence covers QUL's code, not its data (next entry).

### QUL Madani 15-line page layout

- Version: fetched in 2026 from api.qurancdn.com (quran.com QDC API), converted to Meddeb's word numbering
- SPDX: NOASSERTION (no licence is published for this data)
- Copyright: Quranic Universal Library (QUL, Tarteel) / Quran.com
- Source: https://qul.tarteel.ai , https://api.qurancdn.com
- Ships in: Android app, web app and PC app (recite/data/mushaf_lines.json: which words sit on which line of the
  604 pages). Web: the page layout in the pictures of screenshots/, credited next to them
- Licence text: none published. QUL states that the licence differs per resource
  (https://qul.tarteel.ai/faq); the Quran Foundation developer terms apply to the API.
- Notes: credit: QUL (Tarteel) and Quran.com. The Meddeb licence grants no right in this data.


## 2. Speech model

### fastconformer-quran (Muno459 / Quran-Lab)

- Version: Muno459/fastconformer-quran on Hugging Face, the quantised export onnx/model.q8.onnx (as served
  since 2026-09-19) and its tokens.txt
- SPDX: LicenseRef-NPL-1.1 (Quran-Lab No-Profit License 1.1)
- Copyright: Copyright (c) 2026 Muno459 / Quran-Lab
- Source: https://huggingface.co/Muno459/fastconformer-quran
- Ships in: Android app and web app (tokens.txt and the licence file); Android app and web app, downloaded
  (model.q8.onnx, fetched from the web repository at the first microphone press); Web (models/fastconformer_quran/: model.q8.onnx
  in 3 parts, with the licence file); PC app (downloaded from Hugging Face by tools/get_models.py)
- Licence text: licenses/npl_1_1_fastconformer_quran.txt (the same file travels with the model as LICENSE)
- Notes: NPL-1.1 forbids any profit by an application or service that includes the model (§3) and says that
  no commercial licence for it exists (§9). It requires no credit; it is credited anyway.

### Base model: NVIDIA stt_ar_fastconformer_hybrid_large_pcd_v1.0

- Version: v1.0
- SPDX: CC-BY-4.0
- Copyright: NVIDIA Corporation
- Source: https://huggingface.co/nvidia/stt_ar_fastconformer_hybrid_large_pcd_v1.0
- Ships in: as the base of fastconformer-quran (Android app, downloaded; Web; PC app)
- Licence text: licenses/cc_by_4_0.txt (https://creativecommons.org/licenses/by/4.0/)
- Notes: attribution: fastconformer-quran is based on stt_ar_fastconformer_hybrid_large_pcd_v1.0 by NVIDIA,
  licensed under CC BY 4.0; Muno459 modified it (fine-tuned it for Qur'anic recitation and exported it to
  ONNX) and licenses the result under NPL-1.1. The CC BY 4.0 terms cover NVIDIA's material only. The
  training data named in the model card (for example Tarteel's EveryAyah dataset) keep their own licences.


## 3. Recitation audio (Listen, voice commands)

### Recitation by Yasser Al-Dossary (EveryAyah.com)

- Version: one MP3 file per ayah, 128 kbps (folder Yasser_Ad-Dussary_128kbps, 6,236 ayat)
- SPDX: NOASSERTION. EveryAyah's surah archives say that the files may be used only under the licence of
  VerseByVerseQuran.com; the archived copy of that licence (2012) is CC BY-NC 2.5 Canada.
- Copyright: recitation by Yasser Al-Dossary; files published by EveryAyah.com (VerseByVerseQuran.com)
- Source: https://everyayah.com/data/Yasser_Ad-Dussary_128kbps/ (served through the BunnyCDN network)
- Ships in: not in the APK nor in any Meddeb repository. Android app, downloaded: Listen and the voice
  commands store the ayat they play (Listen also the rest of that surah, fetched on an unmetered network) in
  the app's own storage, for the user's own offline listening. PC app and web app: played from EveryAyah
  directly (the browser may cache them).
- Licence text: none bundled; CC BY-NC 2.5 Canada: https://creativecommons.org/licenses/by-nc/2.5/ca/
  (archived licence page:
  http://web.archive.org/web/20121021062917/http://www.versebyversequran.com/site/license)
- Notes: credit shown in Listen until v0.20: "Recitation: Yasser Al-Dossary — audio files: EveryAyah.com"; since
  v0.21 Listen plays his QuranicAudio surah files (the entry below) and these files only when one fails, while the
  voice commands, the Recite cue and the car's travel dua keep them. The files are not re-hosted; re-hosting them
  would need the rights holders' permission.

### Recitation by Yasser Salamah (EveryAyah.com)

- Version: one MP3 file per ayah, 128 kbps (folder Yaser_Salamah_128kbps, 6,236 ayat)
- SPDX: NOASSERTION. EveryAyah's surah archives say that the files may be used only under the licence of
  VerseByVerseQuran.com; the archived copy of that licence (2012) is CC BY-NC 2.5 Canada.
- Copyright: recitation by Yasser Salamah; files published by EveryAyah.com (VerseByVerseQuran.com)
- Source: https://everyayah.com/data/Yaser_Salamah_128kbps/ (served through the BunnyCDN network)
- Ships in: not in the APK nor in any Meddeb repository. Android app, downloaded: Listen, when this reciter is
  chosen, stores the ayat it plays (and the rest of that surah, fetched on an unmetered network) in the app's own
  storage, for the user's own offline listening. PC app and web app: played from EveryAyah directly (the
  browser may cache them).
- Licence text: none bundled; CC BY-NC 2.5 Canada: https://creativecommons.org/licenses/by-nc/2.5/ca/
  (archived licence page:
  http://web.archive.org/web/20121021062917/http://www.versebyversequran.com/site/license)
- Notes: credit shown in Listen until v0.21: "Recitation: Yasser Salamah — audio files: EveryAyah.com" (EveryAyah
  names the folder "Yaser Salamah"; it is his murattal, his Hadr is the archive.org entry below). Since v0.22 the
  select's "Yasser Salamah (Hadr)" plays the archive.org entry below and these files only where a surah has no Hadr
  times or a Hadr file fails, named "Recitation: Yasser Salamah (murattal) — audio files: EveryAyah.com". The files
  are not re-hosted; re-hosting them would need the rights holders' permission.

### Recitation by Mishary Alafasy (EveryAyah.com)

- Version: one MP3 file per ayah, 128 kbps (folder Alafasy_128kbps, 6,236 ayat)
- SPDX: NOASSERTION. EveryAyah's surah archives say that the files may be used only under the licence of
  VerseByVerseQuran.com; the archived copy of that licence (2012) is CC BY-NC 2.5 Canada.
- Copyright: recitation by Mishary Rashid Alafasy; files published by EveryAyah.com (VerseByVerseQuran.com)
- Source: https://everyayah.com/data/Alafasy_128kbps/ (served through the BunnyCDN network)
- Ships in: not in the APK nor in any Meddeb repository. Android app, downloaded: Listen, when this reciter is
  chosen, stores the ayat it plays (and the rest of that surah, fetched on an unmetered network) in the app's own
  storage, for the user's own offline listening. PC app and web app: played from EveryAyah directly (the
  browser may cache them).
- Licence text: none bundled; CC BY-NC 2.5 Canada: https://creativecommons.org/licenses/by-nc/2.5/ca/
  (archived licence page:
  http://web.archive.org/web/20121021062917/http://www.versebyversequran.com/site/license)
- Notes: credit shown in Listen: "Recitation: Mishary Alafasy — audio files: EveryAyah.com". The files are not
  re-hosted; re-hosting them would need the rights holders' permission.

### Recitation by Fares Abbad (EveryAyah.com)

- Version: one MP3 file per ayah, 64 kbps (folder Fares_Abbad_64kbps, 6,236 ayat)
- SPDX: NOASSERTION. EveryAyah's surah archives say that the files may be used only under the licence of
  VerseByVerseQuran.com; the archived copy of that licence (2012) is CC BY-NC 2.5 Canada.
- Copyright: recitation by Fares Abbad; files published by EveryAyah.com (VerseByVerseQuran.com); the folder's
  000_details.txt says that the audio was provided by Ebrahim Badiee (it states no licence)
- Source: https://everyayah.com/data/Fares_Abbad_64kbps/ (served through the BunnyCDN network)
- Ships in: not in the APK nor in any Meddeb repository. Android app, downloaded: Listen, when this reciter is
  chosen, stores the ayat it plays (and the rest of that surah, fetched on an unmetered network) in the app's own
  storage, for the user's own offline listening. PC app and web app: played from EveryAyah directly (the
  browser may cache them).
- Licence text: none bundled; CC BY-NC 2.5 Canada: https://creativecommons.org/licenses/by-nc/2.5/ca/
  (archived licence page:
  http://web.archive.org/web/20121021062917/http://www.versebyversequran.com/site/license)
- Notes: credit shown in Listen: "Recitation: Fares Abbad — audio files: EveryAyah.com". The files embed a
  cover picture, which Meddeb does not show. The files are not re-hosted; re-hosting them would need the
  rights holders' permission.

### Recitation by Abdul-Rahman Al-Sudais (EveryAyah.com)

- Version: one MP3 file per ayah, 64 kbps (folder Abdurrahmaan_As-Sudais_64kbps, 6,236 ayat)
- SPDX: NOASSERTION. EveryAyah's surah archives say that the files may be used only under the licence of
  VerseByVerseQuran.com; the archived copy of that licence (2012) is CC BY-NC 2.5 Canada.
- Copyright: recitation by Abdul-Rahman Al-Sudais; files published by EveryAyah.com (VerseByVerseQuran.com)
- Source: https://everyayah.com/data/Abdurrahmaan_As-Sudais_64kbps/ (served through the BunnyCDN network)
- Ships in: not in the APK nor in any Meddeb repository. Android app, downloaded: Listen, when this reciter is
  chosen (or plays in Mix), stores the ayat it plays in the app's own storage, for the user's own offline
  listening. PC app and web app: played from EveryAyah directly (the browser may cache them).
- Licence text: none bundled; CC BY-NC 2.5 Canada: https://creativecommons.org/licenses/by-nc/2.5/ca/
  (archived licence page:
  http://web.archive.org/web/20121021062917/http://www.versebyversequran.com/site/license)
- Notes: credit shown in Listen: "Recitation: Abdul-Rahman Al-Sudais — audio files: EveryAyah.com". The files
  are not re-hosted; re-hosting them would need the rights holders' permission.

### Recitation by Yasser Al-Dossary (QuranicAudio.com)

- Version: one MP3 file per surah, 128 kbps CBR (folder yasser_ad-dussary, 114 files), the same recording as
  EveryAyah's per-ayah files (cross-correlation 0.98-0.995) without their periodic ticks (#92)
- SPDX: NOASSERTION. QuranicAudio.com publishes the files for listening and download and states no licence.
- Copyright: recitation by Yasser Al-Dossary; files published by QuranicAudio.com (the files Quran Android plays)
- Source: https://download.quranicaudio.com/quran/yasser_ad-dussary/SSS.mp3
- Ships in: not in the APK nor in any Meddeb repository. Android app, downloaded: Listen, Review's play and the
  car play time ranges of these files (one per ayah, D4.10) and keep what they fetch in the app's own storage, for
  the user's own offline listening. PC app and web app: streamed from QuranicAudio directly (the browser may cache
  them). When a file cannot be fetched, the ayah plays from EveryAyah (the entry above).
- Licence text: none bundled (none published)
- Notes: credit shown in Listen: "Recitation: Yasser Al-Dossary — audio files: QuranicAudio.com (EveryAyah.com as
  the fallback)". Since v0.22 (#92) the files of 21 surahs are known to tick too (D4.12): their ticked ayat are
  never played (the archive.org entry below plays those surahs). The files are not re-hosted; re-hosting them would
  need the rights holders' permission.

### Recitation by Yasser Al-Dossary (archive.org)

- Version: one MP3 file per surah, 192 kbps (item YASSER_AL-DOSSARI_MP3_QURAN, 114 files, "المصحف المرتل",
  uploaded in 2010 from mp3quran.net): another murattal recording of his, without the ticks of the files above
- SPDX: NOASSERTION. The archive.org item is a user upload and states no licence; mp3quran.net states none either.
- Copyright: recitation by Yasser Al-Dossary; files published by mp3quran.net, uploaded to archive.org
- Source: https://archive.org/download/YASSER_AL-DOSSARI_MP3_QURAN/SSS.mp3
- Ships in: not in the APK nor in any Meddeb repository. Listen plays time ranges of these files (Meddeb's own ayah
  times, recite/data/yasser_clean_timings.json.gz) for the surahs whose QuranicAudio file ticks (D4.12, #92);
  Android keeps what it fetches in the app's own storage, for the user's own offline listening; PC app and web app:
  streamed from archive.org directly.
- Licence text: none bundled (none published)
- Notes: credit shown in Listen: "his recording on archive.org (mp3quran.net) where QuranicAudio's files tick",
  after the QuranicAudio credit above. The files are not re-hosted; re-hosting them would need the rights holders'
  permission.

### Recitation by Yasser Al-Dossary (mp3quran.net)

- Version: his murattal surah files on mp3quran.net (server r1); Meddeb plays Al-Anfal (8, 192 kbps) and Al-Hujurat
  (49, 128 kbps), two files without ticks from start to end (tools/scan_audio_ticks.py, 2026-12-20)
- SPDX: NOASSERTION. mp3quran.net states no licence.
- Copyright: recitation by Yasser Al-Dossary; files published by mp3quran.net
- Source: https://cdn.mp3quran.net/audio/yasser-dosari/r1/SSS.mp3
- Ships in: not in the APK nor in any Meddeb repository. Listen plays time ranges of these two files (Meddeb's own
  ayah times, recite/data/yasser_mp3quran_timings.json.gz), the whole surah from this one recording (#150: the
  other sources mix recordings in these surahs); Android keeps what it fetches in the app's own storage, for the
  user's own offline listening; PC app and web app: streamed from mp3quran.net directly.
- Licence text: none bundled (none published)
- Notes: credit shown in Listen: "his mp3quran.net recording for a whole surah where the others mix recordings",
  after the QuranicAudio credit above. The files are not re-hosted; re-hosting them would need the rights holders'
  permission.

### Recitation by Islam Sobhi (mp3quran.net)

- Version: one MP3 file per surah; Meddeb plays Maryam (19), https://cdn.mp3quran.net/audio/islam-sobhi/r1/019.mp3
- SPDX: NOASSERTION. mp3quran.net publishes the files for listening and download and states no licence.
- Copyright: recitation by Islam Sobhi; file published by mp3quran.net
- Source: https://cdn.mp3quran.net/audio/islam-sobhi/r1/019.mp3
- Ships in: not in the APK nor in any Meddeb repository. Listen's "Meddeb selection" plays time ranges of this
  file (Meddeb's own ayah times, D4.11); Android keeps what it fetches in the app's own storage, for the user's own
  offline listening; PC app and web app: streamed from mp3quran.net directly.
- Licence text: none bundled (none published)
- Notes: credit shown in Listen: "Recitation (Meddeb selection): Islam Sobhi (mp3quran.net)", with the selection's
  other sources. The file is not re-hosted; re-hosting it would need the rights holders' permission.

### Recitation by Mishary Alafasy (mp3quran.net)

- Version: one MP3 file per surah, 128 kbps; Meddeb plays Juz' Amma, 078.mp3 to 114.mp3 (since #142, 2026-11-30:
  the recording of the user's Juz' Amma file; EveryAyah's Alafasy files above are another recording)
- SPDX: NOASSERTION. mp3quran.net publishes the files for listening and download and states no licence.
- Copyright: recitation by Mishary Rashid Alafasy; files published by mp3quran.net
- Source: https://cdn.mp3quran.net/audio/mishary-alafasy/r1/ (078.mp3 to 114.mp3)
- Ships in: not in the APK nor in any Meddeb repository. Listen's "Meddeb selection" plays time ranges of these
  files (Meddeb's own ayah times, D4.11); Android keeps what it fetches in the app's own storage, for the user's own
  offline listening; PC app and web app: streamed from mp3quran.net directly.
- Licence text: none bundled (none published)
- Notes: credit shown in Listen: "Recitation (Meddeb selection): Mishary Alafasy (mp3quran.net)", with the
  selection's other sources. The files are not re-hosted; re-hosting them would need the rights holders' permission.

### Recitation by Yasser Salamah, Hadr (archive.org)

- Version: one MP3 file per surah, 64 kbps CBR, all 114 surahs (TvQuran.com's copy, item nordarby_20150917_1806,
  since v0.22); the same recordings as the islamway.net / TVQuran.com files the user named. Until v0.21 Meddeb played
  Taha, Yasin and Ar-Rahman from a 32 kbps transcode of them,
  https://archive.org/download/002l_2020qerqqeeeeeeeeeqeewe/ (020L.mp3, 036L.mp3, 055L.mp3)
- SPDX: NOASSERTION. The archive.org items are user uploads and state no licence.
- Copyright: recitation by Yasser Salamah (Hadr); files published by TvQuran.com, uploaded to archive.org
- Source: https://archive.org/download/nordarby_20150917_1806/SSS.mp3
- Ships in: not in the APK nor in any Meddeb repository. Listen's "Yasser Salamah (Hadr)", Mix and the "Meddeb
  selection" play time ranges of these files (Meddeb's own ayah times, D4.11); Android keeps what it fetches in the
  app's own storage, for the user's own offline listening; PC app and web app: streamed from archive.org directly.
  When a file cannot be fetched, the ayah plays from EveryAyah's Yaser_Salamah_128kbps (his murattal, the entry
  above).
- Licence text: none bundled (none published)
- Notes: credit shown in Listen: "Recitation: Yasser Salamah (Hadr) — audio files: archive.org (TvQuran.com)"; in the
  Meddeb selection "Recitation (Meddeb selection): Yasser Salamah, Hadr (archive.org)", with the selection's other
  sources. The files are not re-hosted; re-hosting them would need the rights holders' permission.

### Recitation by Yasser Al-Dossary, Al-Fatiha in maqam Kurd (Meddeb's site)

- Version: one MP3 file, 128 kbps, 43.17 s: Al-Fatiha 1:2-1:7 in maqam Kurd and the Aameen after it, cut by the user
  from the video "10 Maqams Surah Fatiha Sheikh Yasser al Dosari" (268-311 s). Since Meddeb 0.23 (#112) the file
  audio/Yasser-Al-Dussary_Al-Fatiha_Hafs_Kurd_v2.mp3: the same clip re-encoded with its level changed (+4 dB
  throughout, +3 dB more on the start of 1:2, easing out by 5 s), nothing cut or added; the Aameen is now kept at the
  end of 1:7 (the user's request), where 0.22 left it out.
- SPDX: NOASSERTION. The video states no licence.
- Copyright: recitation by Yasser Al-Dossary
- Source: https://karim-53.github.io/Meddeb/audio/Yasser-Al-Dussary_Al-Fatiha_Hafs_Kurd_v2.mp3 (Meddeb 0.22:
  audio/Yasser-Al-Dussary_Al-Fatiha_Hafs_Kurd.mp3, the clip before the change)
- Ships in: the web repository (Meddeb's site: audio/Yasser-Al-Dussary_Al-Fatiha_Hafs_Kurd.mp3, published there by the
  user, #93, kept for 0.22 installs; audio/Yasser-Al-Dussary_Al-Fatiha_Hafs_Kurd_v2.mp3, #112); not in the APK.
  Listen's "Meddeb selection" plays time ranges of it (hand-checked ayah cuts in recite/data/selection_timings.json);
  Android keeps it in the app's own storage once fetched.
- Licence text: none bundled (none published)
- Notes: credit shown in Listen: "Recitation (Meddeb selection): Yasser Al-Dossary, maqam Kurd (Meddeb's site)",
  with the selection's other sources.

### Word timings of the recitation by Yasser Al-Dossary (yasser_word_timings.json.gz)

- Version: format 1, computed in October 2026 by tools/build_word_timings.py over the 6,236 files of
  Yasser_Ad-Dussary_128kbps with fastconformer-quran (fp32 ONNX, CTC forced alignment; D4.6)
- SPDX: LicenseRef-NPL-1.1 (an output of the fastconformer-quran model: a "Derivative" in the sense of NPL-1.1
  §1) AND NOASSERTION (derived from the EveryAyah audio files, CC BY-NC 2.5 Canada, see the entry above)
- Copyright: computed by Meddeb from the recitation by Yasser Al-Dossary (files published by EveryAyah.com /
  VerseByVerseQuran.com) with fastconformer-quran by Muno459 / Quran-Lab
- Source: tools/build_word_timings.py (source repository) over
  https://everyayah.com/data/Yasser_Ad-Dussary_128kbps/
- Ships in: Android app and web app (recite/data/yasser_word_timings.json.gz, about 0.2 MB) and PC app (source
  repository). No audio: the start of every word inside each ayah file, in centiseconds, which the voice
  commands use to play the reciter's word, the rest of the ayah or the ayah up to the cursor (X2.15).
- Licence text: licenses/npl_1_1_fastconformer_quran.txt (the model's licence, under which the file is shipped);
  CC BY-NC 2.5 Canada: https://creativecommons.org/licenses/by-nc/2.5/ca/ (none bundled)
- Notes: shipped non-commercially, with no profit (NPL-1.1 §3 and the audio's NonCommercial term), with both
  credits: the model (fastconformer-quran by Muno459, NPL-1.1) and the recitation ("Recitation: Yasser
  Al-Dossary — audio files: EveryAyah.com", VerseByVerseQuran.com). The QDC (quran.com) and QUL segments
  used only to calibrate the boundary rule are not shipped (Quran Foundation developer terms; no stated
  licence).

### Ayah timings of the recitation by Yasser Al-Dossary in QuranicAudio's files (yasser_qa_timings.json.gz)

- Version: format 1, built on 2026-11-01 by tools/build_qa_timings.py (D4.10, #92)
- SPDX: NOASSERTION (converted from Quran Android's timings database, which states no licence)
- Copyright: the ayah and word times of Quran Android (quran.com's Android app) for Yasser Al-Dossary's
  QuranicAudio files; 13 wrong ayah times corrected by rule by Meddeb
- Source: https://files.quran.app/hafs/databases/audio/yasser_dussary.zip (SQLite table timings), converted by
  tools/build_qa_timings.py (source repository); the files' lengths from QuranicAudio's headers
- Ships in: Android app and web app (recite/data/yasser_qa_timings.json.gz, about 0.3 MB) and PC app (source
  repository). No audio: per surah the basmala's and each ayah's start and end and the word starts, in ms of the
  surah file, which Listen uses to play one ayah of the surah file and to fade on a word.
- Licence text: none bundled (none published)
- Notes: credit: "audio: QuranicAudio.com", timings from Quran Android. The database itself is not shipped.

### Ayah timings of the Meddeb selection's surah files (selection_timings.json)

- Version: format 1, computed on 2026-11-01 by tools/build_selection_timings.py (D4.11, #93): Islam Sobhi's Maryam
  (mp3quran.net) and Yasser Salamah's Hadr Taha, Yasin and Ar-Rahman (archive.org); since 2026-11-30 (#142) also
  Mishary Alafasy's Juz' Amma, 78-114 (mp3quran.net)
- SPDX: LicenseRef-NPL-1.1 (computed with Meddeb's live tracker on the fastconformer-quran model: an output of
  the model, a "Derivative" in the sense of NPL-1.1 §1) AND NOASSERTION (derived from the audio files, see the
  entries above)
- Copyright: computed by Meddeb from the recitations by Islam Sobhi, Yasser Salamah and Mishary Alafasy with
  fastconformer-quran by Muno459 / Quran-Lab
- Source: tools/build_selection_timings.py (source repository) over the files named in the entries above
- Ships in: Android app and web app (recite/data/selection_timings.json, about 215 KB) and PC app (source
  repository). No audio: each ayah's and the basmala's start and end in ms of the surah file.
- Licence text: licenses/npl_1_1_fastconformer_quran.txt (the model's licence, under which the file is shipped)
- Notes: shipped non-commercially, with no profit (NPL-1.1 §3), with the credits of the model (fastconformer-quran
  by Muno459, NPL-1.1) and of the recitations (mp3quran.net, archive.org).


## 4. Fonts

The fonts are the Google Fonts subsets (woff2), unmodified, in d04_meddeb/static/fonts/ with their licence
files (tools/fetch_fonts.py). Under the SIL Open Font License they stay under that licence and may not be
sold by themselves.

### Amiri Quran

- Version: v19 (Google Fonts)
- SPDX: OFL-1.1
- Copyright: Copyright 2010-2022 The Amiri Quran Project Authors (https://github.com/aliftype/amiri)
- Source: https://github.com/aliftype/amiri , https://fonts.google.com/specimen/Amiri+Quran
- Ships in: Android app, web app, PC app (the Qur'anic text)
- Licence text: licenses/ofl_amiri_quran.txt

### Noto Naskh Arabic

- Version: v44 (Google Fonts), weights 400 and 600
- SPDX: OFL-1.1
- Copyright: Copyright 2022 The Noto Project Authors (https://github.com/notofonts/arabic)
- Source: https://github.com/notofonts/arabic , https://fonts.google.com/noto/specimen/Noto+Naskh+Arabic
- Ships in: Android app, web app, PC app (Arabic labels)
- Licence text: licenses/ofl_noto_naskh_arabic.txt

### Inter

- Version: v20 (Google Fonts), weights 400, 500 and 600
- SPDX: OFL-1.1
- Copyright: Copyright 2020 The Inter Project Authors (https://github.com/rsms/inter)
- Source: https://github.com/rsms/inter , https://fonts.google.com/specimen/Inter
- Ships in: Android app, web app, PC app (the interface)
- Licence text: licenses/ofl_inter.txt


## 5. Android app: Java and Kotlin libraries

### ONNX Runtime

- Version: com.microsoft.onnxruntime:onnxruntime-android 1.30.0
- SPDX: MIT
- Copyright: Copyright (c) Microsoft Corporation
- Source: https://github.com/microsoft/onnxruntime (tag v1.30.0)
- Ships in: Android app (libonnxruntime.so, libonnxruntime4j_jni.so and the Java API); PC app (the pip
  package onnxruntime 1.30.0, see section 8); the web app: onnxruntime-web (section 7)
- Licence text: licenses/mit_onnxruntime.txt; ONNX Runtime's own third-party notices (protobuf,
  flatbuffers, Eigen, abseil, ONNX and others): licenses/onnxruntime_third_party_notices.txt; the file
  META-INF/LICENSE-1DS that comes with its Java package is the Apache License 2.0 (licenses/apache_2_0.txt)

### Kotlin standard library

- Version: 2.3.21, with org.jetbrains:annotations 23.0.0 and the empty compatibility artifacts
  kotlin-stdlib-jdk7 1.8.20 and kotlin-stdlib-jdk8 1.8.20
- SPDX: Apache-2.0
- Copyright: Copyright 2010-2024 JetBrains s.r.o and respective authors and developers
- Source: https://github.com/JetBrains/kotlin
- Ships in: Android app
- Licence text: licenses/apache_2_0.txt; NOTICE: licenses/notice_kotlin.txt (reproduced below); code from
  other projects inside the standard library: licenses/kotlin_stdlib_third_party.txt
- Notes: the NOTICE file of Kotlin (Apache License 2.0, section 4(d)), verbatim:

```
   =========================================================================
   ==  NOTICE file corresponding to the section 4 d of                    ==
   ==  the Apache License, Version 2.0,                                   ==
   ==  in this case for the Kotlin Compiler distribution.                 ==
   =========================================================================

   Kotlin Compiler
   Copyright 2010-2024 JetBrains s.r.o and respective authors and developers
```

### kotlinx.coroutines

- Version: kotlinx.coroutines 1.7.3 (core and android) in the 0.5 build; the exact version of a build is in
  the APK file META-INF/kotlinx_coroutines_core.version
- SPDX: Apache-2.0
- Copyright: Copyright 2016-2021 JetBrains s.r.o and respective authors and developers
- Source: https://github.com/Kotlin/kotlinx.coroutines
- Ships in: Android app (pulled in by AndroidX lifecycle)
- Licence text: licenses/apache_2_0.txt; NOTICE: licenses/notice_kotlinx_coroutines.txt (reproduced below,
  as in the 1.7.3 release)
- Notes: the NOTICE file of kotlinx.coroutines (Apache License 2.0, section 4(d)), verbatim:

```
=========================================================================
==  NOTICE file corresponding to the section 4 d of                    ==
==  the Apache License, Version 2.0,                                   ==
==  in this case for the kotlinx.coroutines library.                   ==
=========================================================================

kotlinx.coroutines library.
Copyright 2016-2021 JetBrains s.r.o and respective authors and developers
```

### AndroidX libraries

- Version: core 1.16.0 and webkit 1.14.0, with what they and Media3 pull in (0.5 build, resolved by
  Gradle for the release APK): annotation 1.8.1, annotation-experimental 1.4.1, collection 1.4.2,
  concurrent-futures 1.2.0, arch core-common 2.2.0, arch core-runtime 2.2.0, core-viewtree 1.0.0,
  interpolator 1.0.0, lifecycle-common 2.8.0, lifecycle-runtime 2.8.0, lifecycle-service 2.8.0,
  profileinstaller 1.3.1, startup-runtime 1.1.1, tracing 1.2.0, versionedparcelable 1.1.1,
  exifinterface 1.3.6 (pulled in by Media3), androidx.media 1.7.0 (pulled in by Media3). The APK files
  META-INF/androidx.*.version give the exact versions of a build.
- SPDX: Apache-2.0
- Copyright: Copyright The Android Open Source Project
- Source: https://github.com/androidx/androidx , https://developer.android.com/jetpack/androidx
- Ships in: Android app
- Licence text: licenses/apache_2_0.txt

### AndroidX Media3

- Version: 1.11.1 (media3-exoplayer, media3-session and the modules they use: media3-common,
  media3-container, media3-datasource, media3-decoder, media3-extractor, media3-database)
- SPDX: Apache-2.0
- Copyright: Copyright The Android Open Source Project
- Source: https://github.com/androidx/media
- Ships in: Android app, from 0.5 (Listen playback, launcher shortcuts, Android Auto)
- Licence text: licenses/apache_2_0.txt

### Guava

- Version: 33.3.1-android (com.google.guava:guava, with failureaccess 1.0.2 and the empty listenablefuture
  9999.0-empty-to-avoid-conflict-with-guava), from 0.5 (needed by Media3)
- SPDX: Apache-2.0
- Copyright: Copyright (C) The Guava Authors
- Source: https://github.com/google/guava
- Ships in: Android app
- Licence text: licenses/apache_2_0.txt

### JSpecify annotations

- Version: org.jspecify:jspecify 1.0.0 (pulled in by AndroidX core and webkit)
- SPDX: Apache-2.0
- Copyright: Copyright The JSpecify Authors
- Source: https://github.com/jspecify/jspecify
- Ships in: Android app
- Licence text: licenses/apache_2_0.txt

### Chaquopy

- Version: 17.0.0 (Gradle plugin and runtime: libchaquopy_java.so, chaquopy.so, the "java" Python package)
- SPDX: MIT
- Copyright: Copyright (c) 2017-2025 Chaquo Ltd and contributors
- Source: https://github.com/chaquo/chaquopy (tag 17.0.0)
- Ships in: Android app
- Licence text: licenses/mit_chaquopy.txt


## 6. Android app: Python (Chaquopy)

### CPython

- Version: 3.12.12 (Chaquopy's Android build: libpython3.12.so and the standard library)
- SPDX: PSF-2.0
- Copyright: Copyright (c) 2001-2023 Python Software Foundation; All Rights Reserved (the full notice is in
  the licence text)
- Source: https://www.python.org , https://github.com/python/cpython (tag v3.12.12)
- Ships in: Android app. The PC app runs on the user's own Python 3.12 (not redistributed).
- Licence text: licenses/psf_2_0_cpython_3_12.txt; the software incorporated in CPython (expat, libffi,
  libmpdec, zlib, OpenSSL, SipHash, dtoa and others): licenses/cpython_3_12_incorporated_software.txt

### Libraries built into Chaquopy's Python

- Version: OpenSSL 3.0.18 (libcrypto_python.so, libssl_python.so); SQLite 3.50.4 (libsqlite3_python.so);
  bzip2 1.0.8 (module _bz2); xz / liblzma 5.4.6 (module _lzma); libffi (module _ctypes); expat and libmpdec
  (the copies in CPython 3.12.12)
- SPDX: Apache-2.0 (OpenSSL); blessing (SQLite, public domain); bzip2-1.0.6 (bzip2); LicenseRef-Public-Domain
  (liblzma 5.4.6); MIT (libffi, expat); BSD-2-Clause (libmpdec)
- Copyright: The OpenSSL Project Authors; SQLite: public domain; bzip2: Julian R Seward; liblzma: public
  domain (Lasse Collin, the Tukaani Project); libffi: Anthony Green, Red Hat, Inc. and others; expat: Thai
  Open Source Software Center Ltd, Clark Cooper and the Expat maintainers; libmpdec: Stefan Krah
- Source: https://www.openssl.org , https://sqlite.org , https://sourceware.org/bzip2/ ,
  https://tukaani.org/xz/ , https://sourceware.org/libffi/ , https://libexpat.github.io ,
  https://www.bytereef.org/mpdecimal/
- Ships in: Android app
- Licence text: licenses/apache_2_0.txt (OpenSSL); licenses/cpython_3_12_incorporated_software.txt (libffi,
  expat, libmpdec, OpenSSL). SQLite and liblzma 5.4.6 are in the public domain; the bzip2 licence asks
  only source copies to keep its notice (https://sourceware.org/bzip2/).

### Mozilla CA certificate list (cacert.pem)

- Version: the cacert.pem that Chaquopy 17.0.0 bundles for SSL certificate checks
- SPDX: MPL-2.0
- Copyright: Mozilla Foundation and contributors (Mozilla's CA certificate data)
- Source: https://wiki.mozilla.org/CA ; packaged in the format of certifi,
  https://github.com/certifi/python-certifi
- Ships in: Android app (assets/chaquopy/cacert.pem, unmodified)
- Licence text: licenses/mpl_2_0.txt
- Notes: the file is plain text and is its own Source Code Form (MPL-2.0 section 3.2).

### NumPy

- Version: 1.26.2 (Chaquopy build)
- SPDX: BSD-3-Clause (bundled code: lapack-lite BSD-3-Clause, dragon4 MIT, libdivide Zlib)
- Copyright: Copyright (c) 2005-2023, NumPy Developers
- Source: https://numpy.org , https://github.com/numpy/numpy (tag v1.26.2)
- Ships in: Android app. The PC app uses the pip package numpy 2.5.3 (section 8); the web app NumPy 2.4.6 (section 7).
- Licence text: licenses/numpy_1_26_2.txt

### OpenBLAS

- Version: 0.2.20 (Chaquopy build, used by NumPy)
- SPDX: BSD-3-Clause
- Copyright: Copyright (c) 2011-2014, The OpenBLAS Project
- Source: https://github.com/OpenMathLib/OpenBLAS
- Ships in: Android app
- Licence text: licenses/openblas_0_2_20.txt

### libgfortran

- Version: 4.9 (Chaquopy's chaquopy_libgfortran package, used by OpenBLAS)
- SPDX: GPL-3.0-or-later WITH GCC-exception-3.1
- Copyright: Copyright (C) 2002-2014 Free Software Foundation, Inc.
- Source: https://gcc.gnu.org (GCC 4.9, libgfortran/); Chaquopy's build recipe:
  https://github.com/chaquo/chaquopy/tree/master/server/pypi/packages/chaquopy-libgfortran
- Ships in: Android app
- Licence text: licenses/libgfortran_gcc_runtime_exception.txt and licenses/gpl_3_0.txt
- Notes: the GCC Runtime Library Exception 3.1 lets a program combined with this runtime library be
  conveyed under other terms (see its text); the library's source code is available at the addresses above.

### LLVM libc++

- Version: libc++ of LLVM 18 (Chaquopy's chaquopy_libcxx package, 180000)
- SPDX: Apache-2.0 WITH LLVM-exception
- Copyright: the LLVM Project contributors
- Source: https://github.com/llvm/llvm-project (libcxx/)
- Ships in: Android app
- Licence text: licenses/libcxx_apache_2_0_llvm_exception.txt

### setuptools and pyelftools (Chaquopy's bootstrap)

- Version: setuptools 68.2.2 (pkg_resources, with packaging 23.1, platformdirs 2.6.2, more_itertools 9.1.0,
  jaraco.context 4.3.0, jaraco.functools 3.6.0, jaraco.text 3.7.0, zipp 3.7.0, typing_extensions 4.4.0,
  importlib_resources 5.10.2); pyelftools 0.26 (with construct)
- SPDX: MIT (setuptools, jaraco.*, more_itertools, platformdirs, zipp, construct); Apache-2.0 OR
  BSD-2-Clause (packaging); PSF-2.0 (typing_extensions); Apache-2.0 (importlib_resources); Unlicense
  (pyelftools)
- Copyright: Jason R. Coombs (jaraco.*, zipp); Erik Rose (more_itertools); the platformdirs developers;
  Donald Stufft and individual contributors (packaging); Python Software Foundation (typing_extensions);
  Tomer Filiba and Corbin Simpson (construct); pyelftools is in the public domain
- Source: https://github.com/pypa/setuptools (tag v68.2.2), https://github.com/eliben/pyelftools (tag v0.26)
- Ships in: Android app (bootstrap.imy)
- Licence text: licenses/chaquopy_bootstrap_packages.txt; licenses/apache_2_0.txt (importlib_resources)

### py-fsrs (the FSRS-6 scheduler of the Review page)

- Version: py-fsrs v6.3.2 (fsrs/scheduler.py): its formulas and its 21 default parameters (FSRS-6),
  rewritten in Meddeb's recite/fsrs.py (no py-fsrs code or package is shipped or installed)
- SPDX: MIT
- Copyright: Copyright (c) 2022 Open Spaced Repetition
- Source: https://github.com/open-spaced-repetition/py-fsrs (tag v6.3.2)
- Ships in: Android app (recite/fsrs.py, the Review page, issue #39, 0.16); PC app (the same file); web app (the same
  file in the engine, the Review page not shown there yet)
- Licence text: licenses/mit_py_fsrs.txt


## 7. Web app: Python, NumPy and the speech model's runtime in the browser

Added on 2026-10-25 for the web app (issue #37). The web app runs the same Python engine as the Android app in
Pyodide and the same speech model (section 2, downloaded at the first recitation like the phone's) in
onnxruntime-web; the page's own code is Meddeb's (LICENSE.md). The fonts (section 4), the Qur'an data
(section 1) and the recitation audio (section 3) are the same as on the phone.

### Pyodide

- Version: 314.0.7
- SPDX: MPL-2.0
- Copyright: Copyright (c) 2019-2026 the Pyodide contributors (the project began at Mozilla)
- Source: https://pyodide.org , https://github.com/pyodide/pyodide (tag 314.0.7)
- Ships in: Web app (app/vendor/pyodide/: pyodide.mjs, pyodide.asm.mjs, pyodide.asm.wasm, python_stdlib.zip,
  pyodide-lock.json), unmodified
- Licence text: licenses/mpl_2_0.txt; the JavaScript libraries bundled in pyodide.mjs (error-stack-parser,
  stackframe: MIT): licenses/mit_stacktracejs.txt; the Emscripten runtime compiled into it:
  licenses/emscripten_runtime.txt
- Notes: the files are Pyodide's own release files, the Source Code Form is at the tag above (MPL-2.0 section 3.2).

### CPython (in Pyodide)

- Version: 3.14.2 (Pyodide's WebAssembly build: the interpreter in pyodide.asm.wasm, the standard library in
  python_stdlib.zip)
- SPDX: PSF-2.0
- Copyright: Copyright (c) 2001 Python Software Foundation; All Rights Reserved (the full notice is in the licence
  text)
- Source: https://www.python.org , https://github.com/python/cpython (tag v3.14.2)
- Ships in: Web app
- Licence text: licenses/psf_2_0_cpython_3_14.txt; the software incorporated in CPython (expat, libffi, libmpdec,
  zlib, HACL*, SipHash, dtoa and others): licenses/cpython_3_14_incorporated_software.txt

### Libraries built into Pyodide's Python

- Version: the versions in Pyodide 314.0.7: zlib, bzip2 (module _bz2), SQLite (module _sqlite3), libffi (module
  _ctypes), expat and libmpdec (the copies in CPython 3.14.2)
- SPDX: Zlib (zlib); bzip2-1.0.6 (bzip2); blessing (SQLite, public domain); MIT (libffi, expat); BSD-2-Clause
  (libmpdec)
- Copyright: zlib: Jean-loup Gailly and Mark Adler; bzip2: Julian R Seward; SQLite: public domain; libffi:
  Anthony Green, Red Hat, Inc. and others; expat: Thai Open Source Software Center Ltd, Clark Cooper and the Expat
  maintainers; libmpdec: Stefan Krah
- Source: https://zlib.net , https://sourceware.org/bzip2/ , https://sqlite.org , https://sourceware.org/libffi/ ,
  https://libexpat.github.io , https://www.bytereef.org/mpdecimal/
- Ships in: Web app (inside pyodide.asm.wasm)
- Licence text: licenses/cpython_3_14_incorporated_software.txt (zlib, libffi, expat, libmpdec). SQLite is in the
  public domain; the bzip2 licence asks only source copies to keep its notice (https://sourceware.org/bzip2/).

### NumPy (in Pyodide)

- Version: 2.4.6 (Pyodide's build, numpy-2.4.6-cp314-cp314-pyemscripten_2026_0_wasm32.whl)
- SPDX: BSD-3-Clause (bundled code: lapack-lite BSD-3-Clause, pocketfft BSD-3-Clause, dragon4 MIT, libdivide Zlib,
  Highway Apache-2.0 OR BSD-3-Clause, the random generators' MIT / BSD-3-Clause / NCSA, others in the text)
- Copyright: Copyright (c) 2005-2025, NumPy Developers
- Source: https://numpy.org , https://github.com/numpy/numpy (tag v2.4.6)
- Ships in: Web app (app/vendor/pyodide/)
- Licence text: licenses/numpy_2_4_6_pyodide.txt

### onnxruntime-web

- Version: 1.30.0 (npm package onnxruntime-web: ort.wasm.min.mjs, ort-wasm-simd-threaded.mjs,
  ort-wasm-simd-threaded.wasm)
- SPDX: MIT
- Copyright: Copyright (c) Microsoft Corporation
- Source: https://github.com/microsoft/onnxruntime (tag v1.30.0, js/web)
- Ships in: Web app (app/vendor/ort/), unmodified
- Licence text: licenses/mit_onnxruntime.txt; ONNX Runtime's own third-party notices (protobuf, flatbuffers,
  Eigen, abseil, ONNX and others): licenses/onnxruntime_third_party_notices.txt; the Emscripten runtime compiled
  into it: licenses/emscripten_runtime.txt; LLVM libc++: licenses/libcxx_apache_2_0_llvm_exception.txt

### Emscripten runtime and musl libc

- Version: Emscripten 5.0.3 (Pyodide's platform emscripten_5_0_3) and the Emscripten version onnxruntime-web 1.30.0
  is built with
- SPDX: MIT OR NCSA (Emscripten); MIT (musl)
- Copyright: Copyright (c) 2010-2014 Emscripten authors; musl: Copyright (c) 2005-2020 Rich Felker, et al.
- Source: https://github.com/emscripten-core/emscripten (tag 5.0.3)
- Ships in: Web app (compiled into pyodide.asm.* and ort-wasm-simd-threaded.*)
- Licence text: licenses/emscripten_runtime.txt

## 8. PC app: Python packages and fallback models (not redistributed)

The PC app runs from the source repository with Python 3.12 and packages that the user installs from PyPI
(requirements.txt). Meddeb does not redistribute them. If a PC bundle (an installer) is ever made, these
notices, and the obligations of the LGPL libraries below, must ship with it.

### Python packages of the PC app

- Version: as installed on 2026-10-01, listed below
- SPDX: listed below, per package
- Copyright: the authors of each package (see its licence file in the Python environment)
- Source: https://pypi.org (each package's project page)
- Ships in: PC app (installed by the user with pip; not redistributed)
- Licence text: in each installed package (site-packages/<package>.dist-info); the common ones:
  licenses/apache_2_0.txt, licenses/mpl_2_0.txt
- Packages:
  - MIT: fastapi 0.141.1, pydantic 2.13.5, onnxruntime 1.30.0, faster-whisper 1.2.1, ctranslate2 4.8.2,
    RapidFuzz 3.14.6, sounddevice 0.5.6, noisereduce 3.0.3
  - BSD-3-Clause: starlette 1.6.0, uvicorn 0.53.0, websockets 17.1, scipy 1.18.1, pandas 3.0.5,
    soundfile 0.14.0 (bundles libsndfile, LGPL-2.1-or-later), av 18.1.0 (bundles FFmpeg and LAME
    libraries, LGPL)
  - BSD-3-Clause AND 0BSD AND MIT AND Zlib AND CC0-1.0: numpy 2.5.3
  - Apache-2.0: transformers 5.17.0, huggingface_hub 1.31.0, tokenizers 0.23.2, sentencepiece 0.2.2,
    python-multipart 0.0.32, requests 2.34.2, sherpa-onnx 1.13.8
  - Apache-2.0 AND Apache-2.0 WITH LLVM-exception AND BSD-2-Clause AND BSD-3-Clause AND BSL-1.0 AND MIT:
    torch 2.14.0 (CUDA 12.6 build)
  - LGPL-2.1-or-later: soxr 1.1.0
  - MPL-2.0: certifi 2026.7.22; MPL-2.0 AND MIT: tqdm 4.70.1

### Fallback speech models of the PC app

- Version: the Hugging Face repositories listed in recite/asr/registry.py
- SPDX: Apache-2.0 (deepdml/whisper-*-ar-quran-mix-norm, tarteel-ai/whisper-*-ar-quran,
  JohnDelano/faster-whisper-base-ar-quran, MaddoggProduction/whisper-l-v3-turbo-quran-lora-dataset-mix-ct2,
  rabah2026/wav2vec2-large-xlsr-53-arabic-quran-v_final); MIT (Systran/faster-whisper-large-v3,
  deepdml/faster-whisper-large-v3-turbo-ct2); unknown (HamzaSidhu786/wav2vec2-base-word-by-word-quran-asr,
  never to be shipped)
- Copyright: the authors of each model repository
- Source: https://huggingface.co (repository ids above)
- Ships in: PC app (downloaded on demand by tools/get_models.py; not redistributed); dev only (benchmark)
- Licence text: licenses/apache_2_0.txt; the MIT texts are in the model repositories


## 9. Development only

### Quran-Lab Quranic ASR benchmark

- Version: Quran-Lab/quranic-asr-benchmark (600 clips), downloaded in September 2026
- SPDX: LicenseRef-NPL-1.2 (Quran-Lab No-Profit License 1.2)
- Copyright: Copyright (c) 2026 Muno459 / Quran-Lab
- Source: https://huggingface.co/datasets/Quran-Lab/quranic-asr-benchmark (gated)
- Ships in: dev only (git-ignored; the audio is never redistributed). The committed files derived from it
  (d02_PoC/benchmark/manifests/quranlab.jsonl and the quranlab result files) stay under NPL-1.2.
- Licence text: d02_PoC/benchmark/manifests/LICENSE_NOTICE.md (the full NPL-1.2 text, in the source
  repository)

### Quran-Lab zipformer_p-arabic-v3

- Version: as evaluated in September 2026 (d02_PoC/benchmark/try_zipformer.py)
- SPDX: LicenseRef-NPL-1.2 (Quran-Lab No-Profit License 1.2)
- Copyright: Muno459 / Quran-Lab
- Source: https://huggingface.co/Quran-Lab/zipformer_p-arabic-v3
- Ships in: dev only (under evaluation, not shipped)
- Licence text: the NPL-1.2 text in d02_PoC/benchmark/manifests/LICENSE_NOTICE.md

### Benchmark audio

- Version: the clips listed in d02_PoC/benchmark/manifests/ (EveryAyah reciters, QUL reciters, Yasser
  Al-Dossary long-form surahs, learner recordings), described in d02_PoC/01_benchmark_plan.md
- SPDX: NOASSERTION (each source's own terms)
- Copyright: the reciters and publishers of each source
- Source: the sources named in d02_PoC/01_benchmark_plan.md
- Ships in: dev only (git-ignored; the committed manifests hold clip ids, durations and reference text)
- Licence text: none bundled; each source's own terms

### Build and test tools

- Version: Gradle 8.14.5, Android Gradle Plugin 8.13.2, Kotlin compiler 2.3.21, JDK 21, Android SDK
  (compile SDK 36, build-tools 36.1.0); the Android Emulator with its Android 16 Google APIs x86_64 system
  image (emulator tests, the website's screenshots); JUnit 4.13.2 and org.json 20260814 (JVM unit tests
  only); pytest; Pillow 12.3.0 (tools/make_icons.py, tools/make_screenshots.py)
- SPDX: Apache-2.0 (Gradle, Android Gradle Plugin, Kotlin); GPL-2.0-only WITH Classpath-exception-2.0
  (OpenJDK); Android Software Development Kit License Agreement (SDK, emulator, system image); EPL-1.0
  (JUnit 4); public domain (org.json); MIT (pytest); MIT-CMU (Pillow)
- Copyright: their authors
- Source: https://gradle.org , https://developer.android.com/studio , https://openjdk.org ,
  https://junit.org/junit4/ , https://github.com/stleary/JSON-java , https://pytest.org ,
  https://python-pillow.github.io
- Ships in: dev only (used to build and test; not inside the apps)
- Licence text: licenses/apache_2_0.txt (Gradle, Android Gradle Plugin, Kotlin); the others with each tool


## 10. Files in licenses/

- licenses/apache_2_0.txt: Apache License 2.0: AndroidX, Media3, Guava, JSpecify, Kotlin, kotlinx.coroutines,
  OpenSSL, importlib_resources, ONNX Runtime's META-INF/LICENSE-1DS
- licenses/notice_kotlin.txt: Apache 2.0 NOTICE of Kotlin (section 4(d))
- licenses/kotlin_stdlib_third_party.txt: code inside the Kotlin standard library (BSD-3-Clause, BSL-1.0)
- licenses/notice_kotlinx_coroutines.txt: Apache 2.0 NOTICE of kotlinx.coroutines
- licenses/mit_onnxruntime.txt: ONNX Runtime (MIT)
- licenses/onnxruntime_third_party_notices.txt: ONNX Runtime's own third-party notices (v1.30.0)
- licenses/mit_chaquopy.txt: Chaquopy (MIT)
- licenses/psf_2_0_cpython_3_12.txt: CPython 3.12 (PSF License 2.0)
- licenses/cpython_3_12_incorporated_software.txt: software incorporated in CPython (expat, libffi, libmpdec...)
- licenses/numpy_1_26_2.txt: NumPy (BSD-3-Clause) and the code it bundles
- licenses/openblas_0_2_20.txt: OpenBLAS (BSD-3-Clause)
- licenses/libgfortran_gcc_runtime_exception.txt: libgfortran (GPL-3.0-or-later WITH GCC-exception-3.1)
- licenses/gpl_3_0.txt: GNU General Public License v3 (for libgfortran)
- licenses/libcxx_apache_2_0_llvm_exception.txt: LLVM libc++ (Apache-2.0 WITH LLVM-exception)
- licenses/psf_2_0_cpython_3_14.txt: CPython 3.14 in Pyodide (PSF License 2.0), web app
- licenses/cpython_3_14_incorporated_software.txt: software incorporated in CPython 3.14, web app
- licenses/numpy_2_4_6_pyodide.txt: NumPy 2.4.6 in Pyodide (BSD-3-Clause) and the code it bundles, web app
- licenses/emscripten_runtime.txt: the Emscripten runtime and musl libc (MIT / NCSA), web app
- licenses/mit_stacktracejs.txt: error-stack-parser and stackframe bundled in Pyodide (MIT), web app
- licenses/chaquopy_bootstrap_packages.txt: setuptools, pyelftools and their vendored packages
- licenses/mit_py_fsrs.txt: py-fsrs (MIT), the FSRS-6 formulas and parameters of recite/fsrs.py
- licenses/mit_qul.txt: Quranic Universal Library, QUL (MIT): the tajweed rule code ported in
  recite/tajweed_qul.py, the colour values of the Detailed tajweed set
- licenses/mpl_2_0.txt: Mozilla Public License 2.0 (Mozilla CA certificates, cacert.pem; Pyodide)
- licenses/ofl_amiri_quran.txt: Amiri Quran font (SIL OFL 1.1)
- licenses/ofl_noto_naskh_arabic.txt: Noto Naskh Arabic font (SIL OFL 1.1)
- licenses/ofl_inter.txt: Inter font (SIL OFL 1.1)
- licenses/npl_1_1_fastconformer_quran.txt: fastconformer-quran speech model (Quran-Lab No-Profit License 1.1)
- licenses/cc_by_4_0.txt: Creative Commons Attribution 4.0 (NVIDIA base model of the speech model)
- licenses/tanzil_quran_text.txt: Tanzil Qur'an text and metadata: copyright blocks, verbatim
