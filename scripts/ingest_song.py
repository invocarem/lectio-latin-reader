#!/usr/bin/env python3
"""Ingest the Vulgate + Douay books (Canticum Canticorum, Ecclesiastes,
Proverbs, the four Gospels, Romans, 1 Corinthians, Ephesians, 1 Peter,
2 Peter) and Bernard's Cantica sermons.

Usage:
    python scripts/ingest_song.py              # every work
    python scripts/ingest_song.py canticum
    python scripts/ingest_song.py cantica
    python scripts/ingest_song.py ecclesiastes
    python scripts/ingest_song.py proverbs
    python scripts/ingest_song.py matthew
    python scripts/ingest_song.py mark
    python scripts/ingest_song.py luke
    python scripts/ingest_song.py john
    python scripts/ingest_song.py romans
    python scripts/ingest_song.py corinthians1
    python scripts/ingest_song.py ephesians
    python scripts/ingest_song.py peters1
    python scripts/ingest_song.py peters2
"""

from __future__ import annotations

import html
import json
import re
import sys
import urllib.error
import urllib.request
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / "tmp/ingest"
UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
)

ROMAN = {
    n: r
    for n, r in enumerate(
        [
            "",
            "I",
            "II",
            "III",
            "IV",
            "V",
            "VI",
            "VII",
            "VIII",
            "IX",
            "X",
            "XI",
            "XII",
            "XIII",
            "XIV",
            "XV",
            "XVI",
            "XVII",
            "XVIII",
            "XIX",
            "XX",
            "XXI",
            "XXII",
            "XXIII",
            "XXIV",
            "XXV",
            "XXVI",
            "XXVII",
            "XXVIII",
            "XXIX",
            "XXX",
            "XXXI",
            "XXXII",
            "XXXIII",
            "XXXIV",
            "XXXV",
            "XXXVI",
            "XXXVII",
            "XXXVIII",
            "XXXIX",
            "XL",
            "XLI",
            "XLII",
            "XLIII",
            "XLIV",
            "XLV",
            "XLVI",
            "XLVII",
            "XLVIII",
            "XLIX",
            "L",
            "LI",
            "LII",
            "LIII",
            "LIV",
            "LV",
            "LVI",
            "LVII",
            "LVIII",
            "LIX",
            "LX",
            "LXI",
            "LXII",
            "LXIII",
            "LXIV",
            "LXV",
            "LXVI",
            "LXVII",
            "LXVIII",
            "LXIX",
            "LXX",
            "LXXI",
            "LXXII",
            "LXXIII",
            "LXXIV",
            "LXXV",
            "LXXVI",
            "LXXVII",
            "LXXVIII",
            "LXXIX",
            "LXXX",
            "LXXXI",
            "LXXXII",
            "LXXXIII",
            "LXXXIV",
            "LXXXV",
            "LXXXVI",
        ]
    )
}
ARABIC = {v: k for k, v in ROMAN.items() if k}

EXPECTED_VERSES = {1: 16, 2: 17, 3: 11, 4: 16, 5: 17, 6: 12, 7: 13, 8: 14}

# Clementine Ecclesiastes: 12 chapters, 222 verses. The Challoner Douay follows
# the same Vulgate index verse for verse, so no join or split is needed.
ECCLESIASTES_VERSES = {
    1: 18,
    2: 26,
    3: 22,
    4: 17,
    5: 19,
    6: 11,
    7: 30,
    8: 17,
    9: 18,
    10: 20,
    11: 10,
    12: 14,
}

# Clementine Proverbs: 31 chapters, 915 verses. The Challoner Douay follows the
# same Vulgate index verse for verse, so no join or split is needed.
PROVERBS_VERSES = {
    1: 33,
    2: 22,
    3: 35,
    4: 27,
    5: 23,
    6: 35,
    7: 27,
    8: 36,
    9: 18,
    10: 32,
    11: 31,
    12: 28,
    13: 25,
    14: 35,
    15: 33,
    16: 33,
    17: 28,
    18: 24,
    19: 29,
    20: 30,
    21: 31,
    22: 29,
    23: 35,
    24: 34,
    25: 28,
    26: 28,
    27: 27,
    28: 28,
    29: 27,
    30: 33,
    31: 31,
}

# The Clementine epistles that pair with the Challoner Douay. Both follow the
# same Vulgate verse index, so no join or split is needed; each book names its
# own sources, its own verse counts, and the slips to repair in the Gutenberg
# text (the Latin in latin.md is the check).
# Provenance tail shared by the Vulgate books. The app's working text folds the
# ligatures and the diaeresis, and writes consonantal i as i.
LATIN_NOTE = (
    "per la.wikisource.org (Vulgata Clementina / The Clementine Vulgate Project, "
    "public domain); ae/oe ligatures written ae/oe, diaeresis written plain "
    "(Noë→Noe, Israël→Israel), and consonantal i written i not j "
    "(ejus→eius, Jerusalem→Ierusalem). For the study reader only; the app never "
    "edits this file."
)


@dataclass(frozen=True)
class VulgateDouayBook:
    work: str
    name: str
    wiki_page: str
    latin_title: str
    latin_note: str
    douay_heading: str
    douay_chapter: str
    douay_end: str
    verses: dict[int, int]
    douay_fixes: dict[tuple[int, int], tuple[str, str]]
    douay_source: str
    # Verses whose repair must still sit at the end of the verse (a trailing note).
    douay_suffix_fixes: frozenset[tuple[int, int]] = frozenset()


MATTHEW = VulgateDouayBook(
    work="matthew",
    name="Matthew",
    wiki_page="Vulgata_Clementina/Evangelium_Secundum_Matthaeum",
    latin_title="Evangelium Secundum Matthaeum (Vulgata Clementina)",
    latin_note="App working text: Vulgata Clementina, Evangelium Secundum Matthaeum, " + LATIN_NOTE,
    douay_heading="\nTHE HOLY GOSPEL OF JESUS CHRIST ACCORDING TO SAINT MATTHEW\n",
    douay_chapter="Matthew",
    douay_end="\nTHE HOLY GOSPEL OF JESUS CHRIST ACCORDING TO ST. MARK\n",
    verses={
        1: 25, 2: 23, 3: 17, 4: 25, 5: 48, 6: 34, 7: 29, 8: 34, 9: 38, 10: 42,
        11: 30, 12: 50, 13: 58, 14: 36, 15: 39, 16: 28, 17: 26, 18: 35, 19: 30, 20: 34,
        21: 46, 22: 46, 23: 39, 24: 51, 25: 46, 26: 75, 27: 66, 28: 20,
    },
    # Gutenberg #8300 prints an apostrophe slip in 17:26 ("it's" for "its").
    douay_fixes={
        (17, 26): ("opened it's mouth", "opened its mouth"),
    },
    douay_source=(
        "Douay-Rheims, Challoner revision (1749–52). Public domain. "
        "Text from Project Gutenberg #8300 (The Holy Bible, Douay-Rheims Version), "
        "the Matthew section; Challoner notes are omitted and hyphenation is "
        "kept as printed. Verse numbers follow the Clementine Vulgate index in "
        "latin.md, which the Challoner Douay matches verse for verse — except at "
        "16:3, where the Clementine starts 16:4 with the 'Faciem ergo caeli' "
        "clause that the Douay ends 16:3 with."
    ),
)

MARK = VulgateDouayBook(
    work="mark",
    name="Mark",
    wiki_page="Vulgata_Clementina/Evangelium_Secundum_Marcum",
    latin_title="Evangelium Secundum Marcum (Vulgata Clementina)",
    latin_note="App working text: Vulgata Clementina, Evangelium Secundum Marcum, " + LATIN_NOTE,
    douay_heading="\nTHE HOLY GOSPEL OF JESUS CHRIST ACCORDING TO ST. MARK\n",
    douay_chapter="Mark",
    douay_end="\nTHE HOLY GOSPEL OF JESUS CHRIST ACCORDING TO ST. LUKE\n",
    verses={
        1: 45, 2: 28, 3: 35, 4: 40, 5: 43, 6: 56, 7: 37, 8: 39,
        9: 49, 10: 52, 11: 33, 12: 44, 13: 37, 14: 72, 15: 47, 16: 20,
    },
    # Gutenberg #8300 drops short words in four places: "with" (1:6), "be"
    # (16:16), and reads an OCR letter for "I" (8:39) and for "to" (14:71).
    douay_fixes={
        (1, 6): ("was clothed camel's hair", "was clothed with camel's hair"),
        (8, 39): ("Amen f say to you", "Amen I say to you"),
        (14, 71): ("began o curse and to swear", "began to curse and to swear"),
        (16, 16): ("shall he condemned", "shall be condemned"),
        (4, 38): ("doth, it not concern thee", "doth it not concern thee"),
        (5, 38): ("they cone to the house", "they come to the house"),
        (5, 39): ("to them Why make you this ado", "to them: Why make you this ado"),
        (14, 58): ("I Will destroy this temple", "I will destroy this temple"),
        (14, 70): ("after a, while", "after a while"),
    },
    douay_source=(
        "Douay-Rheims, Challoner revision (1749–52). Public domain. "
        "Text from Project Gutenberg #8300 (The Holy Bible, Douay-Rheims Version), "
        "the Mark section; Challoner notes are omitted and hyphenation is "
        "kept as printed. Verse numbers follow the Clementine Vulgate index in "
        "latin.md, which the Challoner Douay matches verse for verse."
    ),
)

LUKE = VulgateDouayBook(
    work="luke",
    name="Luke",
    wiki_page="Vulgata_Clementina/Evangelium_Secundum_Lucam",
    latin_title="Evangelium Secundum Lucam (Vulgata Clementina)",
    latin_note="App working text: Vulgata Clementina, Evangelium Secundum Lucam, " + LATIN_NOTE,
    douay_heading="\nTHE HOLY GOSPEL OF JESUS CHRIST ACCORDING TO ST. LUKE\n",
    douay_chapter="Luke",
    douay_end="\nTHE HOLY GOSPEL OF JESUS CHRIST ACCORDING TO ST. JOHN\n",
    verses={
        1: 80, 2: 52, 3: 38, 4: 44, 5: 39, 6: 49, 7: 50, 8: 56,
        9: 62, 10: 42, 11: 54, 12: 59, 13: 35, 14: 35, 15: 32, 16: 31,
        17: 37, 18: 43, 19: 48, 20: 47, 21: 38, 22: 71, 23: 56, 24: 53,
    },
    douay_fixes={},
    douay_source=(
        "Douay-Rheims, Challoner revision (1749–52). Public domain. "
        "Text from Project Gutenberg #8300 (The Holy Bible, Douay-Rheims Version), "
        "the Luke section; Challoner notes are omitted and hyphenation is "
        "kept as printed. Verse numbers follow the Clementine Vulgate index in "
        "latin.md, which the Challoner Douay matches verse for verse."
    ),
)

JOHN = VulgateDouayBook(
    work="john",
    name="John",
    wiki_page="Vulgata_Clementina/Evangelium_Secundum_Joannem",
    latin_title="Evangelium Secundum Joannem (Vulgata Clementina)",
    latin_note="App working text: Vulgata Clementina, Evangelium Secundum Joannem, " + LATIN_NOTE,
    douay_heading="\nTHE HOLY GOSPEL OF JESUS CHRIST ACCORDING TO ST. JOHN\n",
    douay_chapter="John",
    douay_end="\nTHE ACTS OF THE APOSTLES\n",
    verses={
        1: 51, 2: 25, 3: 36, 4: 54, 5: 47, 6: 72, 7: 53, 8: 59,
        9: 41, 10: 42, 11: 56, 12: 50, 13: 38, 14: 31, 15: 27, 16: 33,
        17: 26, 18: 40, 19: 42, 20: 31, 21: 25,
    },
    # Gutenberg #8300 drops "in" (10:42) and prints the Challoner note on 12:8
    # without an ellipsis, so it would otherwise land inside the verse.
    douay_fixes={
        (10, 42): ("many believed n him", "many believed in him"),
        (9, 31): ("doth his, will, him he heareth", "doth his will, him he heareth"),
        (12, 8): (
            " See the annotation of St. Matt. 26. 11.",
            "",
        ),
    },
    douay_suffix_fixes=frozenset({(12, 8)}),
    douay_source=(
        "Douay-Rheims, Challoner revision (1749–52). Public domain. "
        "Text from Project Gutenberg #8300 (The Holy Bible, Douay-Rheims Version), "
        "the John section; Challoner notes are omitted and hyphenation is "
        "kept as printed. Verse numbers follow the Clementine Vulgate index in "
        "latin.md, which the Challoner Douay matches verse for verse."
    ),
)

EPHESIANS = VulgateDouayBook(
    work="ephesians",
    name="Ephesians",
    wiki_page="Vulgata_Clementina/Pauli_Epistola_ad_Ephesios",
    latin_title="Pauli Epistola ad Ephesios (Vulgata Clementina)",
    latin_note=(
        "App working text: Vulgata Clementina, Pauli Epistola ad Ephesios, " + LATIN_NOTE
    ),
    douay_heading="\nTHE EPISTLE OF ST. PAUL TO THE EPHESIANS\n",
    douay_chapter="Ephesians",
    douay_end="\nTHE EPISTLE OF ST. PAUL TO THE PHILIPPIANS\n",
    verses={1: 23, 2: 22, 3: 21, 4: 32, 5: 33, 6: 24},
    # Gutenberg #8300 slips that are not edition variants: the Latin keeps
    # in carne, in opus ministerii, corporis eius.
    douay_fixes={
        (1, 7): ("riches of his, grace", "riches of his grace"),
        (2, 11): ("gentiles is the flesh", "gentiles in the flesh"),
        (4, 12): ("for the word of the ministry", "for the work of the ministry"),
        (5, 30): ("members of him, body, of his flesh", "members of his body, of his flesh"),
    },
    douay_source=(
        "Douay-Rheims, Challoner revision (1749–52). Public domain. "
        "Text from Project Gutenberg #8300 (The Holy Bible, Douay-Rheims Version), "
        "the Ephesians section; Challoner notes are omitted and hyphenation is "
        "kept as printed. Verse numbers follow the Clementine Vulgate index in "
        "latin.md, which the Challoner Douay matches verse for verse."
    ),
)

ROMANS = VulgateDouayBook(
    work="romans",
    name="Romans",
    wiki_page="Vulgata_Clementina/Pauli_Epistola_ad_Romanos",
    latin_title="Pauli Epistola ad Romanos (Vulgata Clementina)",
    latin_note=(
        "App working text: Vulgata Clementina, Pauli Epistola ad Romanos, " + LATIN_NOTE
    ),
    douay_heading="\nTHE EPISTLE OF ST. PAUL THE APOSTLE TO THE ROMANS\n",
    douay_chapter="Romans",
    douay_end="\nTHE FIRST EPISTLE OF ST. PAUL TO THE CORINTHIANS\n",
    verses={
        1: 32,
        2: 29,
        3: 31,
        4: 25,
        5: 21,
        6: 23,
        7: 25,
        8: 39,
        9: 33,
        10: 21,
        11: 36,
        12: 21,
        13: 14,
        14: 23,
        15: 33,
        16: 27,
    },
    # Two Challoner notes in Gutenberg #8300 carry no ellipsis, so the parser
    # cannot spot them; both sit at the end of the verse and are cut here.
    douay_fixes={
        (3, 4): (
            " God only is essentially true. All men in their own capacity are liable "
            "to lies and errors: nevertheless God, who is the truth, will make good "
            "his promise of keeping his church in all truth. See St. John 16.13.",
            "",
        ),
        (14, 2): (
            " Eat all things. Viz., without observing the distinction of clean and "
            "unclean meats, prescribed by the law of Moses: which was now no longer "
            "obligatory. Some weak Christians, converted from among the Jews, as we "
            "here gather from the apostle, made a scruple of eating such meats as "
            "were deemed unclean by the law; such as swine's flesh, etc., which the "
            "stronger sort of Christians did eat without scruple. Now the apostle, to "
            "reconcile them together, exhorts the former not to judge or condemn the "
            "latter, using their Christian liberty; and the latter, to take care not "
            "to despise or scandalize their weaker brethren, either by bringing them "
            "to eat what in their conscience they think they should not, or by giving "
            "them such offence, as to endanger the driving them thereby from the "
            "Christian religion.",
            "",
        ),
    },
    douay_suffix_fixes=frozenset({(3, 4), (14, 2)}),
    douay_source=(
        "Douay-Rheims, Challoner revision (1749–52). Public domain. "
        "Text from Project Gutenberg #8300 (The Holy Bible, Douay-Rheims Version), "
        "the Romans section; Challoner notes are omitted and hyphenation is "
        "kept as printed. Verse numbers follow the Clementine Vulgate index in "
        "latin.md, which the Challoner Douay matches verse for verse."
    ),
)

CORINTHIANS1 = VulgateDouayBook(
    work="corinthians1",
    name="1 Corinthians",
    wiki_page="Vulgata_Clementina/Pauli_Epistola_ad_Corinthios_I",
    latin_title="Pauli Epistola ad Corinthios I (Vulgata Clementina)",
    latin_note=(
        "App working text: Vulgata Clementina, Pauli Epistola ad Corinthios Prima, " + LATIN_NOTE
    ),
    douay_heading="\nTHE FIRST EPISTLE OF ST. PAUL TO THE CORINTHIANS\n",
    douay_chapter="1 Corinthians",
    douay_end="\nTHE SECOND EPISTLE OF ST. PAUL TO THE CORINTHIANS\n",
    verses={
        1: 31,
        2: 16,
        3: 23,
        4: 21,
        5: 13,
        6: 20,
        7: 40,
        8: 13,
        9: 27,
        10: 33,
        11: 34,
        12: 31,
        13: 13,
        14: 40,
        15: 58,
        16: 24,
    },
    # Gutenberg #8300 drops "the third day" from 15:4 (the Latin keeps
    # resurrexit tertia die), then slips twice more: "tine" for "time" in 15:8
    # and a doubled "I" in 9:1.
    douay_fixes={
        (15, 4): (
            "and that he rose again according to the scriptures",
            "and that he rose again the third day according to the scriptures",
        ),
        (15, 8): ("out of due tine", "out of due time"),
        (9, 1): ("Am I not I free?", "Am not I free?"),
    },
    douay_source=(
        "Douay-Rheims, Challoner revision (1749–52). Public domain. "
        "Text from Project Gutenberg #8300 (The Holy Bible, Douay-Rheims Version), "
        "the 1 Corinthians section; Challoner notes are omitted and hyphenation is "
        "kept as printed. Verse numbers follow the Clementine Vulgate index in "
        "latin.md, which the Challoner Douay matches verse for verse."
    ),
)

PETERS1 = VulgateDouayBook(
    work="peters1",
    name="1 Peter",
    wiki_page="Vulgata_Clementina/Petri_Epistola_I",
    latin_title="Petri Epistola I (Vulgata Clementina)",
    latin_note=(
        "App working text: Vulgata Clementina, Epistola Beati Petri Apostoli Prima, " + LATIN_NOTE
    ),
    douay_heading="\nTHE FIRST EPISTLE OF ST. PETER THE APOSTLE\n",
    douay_chapter="1 Peter",
    douay_end="\nTHE SECOND EPISTLE OF ST. PETER THE APOSTLE\n",
    verses={1: 25, 2: 25, 3: 22, 4: 19, 5: 14},
    # Gutenberg #8300 drops Galatia from the province list; the Latin keeps
    # Galatiae, and the Challoner text reads "Pontus, Galatia, Cappadocia".
    douay_fixes={
        (1, 1): (
            "through Pontus, Cappadocia, Asia and Bithynia",
            "through Pontus, Galatia, Cappadocia, Asia and Bithynia",
        ),
    },
    douay_source=(
        "Douay-Rheims, Challoner revision (1749–52). Public domain. "
        "Text from Project Gutenberg #8300 (The Holy Bible, Douay-Rheims Version), "
        "the 1 Peter section; Challoner notes are omitted and hyphenation is "
        "kept as printed. Verse numbers follow the Clementine Vulgate index in "
        "latin.md, which the Challoner Douay matches verse for verse."
    ),
)

PETERS2 = VulgateDouayBook(
    work="peters2",
    name="2 Peter",
    wiki_page="Vulgata_Clementina/Petri_Epistola_II",
    latin_title="Petri Epistola II (Vulgata Clementina)",
    latin_note=(
        "App working text: Vulgata Clementina, Epistola Beati Petri Apostoli Secunda, " + LATIN_NOTE
    ),
    douay_heading="\nTHE SECOND EPISTLE OF ST. PETER THE APOSTLE\n",
    douay_chapter="2 Peter",
    douay_end="\nTHE FIRST EPISTLE OF ST. JOHN THE APOSTLE\n",
    verses={1: 21, 2: 22, 3: 18},
    # Gutenberg #8300 prints this Challoner note without the "..." the parser
    # uses to spot notes, so it would otherwise land inside the verse.
    douay_fixes={
        (2, 13): (
            "rioting in their feasts with you: The delights of a day: that is, the "
            "short delights of this world, in which they place all their happiness.",
            "rioting in their feasts with you:",
        ),
    },
    douay_suffix_fixes=frozenset({(2, 13)}),
    douay_source=(
        "Douay-Rheims, Challoner revision (1749–52). Public domain. "
        "Text from Project Gutenberg #8300 (The Holy Bible, Douay-Rheims Version), "
        "the 2 Peter section; Challoner notes are omitted and hyphenation is "
        "kept as printed. Verse numbers follow the Clementine Vulgate index in "
        "latin.md, which the Challoner Douay matches verse for verse."
    ),
)


def fetch(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "*/*"})
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            return resp.read()
    except urllib.error.HTTPError:
        import subprocess

        result = subprocess.run(
            ["curl", "-sL", "-A", UA, url],
            check=True,
            capture_output=True,
        )
        return result.stdout


def fetch_text(url: str) -> str:
    return fetch(url).decode("utf-8", errors="replace")


def normalize_latin(text: str) -> str:
    text = (
        text.replace("æ", "ae")
        .replace("Æ", "Ae")
        .replace("œ", "oe")
        .replace("Œ", "Oe")
        # The diaeresis is a reading mark, not a letter: write it plain so the
        # word list keeps Noë/Israël/introëuntes whole instead of splitting
        # them at the ë (which also collides with at, as, intro, gerunt).
        .replace("ë", "e")
        .replace("Ë", "E")
        .replace("j", "i")
        .replace("J", "I")
    )
    text = re.sub(r"\(\s*PL\s*183\s*\d+[A-Da-d]\s*\)", " ", text)
    text = re.sub(r"\(\s*\d{4}[A-Da-d]\s*\)", " ", text)
    text = re.sub(r"\b\d{4}[A-Da-d]\b", " ", text)
    text = re.sub(r"\[alias[^\]]*\]", " ", text, flags=re.I)
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\s+([;:,.?!])", r"\1", text)
    # Restore the psalter/Clementina space-before-colon/semicolon habit lightly
    # by leaving original punctuation as-is after collapsing.
    return text.strip()


def ts_string(value: str) -> str:
    return json.dumps(value, ensure_ascii=False)


def write_scaffold(path: Path, work: str, chapters: list[dict]) -> None:
    lines = [
        f"// AUTO-GENERATED scaffold from content/{work}/latin.md.",
        "// The Latin here is authoritative in latin.md; do NOT hand-edit these strings.",
        f"// Regenerate: python scripts/ingest_song.py {work}",
        'import { paragraph, type Chapter } from "../schema";',
        "",
        "// Segment translations are re-keyed to this work's TranslationIds and filled by hand.",
        "const tl = (latin: string) => ({ latin, translations: {} as Record<string, string> });",
        "",
        "export const scaffoldChapters: Chapter[] = [",
    ]
    for chapter in chapters:
        number = "undefined" if chapter.get("number") is None else str(chapter["number"])
        lines.append("  {")
        lines.append(f"    id: {ts_string(chapter['id'])},")
        lines.append(f"    number: {number},")
        lines.append(f"    title: {ts_string(chapter['title'])},")
        lines.append(f"    heading: {ts_string(chapter.get('heading') or '')},")
        lines.append("    paragraphs: [")
        for para in chapter["paragraphs"]:
            n = para["n"]
            pid = f"p{n}"
            latin = para["latin"]
            lines.append(f'      paragraph({ts_string(pid)}, {ts_string(n)}, [')
            lines.append(f"        {{ id: {ts_string(pid + '.1')}, ...tl({ts_string(latin)}) }},")
            lines.append("      ]),")
        lines.append("    ],")
        lines.append("  },")
    lines.append("];")
    lines.append("")
    path.write_text("\n".join(lines), encoding="utf-8")


def write_latin_md(path: Path, title: str, note: str, chapters: list[dict]) -> None:
    chunks = [f"# {title}", "", f"*{note}*", ""]
    for chapter in chapters:
        chunks.append("---")
        chunks.append("")
        chunks.append(f"## {chapter['md_heading']}")
        chunks.append("")
        if chapter.get("heading"):
            chunks.append(f"*{chapter['heading']}*")
            chunks.append("")
        for para in chapter["paragraphs"]:
            chunks.append(f"{para['n']}. {para['latin']}")
            chunks.append("")
    path.write_text("\n".join(chunks).rstrip() + "\n", encoding="utf-8")


# ---------------------------------------------------------------------------
# Canticum Canticorum
# ---------------------------------------------------------------------------

def parse_vulgate(wikitext: str) -> dict[int, dict[int, str]]:
    chapters: dict[int, dict[int, str]] = {}
    parts = re.split(r"==Caput\s+(\d+)==", wikitext)
    for i in range(1, len(parts), 2):
        cap = int(parts[i])
        body = re.split(r"==", parts[i + 1], maxsplit=1)[0]
        toks = re.split(r"<sup>\s*(\d+)\s*</sup>", body)
        if toks and not re.match(r"^\d+$", (toks[0] or "").strip()):
            toks = toks[1:]
        verses: dict[int, str] = {}
        for j in range(0, len(toks) - 1, 2):
            n = int(toks[j])
            text = re.sub(r"<[^>]+>", "", toks[j + 1])
            # The wikitext breaks a paragraph inside some verses (1 Pet 5:5).
            # Left alone, the newline reaches latin.md as an unnumbered line.
            verses[n] = normalize_latin(re.sub(r"\s+", " ", text))
        chapters[cap] = verses
    return chapters


def parse_douay_book(
    raw: str,
    heading: str,
    chapter_name: str,
    end_marker: str | None = None,
) -> dict[int, dict[int, str]]:
    """One Douay-Rheims book out of a Project Gutenberg plain-text edition.

    `heading` anchors the book, and `end_marker` cuts the section at the next
    book so that its verse numbers cannot leak into this one — the whole Bible
    (#8300) runs every book together. Challoner notes are dropped: they are the
    lines that open with the words they gloss and carry an ellipsis.
    """
    start = raw.find(heading)
    if start < 0:
        start = 0
    end = raw.find(end_marker, start + 1) if end_marker else -1
    if end < 0:
        end = raw.find("*** END OF THE PROJECT GUTENBERG")
    body = raw[start : end if end > 0 else None]
    chapters: dict[int, dict[int, str]] = {}
    current_ch = 0
    current_vs = 0
    buf: list[str] = []
    skip_notes = False
    chapter_match = re.compile(rf"{re.escape(chapter_name)} Chapter\s+(\d+)\s*$")

    def flush() -> None:
        if current_ch and current_vs and buf:
            text = re.sub(r"\s+", " ", " ".join(buf)).strip()
            chapters.setdefault(current_ch, {})[current_vs] = text
        buf.clear()

    for line in body.splitlines():
        line = line.strip()
        ch_m = chapter_match.match(line)
        if ch_m:
            flush()
            current_ch = int(ch_m.group(1))
            current_vs = 0
            skip_notes = False
            continue
        vs_m = re.match(r"(\d+):(\d+)\.\s+(.*)$", line)
        if vs_m:
            flush()
            current_ch = int(vs_m.group(1))
            current_vs = int(vs_m.group(2))
            skip_notes = False
            rest = vs_m.group(3).strip()
            buf = [rest] if rest else []
            continue
        if skip_notes or not current_vs:
            continue
        if "..." in line:
            skip_notes = True
            continue
        if line:
            buf.append(line)
    flush()
    return chapters


def parse_douay(raw: str) -> dict[int, dict[int, str]]:
    return parse_douay_book(raw, "SOLOMON'S CANTICLE OF CANTICLES", "Canticle of Canticles")


def ingest_canticum() -> None:
    CACHE.mkdir(parents=True, exist_ok=True)
    wiki_path = CACHE / "canticum.json"
    douay_path = CACHE / "douay.txt"
    if not wiki_path.exists():
        wiki_path.write_bytes(
            fetch(
                "https://la.wikisource.org/w/api.php?action=query"
                "&titles=Vulgata_Clementina/Canticum_Canticorum"
                "&prop=revisions&rvprop=content&format=json&formatversion=2"
            )
        )
    if not douay_path.exists():
        douay_path.write_bytes(
            fetch("https://www.gutenberg.org/cache/epub/8324/pg8324.txt")
        )

    wiki = json.loads(wiki_path.read_text(encoding="utf-8"))
    wikitext = wiki["query"]["pages"][0]["revisions"][0]["content"]
    latin = parse_vulgate(wikitext)
    english = parse_douay(douay_path.read_text(encoding="utf-8"))

    print("Canticum verse counts:")
    chapters = []
    douay_out: dict[str, dict[str, str]] = {}
    for cap in range(1, 9):
        verses = latin.get(cap, {})
        eng = english.get(cap, {})
        expected = EXPECTED_VERSES[cap]
        latin_n = sorted(verses)
        eng_n = sorted(eng)
        print(f"  cap {cap}: latin {len(latin_n)} english {len(eng_n)} expected {expected}")
        if latin_n != list(range(1, expected + 1)):
            raise SystemExit(f"Canticum Latin verses unexpected in cap {cap}: {latin_n}")
        missing = [n for n in latin_n if not eng.get(n)]
        if missing:
            print(f"    missing Douay: {missing}")
        paragraphs = [{"n": str(n), "latin": verses[n]} for n in latin_n]
        chapters.append(
            {
                "id": f"canticum:{cap}",
                "number": cap,
                "title": f"Caput {cap}",
                "md_heading": f"Caput {cap}",
                "heading": "",
                "paragraphs": paragraphs,
            }
        )
        douay_out[str(cap)] = {str(n): eng.get(n, "") for n in latin_n}

    dest = ROOT / "src/content/canticum"
    dest.mkdir(parents=True, exist_ok=True)
    (dest / "renderings").mkdir(exist_ok=True)
    write_latin_md(
        dest / "latin.md",
        "Canticum Canticorum (Vulgata Clementina)",
        "App working text: Vulgata Clementina, Canticum Canticorum, " + LATIN_NOTE,
        chapters,
    )
    write_scaffold(dest / "scaffold.ts", "canticum", chapters)
    (dest / "renderings/douay.json").write_text(
        json.dumps(
            {
                "source": "Douay-Rheims, Challoner revision (1749–52). Public domain. "
                "Text from Project Gutenberg #8324 (Canticle of Canticles). Verse numbers "
                "follow the Clementine Vulgate index in latin.md; Challoner notes are omitted.",
                "chapters": douay_out,
            },
            ensure_ascii=False,
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    print("Wrote src/content/canticum/")


# ---------------------------------------------------------------------------
# Ecclesiastes
# ---------------------------------------------------------------------------


def ingest_ecclesiastes() -> None:
    CACHE.mkdir(parents=True, exist_ok=True)
    wiki_path = CACHE / "ecclesiastes.json"
    douay_path = CACHE / "douay-bible.txt"
    if not wiki_path.exists():
        wiki_path.write_bytes(
            fetch(
                "https://la.wikisource.org/w/api.php?action=query"
                "&titles=Vulgata_Clementina/Liber_Ecclesiastes"
                "&prop=revisions&rvprop=content&format=json&formatversion=2"
            )
        )
    if not douay_path.exists():
        douay_path.write_bytes(
            fetch("https://www.gutenberg.org/cache/epub/8300/pg8300.txt")
        )

    wiki = json.loads(wiki_path.read_text(encoding="utf-8"))
    wikitext = wiki["query"]["pages"][0]["revisions"][0]["content"]
    latin = parse_vulgate(wikitext)
    english = parse_douay_book(
        douay_path.read_text(encoding="utf-8"),
        "\nECCLESIASTES\n",
        "Ecclesiastes",
        end_marker="SOLOMON'S CANTICLE OF CANTICLES",
    )

    print("Ecclesiastes verse counts:")
    chapters = []
    douay_out: dict[str, dict[str, str]] = {}
    for cap in range(1, 13):
        verses = latin.get(cap, {})
        eng = english.get(cap, {})
        expected = ECCLESIASTES_VERSES[cap]
        latin_n = sorted(verses)
        eng_n = sorted(eng)
        print(f"  cap {cap}: latin {len(latin_n)} english {len(eng_n)} expected {expected}")
        if latin_n != list(range(1, expected + 1)):
            raise SystemExit(f"Ecclesiastes Latin verses unexpected in cap {cap}: {latin_n}")
        if eng_n != latin_n:
            raise SystemExit(f"Ecclesiastes Douay verses unexpected in cap {cap}: {eng_n}")
        missing = [n for n in latin_n if not eng.get(n)]
        if missing:
            raise SystemExit(f"Ecclesiastes Douay verses empty in cap {cap}: {missing}")
        paragraphs = [{"n": str(n), "latin": verses[n]} for n in latin_n]
        chapters.append(
            {
                "id": f"ecclesiastes:{cap}",
                "number": cap,
                "title": f"Caput {cap}",
                "md_heading": f"Caput {cap}",
                "heading": "",
                "paragraphs": paragraphs,
            }
        )
        douay_out[str(cap)] = {str(n): eng[n] for n in latin_n}

    dest = ROOT / "src/content/ecclesiastes"
    dest.mkdir(parents=True, exist_ok=True)
    (dest / "renderings").mkdir(exist_ok=True)
    write_latin_md(
        dest / "latin.md",
        "Liber Ecclesiastes (Vulgata Clementina)",
        "App working text: Vulgata Clementina, Liber Ecclesiastes (qui ab Hebræis Coheleth "
        "appellatur), " + LATIN_NOTE,
        chapters,
    )
    write_scaffold(dest / "scaffold.ts", "ecclesiastes", chapters)
    (dest / "renderings/douay.json").write_text(
        json.dumps(
            {
                "source": "Douay-Rheims, Challoner revision (1749–52). Public domain. "
                "Text from Project Gutenberg #8300 (The Holy Bible, Douay-Rheims Version), "
                "the Ecclesiastes section; Challoner notes are omitted and hyphenation is "
                "kept as printed. Verse numbers follow the Clementine Vulgate index in "
                "latin.md, which the Challoner Douay matches verse for verse.",
                "chapters": douay_out,
            },
            ensure_ascii=False,
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    print(f"Wrote src/content/ecclesiastes/ ({sum(len(c) for c in douay_out.values())} verses)")


# ---------------------------------------------------------------------------
# Proverbs
# ---------------------------------------------------------------------------


def ingest_proverbs() -> None:
    CACHE.mkdir(parents=True, exist_ok=True)
    wiki_path = CACHE / "proverbs.json"
    douay_path = CACHE / "douay-bible.txt"
    if not wiki_path.exists():
        wiki_path.write_bytes(
            fetch(
                "https://la.wikisource.org/w/api.php?action=query"
                "&titles=Vulgata_Clementina/Liber_Proverbiorum"
                "&prop=revisions&rvprop=content&format=json&formatversion=2"
            )
        )
    if not douay_path.exists():
        douay_path.write_bytes(
            fetch("https://www.gutenberg.org/cache/epub/8300/pg8300.txt")
        )

    wiki = json.loads(wiki_path.read_text(encoding="utf-8"))
    wikitext = wiki["query"]["pages"][0]["revisions"][0]["content"]
    latin = parse_vulgate(wikitext)
    english = parse_douay_book(
        douay_path.read_text(encoding="utf-8"),
        "\nTHE BOOK OF PROVERBS\n",
        "Proverbs",
        end_marker="\nECCLESIASTES\n",
    )

    print("Proverbs verse counts:")
    chapters = []
    douay_out: dict[str, dict[str, str]] = {}
    for cap in range(1, 32):
        verses = latin.get(cap, {})
        eng = english.get(cap, {})
        expected = PROVERBS_VERSES[cap]
        latin_n = sorted(verses)
        eng_n = sorted(eng)
        print(f"  cap {cap}: latin {len(latin_n)} english {len(eng_n)} expected {expected}")
        if latin_n != list(range(1, expected + 1)):
            raise SystemExit(f"Proverbs Latin verses unexpected in cap {cap}: {latin_n}")
        if eng_n != latin_n:
            raise SystemExit(f"Proverbs Douay verses unexpected in cap {cap}: {eng_n}")
        missing = [n for n in latin_n if not eng.get(n)]
        if missing:
            raise SystemExit(f"Proverbs Douay verses empty in cap {cap}: {missing}")
        paragraphs = [{"n": str(n), "latin": verses[n]} for n in latin_n]
        chapters.append(
            {
                "id": f"proverbs:{cap}",
                "number": cap,
                "title": f"Caput {cap}",
                "md_heading": f"Caput {cap}",
                "heading": "",
                "paragraphs": paragraphs,
            }
        )
        douay_out[str(cap)] = {str(n): eng[n] for n in latin_n}

    dest = ROOT / "src/content/proverbs"
    dest.mkdir(parents=True, exist_ok=True)
    (dest / "renderings").mkdir(exist_ok=True)
    write_latin_md(
        dest / "latin.md",
        "Liber Proverbiorum (Vulgata Clementina)",
        "App working text: Vulgata Clementina, Liber Proverbiorum (quem Hebræi Misle "
        "appellant), " + LATIN_NOTE,
        chapters,
    )
    write_scaffold(dest / "scaffold.ts", "proverbs", chapters)
    (dest / "renderings/douay.json").write_text(
        json.dumps(
            {
                "source": "Douay-Rheims, Challoner revision (1749–52). Public domain. "
                "Text from Project Gutenberg #8300 (The Holy Bible, Douay-Rheims Version), "
                "the Proverbs section; Challoner notes are omitted and hyphenation is "
                "kept as printed. Verse numbers follow the Clementine Vulgate index in "
                "latin.md, which the Challoner Douay matches verse for verse.",
                "chapters": douay_out,
            },
            ensure_ascii=False,
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    print(f"Wrote src/content/proverbs/ ({sum(len(c) for c in douay_out.values())} verses)")


# ---------------------------------------------------------------------------
# Clementine epistles with the Challoner Douay
# ---------------------------------------------------------------------------


def ingest_vulgate_douay(book: VulgateDouayBook) -> None:
    CACHE.mkdir(parents=True, exist_ok=True)
    wiki_path = CACHE / f"{book.work}.json"
    douay_path = CACHE / "douay-bible.txt"
    if not wiki_path.exists():
        wiki_path.write_bytes(
            fetch(
                "https://la.wikisource.org/w/api.php?action=query"
                f"&titles={book.wiki_page}"
                "&prop=revisions&rvprop=content&format=json&formatversion=2"
            )
        )
    if not douay_path.exists():
        douay_path.write_bytes(
            fetch("https://www.gutenberg.org/cache/epub/8300/pg8300.txt")
        )

    wiki = json.loads(wiki_path.read_text(encoding="utf-8"))
    wikitext = wiki["query"]["pages"][0]["revisions"][0]["content"]
    latin = parse_vulgate(wikitext)
    raw_douay = douay_path.read_text(encoding="utf-8")
    # parse_douay_book() falls back to the whole file when a marker is missing,
    # which would let the next book's verses overwrite this one's keys.
    for label, marker in (("heading", book.douay_heading), ("end marker", book.douay_end)):
        found = raw_douay.count(marker)
        if found != 1:
            raise SystemExit(
                f"{book.name}: Douay {label} {marker.strip()!r} appears {found} times, expected once"
            )
    english = parse_douay_book(
        raw_douay,
        book.douay_heading,
        book.douay_chapter,
        end_marker=book.douay_end,
    )

    for (cap, verse), (wrong, right) in book.douay_fixes.items():
        text = english.get(cap, {}).get(verse, "")
        if (cap, verse) in book.douay_suffix_fixes:
            matched = text.endswith(wrong)
        else:
            matched = text.count(wrong) == 1
        if not matched:
            raise SystemExit(
                f"{book.name} {cap}:{verse} no longer reads {wrong!r} as expected; "
                "the source may have changed, so recheck the correction"
            )
        if (cap, verse) in book.douay_suffix_fixes:
            # Cut the suffix itself: a repeat earlier in the verse is not ours.
            english[cap][verse] = text[: -len(wrong)] + right
        else:
            english[cap][verse] = text.replace(wrong, right)

    print(f"{book.name} verse counts:")
    chapters = []
    douay_out: dict[str, dict[str, str]] = {}
    for cap in sorted(book.verses):
        verses = latin.get(cap, {})
        eng = english.get(cap, {})
        expected = book.verses[cap]
        latin_n = sorted(verses)
        eng_n = sorted(eng)
        print(f"  cap {cap}: latin {len(latin_n)} english {len(eng_n)} expected {expected}")
        if latin_n != list(range(1, expected + 1)):
            raise SystemExit(f"{book.name} Latin verses unexpected in cap {cap}: {latin_n}")
        if eng_n != latin_n:
            raise SystemExit(f"{book.name} Douay verses unexpected in cap {cap}: {eng_n}")
        missing = [n for n in latin_n if not eng.get(n)]
        if missing:
            raise SystemExit(f"{book.name} Douay verses empty in cap {cap}: {missing}")
        paragraphs = [{"n": str(n), "latin": verses[n]} for n in latin_n]
        chapters.append(
            {
                "id": f"{book.work}:{cap}",
                "number": cap,
                "title": f"Caput {cap}",
                "md_heading": f"Caput {cap}",
                "heading": "",
                "paragraphs": paragraphs,
            }
        )
        douay_out[str(cap)] = {str(n): eng[n] for n in latin_n}

    dest = ROOT / f"src/content/{book.work}"
    dest.mkdir(parents=True, exist_ok=True)
    (dest / "renderings").mkdir(exist_ok=True)
    write_latin_md(dest / "latin.md", book.latin_title, book.latin_note, chapters)
    write_scaffold(dest / "scaffold.ts", book.work, chapters)
    (dest / "renderings/douay.json").write_text(
        json.dumps(
            {"source": book.douay_source, "chapters": douay_out},
            ensure_ascii=False,
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    print(f"Wrote src/content/{book.work}/ ({sum(len(c) for c in douay_out.values())} verses)")


def ingest_matthew() -> None:
    ingest_vulgate_douay(MATTHEW)


def ingest_mark() -> None:
    ingest_vulgate_douay(MARK)


def ingest_luke() -> None:
    ingest_vulgate_douay(LUKE)


def ingest_john() -> None:
    ingest_vulgate_douay(JOHN)


def ingest_ephesians() -> None:
    ingest_vulgate_douay(EPHESIANS)


def ingest_romans() -> None:
    ingest_vulgate_douay(ROMANS)


def ingest_corinthians1() -> None:
    ingest_vulgate_douay(CORINTHIANS1)


def ingest_peters1() -> None:
    ingest_vulgate_douay(PETERS1)


def ingest_peters2() -> None:
    ingest_vulgate_douay(PETERS2)


# ---------------------------------------------------------------------------
# Sermones in Cantica Canticorum
# ---------------------------------------------------------------------------

def strip_tags(blob: str) -> str:
    blob = re.sub(r"<br\s*/?>", " ", blob, flags=re.I)
    blob = re.sub(r"</p>", "\n", blob, flags=re.I)
    blob = re.sub(r"<[^>]+>", " ", blob)
    return html.unescape(blob)


def parse_sermo_html(html_text: str) -> tuple[str, dict[int, str]]:
    """Return (latin subtitle, {n: paragraph})."""
    # Prefer the work body, not the navigation chrome.
    m = re.search(r'<div class="text">(.*)', html_text, re.S)
    body = m.group(1) if m else html_text
    paras = re.findall(r"<p\b[^>]*>(.*?)</p>", body, flags=re.S | re.I)
    title = ""
    numbered: dict[int, str] = {}
    for raw in paras:
        text = normalize_latin(strip_tags(raw))
        if not text:
            continue
        if re.search(r"↑", raw) or re.match(r"^\d+\.\s*↑", text):
            continue
        title_m = re.match(r"SERMO\s+[IVXLC]+\.\s*(.*)$", text, re.I)
        if title_m and not numbered:
            title = title_m.group(1).strip(" .")
            continue
        num_m = re.match(r"^(\d+)\.\s+(.*)$", text, re.S)
        if num_m:
            n = int(num_m.group(1))
            numbered[n] = num_m.group(2).strip()
    return title, numbered


def clean_pl_text(text: str) -> str:
    text = text.replace("\x0c", " ")
    text = re.sub(r"\ufffd(.*?)\ufffd", r"«\1»", text)
    text = text.replace("\ufffd", "")
    text = re.sub(r"\b\d+/\d+\b", " ", text)
    text = re.sub(r"\b(?:12|13|14|15)\d{2}\b", " ", text)
    text = re.sub(r"-\s*\n\s*", "", text)
    text = re.sub(r"\s+", " ", text)
    return normalize_latin(text)


def parse_pl_pdf(raw: str) -> list[tuple[int, str, dict[int, str]]]:
    head = re.compile(r"SERMO(?:N)?\s+([IVXLC]+)\.?")
    hits: list[tuple[int, int, int]] = []
    seen: set[int] = set()
    for match in head.finditer(raw):
        n = ARABIC.get(match.group(1))
        if not n or n in seen:
            continue
        seen.add(n)
        hits.append((n, match.start(), match.end()))
    hits.sort(key=lambda item: item[1])
    missing = [i for i in range(1, 87) if i not in seen]
    if missing:
        raise SystemExit(f"PL PDF missing sermons: {missing}")

    out: list[tuple[int, str, dict[int, str]]] = []
    for idx, (n, _start, end) in enumerate(hits):
        body_end = hits[idx + 1][1] if idx + 1 < len(hits) else len(raw)
        body = raw[end:body_end]
        parts = re.split(r"(?:(?<=\s)|^)(\d{1,2})\.\s+(?=[A-Z])", body)
        title = clean_pl_text(parts[0]) if parts else ""
        toks = parts[1:] if parts and not re.match(r"^\d+$", (parts[0] or "").strip()) else parts
        paras: dict[int, str] = {}
        for i in range(0, len(toks) - 1, 2):
            paras[int(toks[i])] = clean_pl_text(toks[i + 1])
        if not paras:
            raise SystemExit(f"Sermo {n}: no numbered paragraphs in PL PDF")
        out.append((n, title, paras))
    return out


def fetch_sermones() -> list[tuple[int, str, dict[int, str]]]:
    pdf_path = CACHE / "cantica.pdf"
    txt_path = CACHE / "cantica-pl.txt"
    if not txt_path.exists():
        if not pdf_path.exists():
            print("Downloading PL 183 PDF...")
            pdf_path.write_bytes(
                fetch(
                    "https://www.documentacatholicaomnia.eu/03d/"
                    "1090-1153,_Bernardus_Claraevallensis_Abbas,"
                    "_Sermones_in_Cantica_Canticorum,_LT.pdf"
                )
            )
        import subprocess

        subprocess.run(
            ["pdftotext", "-layout", str(pdf_path), str(txt_path)],
            check=True,
        )
    raw = txt_path.read_text(encoding="utf-8", errors="replace")
    sermons = parse_pl_pdf(raw)
    for n, title, paras in sermons:
        print(f"  sermo {n}: {len(paras)} paras — {title[:60]}")
    return sermons


def is_eales_junk(line: str) -> bool:
    if not line:
        return True
    low = line.lower()
    if "digitized by" in low or line.startswith("Google"):
        return True
    if re.fullmatch(r"\d+", line):
        return True
    if line in {"FACE", "PAGE", "CONTENTS"}:
        return True
    if re.match(r"^SERMONS ON THE SONG", line, re.I):
        return True
    if re.match(r"^Life and works of Saint Bernard", line, re.I):
        return True
    return False


def fix_roman(token: str) -> str:
    return token.replace("1", "I").replace("U", "II")


def parse_eales(raw: str) -> dict[int, dict[int, str]]:
    lines = [re.sub(r"[ \t]+", " ", ln).strip() for ln in raw.splitlines()]
    # Locate the body start at the first real SERMON I. that is followed by a title.
    start = None
    for i, ln in enumerate(lines):
        if ln == "SERMON I.":
            window = " ".join(x for x in lines[i : i + 6] if x)
            if "TITLE" in window.upper() and "CANTICLE" not in window[:20]:
                start = i
                break
    if start is None:
        raise SystemExit("Could not find Eales SERMON I.")

    heading_re = re.compile(r"^SERMON\s+([IVXLC1U]+)\.?\d*\s*$")
    heading_at: list[tuple[int, int]] = []
    for i, ln in enumerate(lines[start:], start):
        m = heading_re.match(ln)
        if not m:
            continue
        num = ARABIC.get(fix_roman(m.group(1)))
        if not num:
            continue
        heading_at.append((i, num))

    sermons: dict[int, dict[int, str]] = {}
    for idx, (line_i, num) in enumerate(heading_at):
        end = heading_at[idx + 1][0] if idx + 1 < len(heading_at) else len(lines)
        chunk = [ln for ln in lines[line_i + 1 : end] if not is_eales_junk(ln)]
        first_num = next(
            (k for k, ln in enumerate(chunk) if re.match(r"^\d+\.\s", ln)),
            len(chunk),
        )
        title_end = 0
        for k, ln in enumerate(chunk[:first_num]):
            upper = ln.upper()
            titled = (
                upper.startswith(("ON ", "OF ", "THAT ", "HOW ", "WHAT ", "ANOTHER", "PRINCIPALLY"))
                or (ln.isupper() and len(ln) > 8)
                or "CANT." in upper
                or (k <= 1 and "SOLOMON" in upper)
            )
            if titled:
                title_end = k + 1
            else:
                break
        body_start = title_end

        paras: dict[int, str] = {}
        current_n = 1
        buf: list[str] = []

        def flush() -> None:
            if not buf:
                return
            parts: list[str] = []
            for ln in buf:
                if parts and parts[-1].endswith("-"):
                    parts[-1] = parts[-1][:-1] + ln
                else:
                    parts.append(ln)
            text = " ".join(parts)
            text = re.sub(r"\s+", " ", text).strip()
            # Footnote markers like "experience,1" — leave them; they are mild OCR.
            if text and current_n >= 1:
                paras[current_n] = text
            buf.clear()

        # If the first remaining line is not numbered, it is paragraph 1.
        for ln in chunk[body_start:]:
            num_m = re.match(r"^(\d{1,2})\.\s+(.*)$", ln)
            if num_m:
                flush()
                current_n = int(num_m.group(1))
                if current_n < 1:
                    continue
                rest = num_m.group(2).strip()
                buf = [rest] if rest else []
            else:
                buf.append(ln)
        flush()
        if paras:
            sermons[num] = paras
    return sermons


def ingest_cantica() -> None:
    CACHE.mkdir(parents=True, exist_ok=True)
    print("Parsing PL 183 sermons...")
    latin_sermons = fetch_sermones()
    eales_path = CACHE / "eales.txt"
    if not eales_path.exists():
        print("Downloading Eales OCR...")
        eales_path.write_bytes(
            fetch(
                "https://archive.org/download/LifeWorksOfSBernardClairvauxV4/"
                "LifeWorksOfSBernardClairvauxV4_djvu.txt"
            )
        )
    print("Parsing Eales...")
    english = parse_eales(eales_path.read_text(encoding="utf-8", errors="replace"))

    chapters = []
    eales_out: dict[str, dict[str, str]] = {}
    print("Cantica alignment:")
    for n, title, paras in latin_sermons:
        keys = sorted(paras)
        eng = english.get(n, {})
        missing = [k for k in keys if not eng.get(k)]
        extra = [k for k in sorted(eng) if k not in paras]
        print(
            f"  sermo {n}: latin {len(keys)} eales {len(eng)} "
            f"missing {missing or '-'} extra {extra or '-'}"
        )
        paragraphs = [{"n": str(k), "latin": paras[k]} for k in keys]
        chapters.append(
            {
                "id": f"cantica:{n}",
                "number": n,
                "title": f"Sermo {n}",
                "md_heading": f"Sermo {n}",
                "heading": title,
                "paragraphs": paragraphs,
            }
        )
        eales_out[str(n)] = {str(k): eng.get(k, "") for k in keys}

    dest = ROOT / "src/content/cantica"
    dest.mkdir(parents=True, exist_ok=True)
    (dest / "renderings").mkdir(exist_ok=True)
    write_latin_md(
        dest / "latin.md",
        "Sermones in Cantica Canticorum",
        "App working text: Bernard of Clairvaux, Sermones in Cantica Canticorum (86 sermons), "
        "from Migne, Patrologia Latina 183, cols. 785–1198, via Documenta Catholica Omnia. "
        "ae/oe written without ligatures, and consonantal i written i not j. "
        "For the study reader only; the app never edits this file.",
        chapters,
    )
    write_scaffold(dest / "scaffold.ts", "cantica", chapters)
    (dest / "renderings/eales.json").write_text(
        json.dumps(
            {
                "source": "Samuel J. Eales, Cantica Canticorum: Eighty-Six Sermons on the "
                "Song of Solomon (Life and Works of Saint Bernard, vol. 4, 1893/1895). "
                "Public domain. Text from Internet Archive OCR of LifeWorksOfSBernardClairvauxV4; "
                "hyphenation joined, running headers dropped. English paragraphs are aligned "
                "to the PL numbered blocks in latin.md.",
                "chapters": eales_out,
            },
            ensure_ascii=False,
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    empty_eng = sum(1 for ch in eales_out.values() for v in ch.values() if not v)
    filled = sum(1 for ch in eales_out.values() for v in ch.values() if v)
    print(f"Wrote src/content/cantica/ ({filled} English paras, {empty_eng} empty)")


def main() -> None:
    which = sys.argv[1] if len(sys.argv) > 1 else "all"
    if which in {"all", "canticum"}:
        ingest_canticum()
    if which in {"all", "cantica"}:
        ingest_cantica()
    if which in {"all", "ecclesiastes"}:
        ingest_ecclesiastes()
    if which in {"all", "proverbs"}:
        ingest_proverbs()
    if which in {"all", "ephesians"}:
        ingest_ephesians()
    if which in {"all", "matthew"}:
        ingest_matthew()
    if which in {"all", "mark"}:
        ingest_mark()
    if which in {"all", "luke"}:
        ingest_luke()
    if which in {"all", "john"}:
        ingest_john()
    if which in {"all", "romans"}:
        ingest_romans()
    if which in {"all", "corinthians1"}:
        ingest_corinthians1()
    if which in {"all", "peters1"}:
        ingest_peters1()
    if which in {"all", "peters2"}:
        ingest_peters2()


if __name__ == "__main__":
    main()
