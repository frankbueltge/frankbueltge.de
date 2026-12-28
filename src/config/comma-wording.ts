// src/config/comma-wording.ts — every visitor-facing string of Comma (/comma, 2026-11-13). The page and the island own
// no words of their own: they receive these.
//
// Digit-free wherever a digit would age (the currency doctrine of docs/wording-kanon.md, kept even though an
// unarchived work is exempt from the test that enforces it): the delay, the block, the gap per country and the
// scale of the suspicion rule are constants in src/lib/comma/, and the sentences that name them are built from
// those constants. The day the counts are from is data, so the island fills it in from the committed file.
import { BLOCK_MS, DELAY_MS, MINUTE_MS } from '@/lib/comma/clock'
import { KEEP_SECONDS } from '@/lib/comma/relay'
import { GAP_SECONDS, OCTAVES } from '@/lib/comma/rule'
import { OPENS } from '@/lib/comma/tiles'
import { VOICE_GAP_SECONDS, VOICE_STRETCH } from '@/lib/comma/voices'

const NUMBER_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
const say = (n: number): string => NUMBER_WORDS[n] ?? String(n)
const DELAY = say(DELAY_MS / MINUTE_MS)
const BLOCK = say(BLOCK_MS / MINUTE_MS)
const KEEP = KEEP_SECONDS === 1800 ? 'half an hour' : `${KEEP_SECONDS / 60} minutes`

export const COMMA = {
  meta: {
    title: 'Comma | Frank Bültge',
    description: `Internet censorship heard as it is measured: the world’s OONI tests, ${DELAY} minutes behind the world, on six organ tones, with a bell for every blockpage and a comma’s beat for every suspicion.`,
  },
  sheet: {
    kicker: 'Counter-measurement · live',
    title: 'Comma',
    sub: 'Internet censorship heard as it happens: the small distance between the internet as the world sees it and as a country’s own network shows it',
    badges: ['live data', 'OONI', 'sound'],
  },
  intro: `Press listen and you join a broadcast that does not end: the world’s censorship tests, ${DELAY} minutes behind the world, the same moment for everyone listening. Use headphones or good speakers: the beats are slow. Three pictures go with it; change between them while it plays.`,
  island: {
    listen: 'Listen',
    stop: 'Stop',
    freeze: 'Hold the picture',
    unfreeze: 'Let it run',
    freezeHint: 'The picture holds still, and its marks can be reached with the keyboard too.',
    freezeSound: 'The sound plays on.',
    looks: { heading: 'The picture', score: 'Score', world: 'World', radio: 'Radio' },
    status: {
      idle: 'Silent until you press listen. What you see is a recording of {day}.',
      silent: 'Silent until you press listen.',
      loading: 'Loading the organ and the bells…',
      waiting: 'Waiting for the first block of tests…',
      live: `Live: the tests of {from} to {to} UTC, ${DELAY} minutes ago.`,
      tape: 'Recording: {day}, {from} to {to} UTC.',
      failed: 'The sounds could not be loaded in this browser.',
      noRule: 'The day’s counts could not be read, so suspicion stays silent; blockpages still ring.',
    },
    stage: {
      labels: {
        score:
          'A score for organ and bells that writes itself, on several systems of a grand staff. A diamond is a blockpage, with the name of the blocked news outlet below the staff where there is room; a comma is a suspicion, larger the heavier its country weighs, with a line as long as it sounds. Every mark leads to its entry in OONI Explorer; to reach them with the keyboard, hold the picture, or use the list of what was just heard.',
        world:
          'A map of the world made of tiles, one for each country, each a blind of upright lines, heavier the more often the country was tested on the counted day. A suspicion lets a second set of lines slip over the first; a blockpage shuts the blind. Every tile leads to what was last heard from its country, in OONI Explorer, or else to OONI’s page on the country; to reach them with the keyboard, hold the picture, or use the list of what was just heard.',
        radio:
          'The dial of a radio receiver with eight bands, one for each kind of page and each deeper voice, the countries printed on them from west to east. A suspicion makes its station flutter; a blockpage burns it red. Every station leads to what was last heard from it, in OONI Explorer, or else to OONI’s page on the country; to reach them with the keyboard, hold the picture, or use the list of what was just heard.',
      },
      marks: { blockpage: 'blockpage', suspicion: 'suspicion', entry: 'OONI entry' },
      score: { title: 'Comma', scoring: 'for organ and bells', played: 'played by the world’s networks, {day}', recording: 'recording' },
      world: {
        tests: '{n} tests counted on {day}',
        untested: 'no test counted on {day}',
        country: 'OONI’s page on the country',
        recording: 'recording',
      },
      radio: { west: 'west', east: 'east', country: 'OONI’s page on the country', recording: 'recording' },
      hint: 'Every mark leads to its entry in OONI Explorer.',
      point: 'Point at one to see who it is.',
      source: 'Data: OONI',
    },
    legend: {
      heading: 'How to read it',
      score: {
        blockpage: 'A blockpage, a state’s own notice: proof, a bell. If the page is a news outlet, its name stands below the staff where there is room.',
        suspicion: 'A suspicion, a local answer that differed: the same tone a comma lower. The larger the comma, the more often the country’s network deviated on the counted day; the line is as long as the tone.',
        organ: 'The organ’s held tones, at the head of every system: the fuller the ink, the more tests of that kind ran in this hour of the counted day.',
        tape: 'A stretch played from the house’s recording. The time above a system is when its tests were run, UTC.',
      },
      world: {
        tile: 'A country. The heavier its lines, the more tests of pages, messengers and ways around a block ran there on the counted day.',
        suspicion: 'A suspicion, a local answer that differed: a second set of lines slips over the first, as fast as the two tones beat.',
        blockpage: `A blockpage, a state’s own notice: proof, a bell. The blind shuts and opens again within ${OPENS} seconds; a blocked news outlet is named beside it.`,
        unmeasured: 'No such test ran here that day. Untested is not open.',
      },
      radio: {
        station: 'A suspicion, a local answer that differed: the station flutters as fast as its two tones beat, and a comma stands on the scale.',
        blockpage: 'A blockpage, a state’s own notice: proof, a bell. The station burns red, and a diamond stands on the scale.',
        eye: 'The magic eye closes with the beat of the heaviest suspicion, as it did when two stations lay too close together.',
        band: 'A band for each kind of page and each deeper voice: the brighter, the more tests of that kind ran in this hour of the counted day.',
        guest: 'The countries printed on a band were heard there in the house’s recording, chosen from the one heard most down, as long as a name found room at its place from west to east. Any other lights up below the scale. The needle goes to whoever has just answered.',
      },
      recording:
        'The house’s recording, a day in two hours, plays when OONI, which limits how much it may be asked, does not answer the site; the piece keeps asking and returns to the live tests as soon as it can.',
      deep: 'Messengers and ways around a block are deeper, slower voices from the same tests: a messenger that could not be reached, a way around a block that was itself blocked. A country sounds in them at most once in five minutes, with a longer tone, and there is no bell, because these tests know no blockpage.',
      day: 'The counts in use are those of {day} (UTC).',
      pitches: 'The tones, and what kind of page each stands for:',
      colours: 'Colour says what kind of page was asked for:',
      grey: 'Three kinds wear a colour and the others stay in ink, because these three are where a block cuts speech. Shape, not colour, tells proof from suspicion.',
    },
    feedHeading: 'Heard just now',
    feedEmpty: 'Nothing yet in this listening.',
    feedBlockpage: 'blockpage',
    feedSuspicion: 'suspicion',
    feedEntry: 'OONI entry',
    counters: {
      tests: 'deviations in these minutes',
      countries: 'countries',
      blockpages: 'blockpages',
      anomalies: 'anomalies',
      heard: 'heard, by country',
    },
  },
  honesty: {
    heading: 'What you hear, and what it cannot hear',
    method:
      'OONI Probe runs on volunteers’ phones and computers. Its web test asks the volunteer’s own network for a page and compares the answer with the one a control on an open network gets. Every test is a pair, the world’s answer and the local one, and Comma hears the pair. Six kinds of page are six organ tones, harmonics of the same low A: politics, news and rights; identity, body and belief; the tools people speak with; culture and play; porn and gambling, kept apart so that a block of them is never heard as a block of political speech; commerce and the rest. Each tone is as loud as the world asked: how many tests of that kind ran in this hour of the last whole day the house counted.',
    deep: `Volunteers test more than pages. They try to reach the messengers people talk on, WhatsApp, Telegram, Signal and Facebook Messenger, and the tools people use to get around a block, Tor, Psiphon and RiseupVPN. Comma hears both below the pages: the six kinds of page sound on higher harmonics of the low A, the messengers on its third, the ways around on its second. The more basic the thing a network takes away, the lower it sounds, and the slower: in these two voices a country sounds at most once in ${say(VOICE_GAP_SECONDS / 60)} minutes, with a tone ${say(VOICE_STRETCH)} times as long. A country is heard there by the share of its own tests that failed on the counted day: silent up to a tenth, full from a half on. The ground tone itself, the first harmonic, is kept for a network that is switched off altogether; nothing sounds on it yet.`,
    proof:
      'A blockpage is a state’s own notice that a page is blocked: proof. It rings a tubular bell on the tone of its kind and cuts that tone for a moment. An anomaly is a local answer that differed from the control’s, by a false address, a cut connection or changed content: suspicion. It sounds as a second tone a syntonic comma lower, and the two beat. That small distance between two answers that should be the same is the work’s name.',
    rule: `A single anomaly is often a false alarm, so how loud a country’s anomalies are depends on how often its network deviated on the last whole day the house counted, against that day’s median: ${say(2 ** OCTAVES)} times the median is full weight, the median itself is silence. And every country gets the same chances: each sounds at most once every ${say(GAP_SECONDS)} seconds, blockpages first, because some countries have many more volunteers than others. How censored a network is decides how loud it is, not how many people measure it. Both rules are choices of this work, and the gap was set after listening to one recorded window.`,
    reading: `The piece is a broadcast on the wall clock, ${DELAY} minutes behind the world: the tests of any ${BLOCK} minutes play ${DELAY} minutes later, the same moment for everyone listening. The site reads OONI in blocks of ${BLOCK} minutes, and only the tests that deviated: OONI limits how much any address may ask of it, and a public piece should take little. Each Cloudflare location keeps a block for ${KEEP}, so OONI is asked once per block there, and keeps a refusal not at all. When OONI will not answer, the piece does not fall silent: it plays the house’s own recording of an earlier day, five minutes from each hour in turn, says so, and keeps asking. The day’s counts, which set how loud a country’s suspicion and each tone are, are committed to this site’s repository and can be recomputed. Your browser loads Citizen Lab’s test lists to tell what kind of page each test asked for, and names a blocked page only when it is a news outlet. Nothing about you or your listening is kept.`,
    kept: 'What plays live is read as it runs and not kept, and nothing here is citable. The house keeps two things as a stand-in: the counts of one whole day, and a recording, two hours taken from one day, which plays, labelled, when OONI will not answer.',
    limits:
      'It can only hear where people can measure. In the days before it opened, North Korea and Turkmenistan had no tests at all, and China was tested in bursts, mostly from one network. Untested is not open. A state that censors without showing a blockpage is heard as suspicion, never as proof.',
  },
  credits:
    'Measurements: OONI, the Open Observatory of Network Interference (CC BY-NC-SA 4.0). Categories: Citizen Lab and others, URL testing lists (CC BY-NC-SA 4.0). Sounds: VSCO 2 Community Edition (CC0), an organ and tubular bells. Clefs and accidentals: Noto Music (SIL Open Font License 1.1). A tile, a name or a code stands for a code in OONI’s data and is no claim about a border.',
  noscript: 'Comma listens with JavaScript and plays with Web Audio; without them it stays silent, and one page of its score, from the house’s recording, is all there is to see.',
} as const
