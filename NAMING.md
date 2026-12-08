# The name

**Status.** Chosen: the app is **Per cancellos**, and the name under the icon is **Cancelli**. This file is the record of that choice — the reading behind it, the alternatives, and the strings to change if it ever moves. It is here so the name need not be argued again.

## What the words say

*Per cancellos* is Latin for **through the lattices**. The *cancelli* are the screens or grilles of a monastery; the same word gives English **chancel**, the screen between choir and nave.

*Per* is the point of the phrase. Not the grille, but **going through it** — which is the tool: not a psalter to consult but a way of passing through the 150 psalms a little at a time, which is what the pass counts. A name without *per* keeps the furniture and loses the journey.

The home line says it in English: **Through the gate, a psalm at a time.**

## Two names, two jobs

| Where | Name | Why |
| --- | --- | --- |
| Title in the app, store listing | **Per cancellos** | the full phrase, with the motion, wherever there is room for it |
| Label under the icon | **Cancelli** | iOS prints about 11–12 characters; the noun fits, the phrase does not |

The label is a label, not a second name: the full name still greets the reader in the header of every screen.

## Where the strings live

| String | File |
| --- | --- |
| `APP_TITLE` — the header of every screen, the home heading, the "home" label | `src/components/AppTitle.tsx` |
| The home line, *Through the gate, a psalm at a time* | `src/components/Home.tsx` |
| The browser tab | `index.html` |
| The icon label | `capacitor.config.ts` (`appName`) and `ios/App/App/Info.plist` (`CFBundleDisplayName`) |
| Store name and subtitle (30 characters) | App Store Connect — not this repository |

`cap sync ios` rewrites `CFBundleDisplayName` from `appName`, so the two must agree or the label reverts at the next sync.

The bundle ID stays `com.invocarem.lectiolatinreader`. Apple treats the bundle ID as the app, so changing it would register a different app rather than rename this one.

## Alternatives, and why not

| Name | Why not |
| --- | --- |
| **Lectio** (the earlier name) | generic — many *lectio divina* apps use it — and it names a mode inside the app, not the app |
| **Cancelli** as the name | one word, and it fits, but it drops *per*, and *per* is the journey |
| **Cancellos** | the accusative: correct only after *per*; standing alone, Latin wants *cancelli* |
| **Per Cancellous** | not Latin; *cancellous* is an English anatomy adjective (spongy bone) |
| **Limina** (thresholds; hence *liminal*) | keeps the crossing in one word and would fit the icon, but loses the grille |
| **Transitus** | the most literal "through", but it reads like "transit" |
| **Meatus**, **Aditus** | obscure; *aditus* is an arrival rather than a passage |

The phrase was kept because the English line carries it for a reader who has no Latin, while the Latin keeps the image for one who has.
