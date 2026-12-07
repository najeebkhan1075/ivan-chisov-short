# Ivan Chisov - soundtrack cue sheet

All sound is original: synthesized in numpy/scipy by `sfx_gen.py` / `instruments.py`, placed by `sfx.py` / `music.py`, mixed by `mix.py`.
Voice = `voice/voice.wav`, gain only (no EQ, no compression, no pitch).

## Files
| file | content |
|---|---|
| `mix.wav` | final mix, 48 kHz, stereo, 24-bit, 2,722,940 samples = 56.728 s |
| `stem_voice.wav` / `stem_music.wav` / `stem_sfx.wav` | stems at mix gain (they sum to the mix before the master limiter) |

## Master loudness (own BS.1770-4 meter)
- Integrated **-14.0 LUFS**, true peak **-1.2 dBTP**, LRA 2.2 LU, max momentary -8.9 LUFS, max short-term -11.8 LUFS
- Stems: voice -13.9 LUFS, music -24.1 LUFS, sfx -31.6 LUFS (voice gain +4.80 dB, same gain on every stem)
- Master limiter (4x oversampled look-ahead, ceiling -1.2 dBTP): max gain reduction 4.57 dB, active (>0.1 dB) on 13.77 % of samples, >0.5 dB on 5.99 %

ffmpeg ebur128 cross-check:
```
Summary:
  Integrated loudness:
    I:         -14.0 LUFS
    Threshold: -24.1 LUFS
  Loudness range:
    LRA:         2.2 LU
    Threshold: -34.2 LUFS
    LRA low:   -15.3 LUFS
    LRA high:  -13.1 LUFS
  True peak:
    Peak:       -1.2 dBFS
```

## Voice on top: per-section loudness (LUFS, integrated per stem, at mix gain)
bed = music + sfx. margin = voice - bed (integrated over the section). speech median / p10 = median and 10th percentile of the 400 ms momentary margin (voice - bed) over windows centred on spoken words.

| section (shots) | time s | voice | music | sfx | bed | margin LU | speech median LU | speech p10 LU |
|---|---|---|---|---|---|---|---|---|
| hook | 0.00-3.98 | -12.5 | -22.0 | -42.6 | -22.0 | 9.5 | 9.4 | 5.5 |
| setting | 3.98-12.93 | -14.3 | -24.8 | -30.4 | -23.8 | 9.5 | 8.7 | 4.5 |
| action | 12.93-27.58 | -13.8 | -24.5 | -30.3 | -25.4 | 11.6 | 19.7 | 8.5 |
| burst (dropout) | 27.58-39.28 | -14.1 | -21.8 | -31.7 | -23.2 | 9.1 | 11.0 | 2.0 |
| return | 39.28-42.86 | -14.6 | -26.6 | -38.5 | -26.3 | 11.7 | 9.9 | 6.3 |
| bowl | 42.86-50.74 | -13.6 | -25.0 | -34.8 | -24.6 | 11.1 | 9.8 | 5.6 |
| consequence | 50.74-53.32 | -13.4 | -23.9 | -33.1 | -23.6 | 10.2 | 10.4 | 5.1 |
| callback | 53.32-56.73 | -14.9 | -25.9 | -36.8 | -25.5 | 10.6 | 10.1 | 5.6 |

## Music map (original march, Bb major, 120 bpm: quarter note = footfall)
Music target per section, LU under the voice (after a -3 dB speech duck keyed from words.json): hook -9.5, setting -10.5, action -10.0, return -12.0, bowl -11.5, consequence -10.5, callback -11.0. Applied section gains (dB): hook -9.6, setting -7.9, action -6.0, return -8.1, bowl -7.5, consequence -5.8, callback -10.5, dropout -6.0.

Rides (music only, dB): 3.60-4.10 s -3.0, 17.50-18.00 s -4.0, 56.60-57.10 s -3.0 - so quiet sentence-final words stay on top and the band blooms in the gaps after them.

| time s | frame | music |
|---|---|---|
| 0.00 | 0 | hook: theme A1-A2 tutti, 7 whistlers, tuba/after-beats/snare; snare fill 3.0-3.95 under 'killed eight people.' |
| 4.45 | 134 | setting: theme A1-A2 light (glock + fife, tuba on 1/3, horns on 2/4, light snare) |
| 8.40 | 252 | full band: theme A3-A4 (cymbal) under the great vat holding thousands of barrels of porter |
| 16.00 | 480 | action: soft oompah as Crick watches the hoop, snare roll crescendo into the dead stop |
| 18.10 | 543 | DEAD STOP on the burst - music silent through the burst, the wave and the deadpan |
| 42.35 | 1270 | warm return: pad Bb - Eb/Bb - Bb - F7, soft low brass, vibes on 'Luckily, the brewery survived...' |
| 54.50 | 1635 | balloon: music-box theme A1 over the balloon analogy |
| 57.00 | 1710 | consequence: march returns soft, 6 whistlers, theme A1-A2 |
| 63.40 | 1902 | callback: relaxed swung version, laid-back vibes melody, walking pizzicato bass, brushes |
| 67.20 | 2016 | final Bb chord on 'drowned in beer', rings out, faded to silence at 67.60 |

## SFX events
Level convention: every EVENT has a naive level (LU vs the voice stem, as the event's max momentary loudness); applied = naive - 6 dB (standard mix rule) + distance/intensity offsets. BEDS are integrated loudness, not reduced. 'mix LUFS' = the event's max momentary loudness in the final mix (voice stem = -13.9 LUFS integrated).

| # | time s | frame | cue | what | naive LU | applied LU | mix LUFS | pan |
|---|---|---|---|---|---|---|---|---|
| 1 | 0.000 | 0.0 | amb_farm (bed, integrated) | sky/station air: wind (hook-setting) | -29 | -29.0 | -42.9 | +0.00 |
| 2 | 3.982 | 119.5 | family_murmur | bomber crew murmur | -10 | -16.0 | -30.0 | +0.00 |
| 3 | 8.470 | 254.1 | warning_clank | bomber airframe clank | -7 | -13.0 | -26.9 | +0.00 |
| 4 | 13.611 | 408.3 | release_clank | fighters attacking: flak burst | -10 | -16.0 | -29.9 | +0.00 |
| 5 | 14.706 | 441.2 | exploded_hit | bomber crippled: metal tear | -6 | -12.0 | -25.9 | +0.00 |
| 6 | 17.095 | 512.8 | house_wreck | jumped: wind rush | -5 | -11.0 | -24.9 | +0.00 |
| 7 | 20.532 | 616.0 | doors_smash | the long fall: rushing wind | -5 | -11.0 | -24.9 | +0.00 |
| 8 | 22.793 | 683.8 | fall_whistle | easy target: fighter whoosh | -6 | -12.0 | -25.9 | +0.00 |
| 9 | 26.812 | 804.4 | cat_bell | rip cord ring clink | -16 | -22.0 | -35.9 | +0.20 |
| 10 | 27.582 | 827.5 | amb_blast (bed, integrated) | falling wind rumble bed (blackout-strike-slide) | -18 | -18.0 | -31.9 | +0.00 |
| 11 | 32.644 | 979.3 | impact_boom | snow ravine strike thud, then quiet | -12 | -18.0 | -31.9 | +0.00 |
| 12 | 39.278 | 1178.3 | amb_farm2 (bed, integrated) | quiet winter air returns (cushion-cavalry-callback) | -30 | -30.0 | -43.9 | +0.00 |
| 13 | 39.278 | 1178.3 | squeeze_creak | snow settling creak | -9 | -15.0 | -28.9 | +0.00 |
| 14 | 42.861 | 1285.8 | hands_strain | snow surface giving way whoosh | -10 | -16.0 | -29.9 | +0.00 |
| 15 | 46.630 | 1398.9 | empty_swell | cavalry hooves swell | -10 | -16.0 | -29.9 | +0.00 |
| 16 | 50.462 | 1513.9 | empty_pop | alive: soft pop | -5 | -11.0 | -24.9 | +0.00 |
| 17 | 50.745 | 1522.3 | chickens_gone | hospital quiet murmur | -13 | -19.0 | -33.2 | +0.00 |
| 18 | 50.745 | 1522.3 | survived_clank | recovery quiet clanks | -11 | -17.0 | -30.9 | +0.00 |
| 19 | 53.316 | 1599.5 | crater_steps | footsteps in snow, callback | -16 | -22.0 | -35.9 | +0.00 |
| 20 | 54.116 | 1623.5 | theatre_step | quiet footstep 2/3 by the memorial | -16 | -22.0 | -35.9 | +0.20 |
| 21 | 54.916 | 1647.5 | theatre_step | quiet footstep 3/3 by the memorial | -16 | -22.0 | -35.9 | +0.00 |
| 22 | 55.828 | 1674.8 | final_chime | soft triangle chime on the final chord | -12 | -18.0 | -31.9 | +0.30 |
