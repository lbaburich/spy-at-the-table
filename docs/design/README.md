# Design reference

These pictures are the design. Match them. `mockups/` holds the same screens as plain HTML, so you can read exact words, sizes and colours from the source. They are throwaway: copy values from them, but do not import them or copy their inline styles into the app.

| Screen in the code | Phone, 390 x 844 | PC, 1280 x 800 |
| --- | --- | --- |
| `setup` | `01-setup.png` | `pc-01-setup.png` |
| `handover` | `02-handover.png` | same content, centred, at most 560 px wide |
| `card`, before looking | `03-card-hidden.png` | `pc-02-card.png` |
| `card`, while held, location | `04a-card-location.png` | same content, centred |
| `card`, while held, spy | `04b-card-spy.png` | same content, centred |
| `card`, after looking | `05-card-looked.png` | `pc-02-card.png` |
| `round` | `06-round.png` | `pc-03-round.png` |
| `round`, list of locations open | `07-locations.png` | part of `pc-03-round.png` |
| `accuse` | `08-accuse.png` | same content, centred |
| `answer` | `09-answer.png` | same content, centred |

`system.png` shows how the parts of the app fit together.

## Rules behind the look

- **Black screens are for everyone. Yellow screens are for one player only.** Never use a yellow background on a shared screen.
- **The spy card and the location card share one layout, colour and text size,** so nobody can tell them apart from across the table. For the same reason they have no icons.
- No sound, no vibration and no animation on the card, because any of them could give the spy away.

## Where the pictures differ from the app

The ticket wins over a picture. When the ticket says nothing about a word, a label or a size, use the mockup. Known differences:

- The handover starts at 15 seconds. The picture was taken at 12.
- On the PC, "Done" appears only after the player has looked once, as on the phone.
- There is no PC picture of an open card. Use the phone's card, centred, at most 560 px wide.
- The option for people who can't hold the button is not drawn.

## Values

| Name | Value | Used for |
| --- | --- | --- |
| `--yellow` | `#FFC61A` | Private screens, main button, clock |
| `--black` | `#15171C` | Shared screens, text on yellow |
| `--panel` | `#262A32` | Rows and second buttons on black |
| `--white` | `#FFFFFF` | Text on black |
| `--grey` | `#B9BEC8` | Quiet text on black |

- **Headings and numbers:** Barlow Semi Condensed, 700. **Everything else:** Barlow, 400, 500 and 600.
- **Phone padding:** 40 px top, 24 px sides, 32 px bottom. **Gap between parts:** 20 px.
- **Buttons:** at least 60 px high, 8 px corners, 20 px text. The hold button is 132 px high.

The names in the pictures (Ana, Marko, Petra, Ivan and Sara) are examples.
