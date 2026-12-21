[日本語](README.md) | **English**

# Password Spell Lab — Encoding & Error Detection (CRC)

Turn an adventure into a **20-character spell**, then catch typos with a **CRC**. This pixel-art web app lets you run the math behind old-school game passwords, one step at a time.

### ▶ [Play in your browser](https://kumi0708.github.io/game-password-encoding-lab/?lang=en)

[![Password Spell Lab](docs/images/hero-en.png)](https://kumi0708.github.io/game-password-encoding-lab/?lang=en)

Nothing to install, and it works on phones. The button at the top right switches between English and Japanese.

## Overview

![Making a spell and checking a spell](docs/images/pipeline-en.svg)

The game does not remember the spells it hands out. A spell contains both the data and a check value computed from that data, so the spell alone is enough to judge whether it was typed correctly.

## How it works

### 1. Encoding: pack the adventure into 120 bits

![Bit layout](docs/images/bit-layout-en.svg)

- There are 64 characters. Since 64 = 2⁶, one character carries exactly 6 bits.
- 20 characters × 6 bits = 120 bits, or 15 bytes.
- Each field gets only the bits it needs. Eight kinds of weapon fit in 3 bits.
- The level can be derived from experience points, so it is not stored.
- The 4-bit salt gives the same adventure 16 different spells.

![Encoding screen](docs/images/encode-en.png)

Code: [`packState` / `unpackState`](js/spell.js)

### 2. Scrambling: make similar data look different

Without this step, two saves that differ by a few coins would give almost identical spells. So each output adds the previous one:

```text
out[i] = (raw[i] + out[i-1] + 7i + 11) mod 64     (out[-1] = 0)
raw[i] = (out[i] - out[i-1] - 7i - 11) mod 64     <- subtraction undoes it
```

Changing one value in the data changes every character after it. This only spreads changes around; it is **not encryption**.

Code: [`scramble` / `unscramble`](js/spell.js)

### 3. CRC: use the remainder of a division as the check value

Treat the bits as coefficients of a polynomial and divide by a fixed polynomial. With only 0 and 1, addition and subtraction are both XOR, so the division needs nothing but shifts and XOR.

![Division using only XOR](docs/images/crc-division-en.svg)

The app uses CRC-16/CCITT-FALSE: generator x¹⁶ + x¹² + x⁵ + 1, initial value `0xFFFF`. The initial value adds one twist to the small example above: the register starts as all ones. Processed one bit at a time, the division becomes this shift register:

![CRC-16 shift register](docs/images/crc-register-en.svg)

```js
const feedback = ((reg >>> 15) & 1) ^ inputBit; // bit shifted out XOR input
reg = (reg << 1) & 0xffff;                      // shift
if (feedback) reg ^= 0x1021;                    // XOR
```

You can step through it bit by bit in the app.

![CRC screen](docs/images/crc-en.png)

Code: [`crc16Bits` (bit by bit) / `crc16` (byte by byte)](js/spell.js)

### 4. Checking: repeat the calculation and compare

The typed spell is turned back into 120 bits, and CRC-16 is recomputed from the 112 data bits. If its low 8 bits equal the check value stored in the spell, the adventure resumes.

| Correct spell | One wrong character |
| --- | --- |
| ![Match: the adventure resumes](docs/images/check-ok-en.png) | ![Mismatch: the spell is rejected](docs/images/check-ng-en.png) |

Code: [`decode`](js/spell.js)

### 5. Experiment: how many mistakes are caught?

An 8-bit check value has only 256 possibilities, so random garbage passes by luck about 1/256 ≈ 0.39% of the time.

![Error detection results](docs/images/experiment-en.png)

These are 20,000 trials of each kind on the default spell. The numbers vary a little with the spell and the random draws. A CRC only **detects** errors; it does not locate or repair them.

Code: [`runErrorExperiment`](js/spell.js)

### 6. CRC-32 today

The same idea, widened to 32 bits, is still in use. The app builds data in the real formats on the spot.

![CRC-32 in Ethernet, PNG and ZIP](docs/images/modern-en.png)

| Format | What CRC-32 covers | What you can do in the app |
| --- | --- | --- |
| Ethernet | Destination address to end of payload | See the frame and its FCS in hex |
| PNG | Chunk type + data | Corrupt one byte and see the mismatch |
| ZIP | File contents before compression | Download a real ZIP |

For random data, the chance of a miss drops to about 1/2³² (one in 4.3 billion). CRCs catch accidental errors, not deliberate tampering.

Code: [`crc32`](js/spell.js), [format builders](js/formats.js)

## Files

| File | Role |
| --- | --- |
| [js/spell.js](js/spell.js) | Encoding, scrambling, CRC-16, CRC-32, decoding, experiment |
| [js/formats.js](js/formats.js) | Building and parsing Ethernet, PNG and ZIP data |
| [js/sprites.js](js/sprites.js) | Pixel art and scenery drawn in code |
| [js/sound.js](js/sound.js) | Square-wave sound effects |
| [js/i18n.js](js/i18n.js) | Japanese and English text |
| [js/app.js](js/app.js) | Rendering and interaction |
| [tests/spell.test.mjs](tests/spell.test.mjs) | Automated tests |

It is plain HTML, CSS and JavaScript with no libraries and no build step. The only external resource is the DotGothic16 font.

## Run it locally

The app uses ES Modules, so open it through a server rather than as a file.

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000/?lang=en`. The tests need Node.js and the `unzip` command.

```bash
npm test
```

CRC-16 and CRC-32 are verified against the known results for the standard test string `123456789` (`0x29B1` and `0xCBF43926`).

## About this project

This is an unofficial educational project inspired by the password-based continue systems of games such as *Dragon Quest* (1986). The characters, items, pixel art, sounds and bit layout were all made for this project. Its spells are not compatible with any real game, and it is not affiliated with any rights holder.

Licensed under the [MIT License](LICENSE).
