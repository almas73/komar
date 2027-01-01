Run `npm run voices` from the project root on macOS to render the dialogue.
This creates an isolated Python environment in .voices, downloads the Silero
v5_5_ru model and writes 24 kHz mono WAVs into src/audio/generated.
The pianist defaults to Eugene. To change his voice run `npm run voices -- aidar`.
Regeneration replaces only the named WAVs in generated. Keep those WAVs with
the project when deploying. Neither Python nor model weights ship to players.

Edit lines.json to change dialogue. The stress field uses + before a stressed
vowel, with automatic stress disabled. The text field is used for captions
and browser speech when a clip is unavailable.

Model source and license (CC BY-NC-SA 4.0)
https://github.com/snakers4/silero-models
https://github.com/snakers4/silero-models/blob/master/LICENSE

The hoodie character uses Aidar. The hoodieBite entries contain Uzbek dialogue
and phonetic Cyrillic spellings for the Russian model. To render only these
clips, run `npm run voices -- eugene hoodie`.
